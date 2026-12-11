// My Evolution: όλα τα χρόνια μαζί, από το export + τις καταγεγραμμένες ακροάσεις.
// Δεν κάνει καμία κλήση δικτύου· επιστρέφει δεδομένα στο ίδιο σχήμα με το src/data/evolutionMock.js.

const TZ = "Europe/Athens";
const MIN_PLAY_MS = 30000; // κάτω από 30" δεν μετράει ως ακρόαση
const DAY_MS = 24 * 60 * 60 * 1000;
const YEAR_MS = 365.25 * DAY_MS;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ERA_COLORS = ["#3b9eff", "#8b5cf6", "#f5d547", "#1ed760", "#ff8a3d"];
const MAX_ERAS = 4;
const RACE_YEARS = 5;
const RACE_ARTISTS = 7;
const MIN_YEAR_HOURS = 1; // χρονιές με λιγότερο από 1 ώρα δεν βγάζουν δικό τους #1 / εποχή

const round1 = (n) => Math.round(n * 10) / 10;
const hoursOf = (ms) => round1(ms / 3.6e6);

const yearFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric" });
const yearOf = (t) => Number(yearFmt.format(new Date(t)));
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
// "2013-10-07" → "Oct 7, 2013"
const longDate = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}, ${date.slice(0, 4)}`;
// "2013-10-07" → "Oct 7"
const shortDate = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;

// Μετράει σε Map: key → αντικείμενο που φτιάχνει το make() την πρώτη φορά
function bump(map, key, make) {
  let v = map.get(key);
  if (!v) map.set(key, (v = make()));
  return v;
}

const topBy = (map, field = "ms") => [...map.values()].sort((a, b) => b[field] - a[field]);

// Η μεγαλύτερη σειρά συνεχόμενων ημερών με ακροάσεις
function longestStreak(days) {
  let best = { length: 0, from: null, to: null };
  let from = days[0];
  for (let i = 0; i < days.length; i += 1) {
    if (i === 0 || Date.parse(days[i]) - Date.parse(days[i - 1]) !== DAY_MS) from = days[i];
    const length = Math.round((Date.parse(days[i]) - Date.parse(from)) / DAY_MS) + 1;
    if (length > best.length) best = { length, from, to: days[i] };
  }
  return best;
}

// "Mar 3 → May 16, 2025" ή "Dec 20, 2024 → Feb 3, 2025"
function dateRange(from, to) {
  if (from === to) return longDate(from);
  return from.slice(0, 4) === to.slice(0, 4) ? `${shortDate(from)} → ${longDate(to)}` : `${longDate(from)} → ${longDate(to)}`;
}

// Ομοιότητα δύο περιόδων με βάση πόσο άκουγες τους ίδιους καλλιτέχνες (cosine στα ms)
function similarity(a, b) {
  let dot = 0;
  for (const [name, ms] of a.artists) dot += ms * (b.artists.get(name) || 0);
  const norm = (s) => Math.sqrt([...s.artists.values()].reduce((sum, ms) => sum + ms * ms, 0));
  return dot / (norm(a) * norm(b) || 1);
}

function mergeSegments(a, b) {
  const artists = new Map(a.artists);
  for (const [name, ms] of b.artists) artists.set(name, (artists.get(name) || 0) + ms);
  const tracks = new Map(a.tracks);
  for (const [key, t] of b.tracks) {
    const cur = tracks.get(key);
    tracks.set(key, cur ? { ...cur, count: cur.count + t.count } : t);
  }
  return { from: a.from, to: b.to, ms: a.ms + b.ms, artists, tracks };
}

// "Silver Sun (feat. X) - Radio Edit" → "Silver Sun"
const cleanTitle = (name = "") => name.replace(/\s*[([](feat|with)\.?[^)\]]*[)\]]/gi, "").replace(/\s+-\s+.*$/, "").trim() || name;

const titleCase = (g) => g.replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Οι "εποχές" σου: ξεκινάμε με μία περίοδο ανά χρονιά και ενώνουμε τις διπλανές που μοιάζουν περισσότερο
 * (ίδιοι καλλιτέχνες), μέχρι να μείνουν το πολύ 4. Ο τίτλος βγαίνει από το genre των καλλιτεχνών αν το ξέρουμε,
 * αλλιώς από τον πρώτο καλλιτέχνη της εποχής.
 */
function buildEras(yearList, byYear, currentYear, genresOf) {
  let segments = [];
  for (const year of yearList) {
    const y = byYear.get(year);
    const seg = { from: year, to: year, ms: y.ms, artists: new Map([...y.artists].map(([n, a]) => [n, a.ms])), tracks: y.tracks };
    const last = segments.at(-1);
    // μικρές χρονιές (λίγα λεπτά) πάνε στην προηγούμενη εποχή, για να μη βγαίνει εποχή από 3 τραγούδια
    if (last && hoursOf(y.ms) < MIN_YEAR_HOURS) segments[segments.length - 1] = mergeSegments(last, seg);
    else segments.push(seg);
  }
  // αν η πρώτη εποχή είναι μικρή, ενώνεται με την επόμενη
  while (segments.length > 1 && hoursOf(segments[0].ms) < MIN_YEAR_HOURS) segments.splice(0, 2, mergeSegments(segments[0], segments[1]));

  // ενώνουμε πρώτα όσες μοιάζουν και είναι μικρές: έτσι οι χρονιές με τις πολλές ώρες κρατάνε δική τους εποχή
  const total = segments.reduce((sum, s) => sum + s.ms, 0) || 1;
  while (segments.length > MAX_ERAS) {
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < segments.length - 1; i += 1) {
      const score = similarity(segments[i], segments[i + 1]) - (segments[i].ms + segments[i + 1].ms) / total;
      if (score > bestScore) [best, bestScore] = [i, score];
    }
    segments.splice(best, 2, mergeSegments(segments[best], segments[best + 1]));
  }

  const usedTitles = new Set();
  return segments.map((s, i) => {
    const artists = [...s.artists.entries()].sort((a, b) => b[1] - a[1]);
    const topTrack = topBy(s.tracks, "count")[0];

    // genre της εποχής: οι ώρες των καλλιτεχνών της, στο πρώτο τους genre
    const genres = new Map();
    for (const [name, ms] of artists.slice(0, 30)) {
      const g = genresOf(name)?.[0];
      if (g) genres.set(g, (genres.get(g) || 0) + ms);
    }
    const genre = [...genres.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g).find((g) => !usedTitles.has(g));
    let title = genre ? `${titleCase(genre)} Years` : `The ${artists[0][0]} Era`;
    if (genre) usedTitles.add(genre);
    else if (usedTitles.has(title)) title = `The ${artists[1]?.[0] || artists[0][0]} Era`;
    usedTitles.add(title);

    const to = s.to === currentYear ? "today" : String(s.to);
    return {
      years: s.from === s.to && to !== "today" ? String(s.from) : `${s.from} – ${to}`,
      title,
      color: ERA_COLORS[i % ERA_COLORS.length],
      artists: artists.slice(0, 3).map(([name]) => name),
      track: topTrack ? `${cleanTitle(topTrack.name)} — ${topTrack.artist}` : "",
    };
  });
}

/**
 * Όλες οι κάρτες του My Evolution.
 * @param allPlays  export + καταγραφή ({ ts, ms, name, artist, id, year, month, day, date })
 * @param genresOf  (artistName) => [genres] από το spotify-meta.json, αν υπάρχουν
 */
export function buildEvolution(allPlays, { now = new Date(), genresOf = () => null } = {}) {
  const plays = allPlays.filter((p) => p.artist).sort((a, b) => a.ts.localeCompare(b.ts));
  if (!plays.length) return null;
  const currentYear = yearOf(now);

  const byYear = new Map(); // year → { ms, artists: name → {ms, trackId}, tracks: key → {name, artist, id, count} }
  const artists = new Map(); // name → { name, ms, first, playYears: year → count, times: [ts] }
  const tracks = new Map(); // όλων των εποχών
  const dayMs = new Map();
  let totalMs = 0;
  let counted = 0;

  for (const p of plays) {
    totalMs += p.ms;
    const y = bump(byYear, p.year, () => ({ ms: 0, artists: new Map(), tracks: new Map() }));
    y.ms += p.ms;
    const ya = bump(y.artists, p.artist, () => ({ name: p.artist, ms: 0, trackId: p.id }));
    ya.ms += p.ms;
    const a = bump(artists, p.artist, () => ({ name: p.artist, ms: 0, first: null, playYears: new Map(), times: [] }));
    a.ms += p.ms;
    dayMs.set(p.date, (dayMs.get(p.date) || 0) + p.ms);

    if (p.ms < MIN_PLAY_MS) continue;
    counted += 1;
    if (!a.first) a.first = p;
    a.playYears.set(p.year, (a.playYears.get(p.year) || 0) + 1);
    a.times.push(Date.parse(p.ts));
    const key = `${p.name}\u0000${p.artist}`;
    bump(y.tracks, key, () => ({ name: p.name, artist: p.artist, id: p.id, count: 0 })).count += 1;
    bump(tracks, key, () => ({ name: p.name, artist: p.artist, id: p.id, count: 0 })).count += 1;
  }

  const firstPlay = plays.find((p) => p.ms >= MIN_PLAY_MS) || plays[0];
  const firstYear = firstPlay.year;
  const allYears = Array.from({ length: currentYear - firstYear + 1 }, (_, i) => firstYear + i);
  const yearHours = (year) => hoursOf(byYear.get(year)?.ms || 0);
  const found = [...artists.values()].filter((a) => a.first);

  // ---- Hero ----
  const yearsOnSpotify = Math.max(1, Math.floor((now.getTime() - Date.parse(firstPlay.ts)) / YEAR_MS));
  const hero = [
    { label: "years on Spotify", value: String(yearsOnSpotify) },
    { label: "of music", value: `${Math.round(totalMs / 3.6e6).toLocaleString("en-US")} h` },
    { label: "plays (30s+)", value: counted.toLocaleString("en-US") },
    { label: "artists discovered", value: found.length.toLocaleString("en-US"), highlight: true },
  ];

  // ---- Ώρες ανά χρονιά ----
  const hoursPerYear = allYears.map((year) => ({ year: `'${String(year).slice(2)}`, hours: yearHours(year) }));
  const peakYearIndex = hoursPerYear.reduce((best, y, i) => (y.hours > hoursPerYear[best].hours ? i : best), 0);
  const peakYear = allYears[peakYearIndex];
  // σύγκριση της καλύτερης χρονιάς με 4 χρόνια πριν (ή την πρώτη χρονιά με ακροάσεις)
  const fromYear = [peakYear - 4, ...allYears].find((y) => y < peakYear && yearHours(y) > 0) ?? peakYear;
  const growthNote = {
    factor: yearHours(fromYear) ? Math.round(yearHours(peakYear) / yearHours(fromYear)) : null,
    from: { year: fromYear, hours: yearHours(fromYear) },
    to: { year: peakYear, hours: yearHours(peakYear) },
  };

  // ---- Πρώτο τραγούδι ----
  const firstTrack = {
    name: firstPlay.name,
    artist: firstPlay.artist,
    date: `${longDate(firstPlay.date)} · ${timeFmt.format(new Date(firstPlay.ts))}`,
    trackId: firstPlay.id,
  };

  // ---- Νέοι καλλιτέχνες ανά χρονιά ----
  const newPerYear = new Map();
  for (const a of found) newPerYear.set(a.first.year, (newPerYear.get(a.first.year) || 0) + 1);
  const newArtistsPerYear = allYears.map((year) => ({ year: String(year).slice(2), artists: newPerYear.get(year) || 0 }));
  const recordYear = allYears.reduce((best, y) => ((newPerYear.get(y) || 0) > (newPerYear.get(best) || 0) ? y : best), firstYear);
  const discoveryRecord = { year: recordYear, artists: newPerYear.get(recordYear) || 0 };

  // ---- Ο καλλιτέχνης που ανακάλυψες κάθε χρονιά ----
  const top10 = new Set(topBy(artists).slice(0, 10).map((a) => a.name));
  const bestFind = new Map();
  for (const a of found) {
    const cur = bestFind.get(a.first.year);
    if (!cur || a.ms > cur.ms) bestFind.set(a.first.year, a);
  }
  const discoveryLine = [...bestFind.keys()]
    .sort((a, b) => a - b)
    .map((year) => {
      const a = bestFind.get(year);
      return {
        year,
        artist: a.name,
        firstDate: shortDate(a.first.date),
        firstSong: a.first.name,
        hours: hoursOf(a.ms),
        minutes: Math.round(a.ms / 60000),
        topAllTime: top10.has(a.name),
        trackId: a.first.id,
      };
    });

  // ---- Χρονιές με αρκετή μουσική για #1 / race ----
  const solidYears = allYears.filter((y) => yearHours(y) >= MIN_YEAR_HOURS);

  // ---- #1 κάθε χρονιάς (καλλιτέχνης + το πιο παιγμένο τραγούδι της χρονιάς) ----
  // όλες οι χρονιές με ακροάσεις, ακόμα κι αν ήταν λίγα λεπτά
  const numberOneByYear = allYears.filter((y) => byYear.has(y)).reverse().map((year) => {
    const y = byYear.get(year);
    const artist = topBy(y.artists)[0];
    // το πιο παιγμένο τραγούδι του ίδιου του καλλιτέχνη εκείνη τη χρονιά
    const track = topBy(y.tracks, "count").find((t) => t.artist === artist.name);
    const hours = artist.ms < 3.6e6 ? `${Math.round(artist.ms / 6e4)} min` : `${hoursOf(artist.ms).toLocaleString("en-US")}h`;
    return {
      year,
      artist: artist.name,
      track: track ? `${cleanTitle(track.name)} · ${hours}` : hours,
      trackId: track?.id || artist.trackId,
    };
  });

  // ---- Artist race: θέση στο top 10 τα τελευταία 5 χρόνια ----
  const raceYears = solidYears.slice(-RACE_YEARS);
  const rankOf = new Map(raceYears.map((year) => [year, new Map(topBy(byYear.get(year).artists).slice(0, 10).map((a, i) => [a.name, i + 1]))]));
  const raceScore = new Map();
  for (const ranks of rankOf.values()) for (const [name, rank] of ranks) raceScore.set(name, (raceScore.get(name) || 0) + (11 - rank));
  const inTop = (name) => raceYears.filter((y) => rankOf.get(y).has(name)).length;
  const raceNames = [...raceScore.entries()]
    .filter(([name]) => inTop(name) >= Math.min(2, raceYears.length))
    .sort((a, b) => b[1] - a[1])
    .slice(0, RACE_ARTISTS)
    .map(([name]) => name);
  const artistRace = {
    years: raceYears.map(String),
    artists: raceNames.map((name) => ({ name, ranks: raceYears.map((y) => rankOf.get(y).get(name) ?? null) })),
  };

  // ---- Ride or die: σε πόσες χρονιές τους άκουσες (τουλάχιστον 3 ακροάσεις τη χρονιά) ----
  const loyalty = found
    .map((a) => ({ a, years: [...a.playYears.values()].filter((n) => n >= 3).length }))
    .filter((x) => x.years >= 2)
    .sort((x, y) => y.years - x.years || y.a.ms - x.a.ms)
    .slice(0, 5)
    .map(({ a, years }) => ({ artist: a.name, years, trackId: a.first.id }));

  // ---- Comebacks: το μεγαλύτερο κενό ανάμεσα σε δύο ακροάσεις, αν μετά γύρισες για τα καλά ----
  const comebacks = [];
  for (const a of found) {
    let gap = 0;
    let at = -1;
    for (let i = 1; i < a.times.length; i += 1) {
      if (a.times[i] - a.times[i - 1] > gap) [gap, at] = [a.times[i] - a.times[i - 1], i];
    }
    // πριν: τουλάχιστον 2 ακροάσεις · μετά: τουλάχιστον 3
    if (gap < YEAR_MS || at < 2 || a.times.length - at < 3) continue;
    comebacks.push({ artist: a.name, span: `${yearOf(a.times[at - 1])} → ${yearOf(a.times[at])}`, gapYears: round1(gap / YEAR_MS), trackId: a.first.id });
  }
  comebacks.sort((a, b) => b.gapYears - a.gapYears);

  // ---- Ρεκόρ όλων των εποχών ----
  const streak = longestStreak([...dayMs.keys()].sort());
  const [bigDay, bigDayMs] = [...dayMs.entries()].sort((a, b) => b[1] - a[1])[0];
  const mostPlayed = topBy(tracks, "count")[0];
  const records = [
    streak.length > 1 && { label: "Longest streak", value: `${streak.length} days`, sub: dateRange(streak.from, streak.to) },
    { label: "Biggest day ever", value: `${hoursOf(bigDayMs)} h`, sub: longDate(bigDay) },
    mostPlayed && { label: "Most played ever", value: mostPlayed.name, sub: `${mostPlayed.artist} · ${mostPlayed.count} plays`, small: true },
  ].filter(Boolean);

  // ---- Εποχές ----
  const eras = buildEras(allYears.filter((y) => byYear.has(y)), byYear, currentYear, genresOf);

  return {
    hero,
    growthNote,
    firstTrack,
    hoursPerYear,
    peakYearIndex,
    newArtistsPerYear,
    discoveryRecord,
    discoveryLine,
    eras,
    artistRace,
    numberOneByYear,
    loyalty,
    comebacks: comebacks.slice(0, 5),
    records,
    from: { year: firstYear, month: MONTHS[firstPlay.month - 1] },
  };
}
