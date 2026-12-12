// Στατιστικά μιας χρονιάς από το Spotify export + ό,τι έχει καταγράψει ο server.
//
// Το export (Account → Privacy → Download your data → Extended streaming history)
// μπαίνει στο data/spotify-export/ (οποιοσδήποτε υποφάκελος). Διαβάζουμε ΜΟΝΟ τα
// Streaming_History_Audio_*.json και κρατάμε μόνο ό,τι χρειάζεται (ποτέ IP).
// Χώρα, συσκευή, shuffle κ.λπ. κρατιούνται μόνο ως σύνολα (habits) για το My Evolution.
//
// Για ό,τι παίχτηκε μετά το τέλος του export χρησιμοποιούμε την καταγραφή
// (server/data/spotify-plays.json). Εκεί δεν ξέρουμε πόσο ακριβώς άκουσες,
// οπότε τα λεπτά υπολογίζονται από τη διάρκεια του τραγουδιού (εκτίμηση).

import fs from "fs";
import path from "path";

const TZ = "Europe/Athens";
const MIN_PLAY_MS = 30000; // όπως το Spotify: κάτω από 30" δεν μετράει ως ακρόαση
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
const DAY_MS = 24 * 60 * 60 * 1000;

// ---------- Ώρα Ελλάδας ----------

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  weekday: "short",
  hourCycle: "h23",
});

function localTime(iso) {
  const p = {};
  for (const { type, value } of parts.formatToParts(new Date(iso))) p[type] = value;
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    weekday: WEEKDAYS[p.weekday],
    date: `${p.year}-${p.month}-${p.day}`,
  };
}

// "2026-10-13" → "Oct 13"
const shortDate = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;
const round1 = (n) => Math.round(n * 10) / 10;
const pct = (part, total) => (total ? Math.round((part / total) * 1000) / 10 : 0);

// ---------- Φόρτωση ----------

function findExportFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...findExportFiles(full));
    else if (/^Streaming_History_Audio_.*\.json$/.test(entry.name)) out.push(full);
  }
  return out.sort();
}

let exportCache = { signature: null, plays: [], habits: null, end: null };

// "iOS 17.1 (iPhone15,2)" → "iPhone" κ.λπ.
function deviceKind(platform) {
  const p = String(platform || "").toLowerCase();
  if (/web|partner/.test(p)) return "Web";
  if (p.includes("ios")) return "iPhone";
  if (p.includes("android")) return "Android";
  if (/osx|os x|mac/.test(p)) return "Mac";
  if (p.includes("windows")) return "Windows";
  return "Other";
}

// Σύνολα για όλο το ιστορικό: συσκευή ανά χρονιά, χώρες, πώς ξεκινάει/τελειώνει ένα τραγούδι
function newHabits() {
  return { total: 0, shuffle: 0, offline: 0, incognito: 0, start: {}, end: {}, devices: {}, countries: {} };
}
function addHabit(h, r, year, date) {
  h.total += 1;
  if (r.shuffle) h.shuffle += 1;
  if (r.offline) h.offline += 1;
  if (r.incognito_mode) h.incognito += 1;
  h.start[r.reason_start] = (h.start[r.reason_start] || 0) + 1;
  h.end[r.reason_end] = (h.end[r.reason_end] || 0) + 1;
  const kind = deviceKind(r.platform);
  h.devices[year] ??= {};
  h.devices[year][kind] = (h.devices[year][kind] || 0) + (r.ms_played || 0);
  const code = r.conn_country;
  if (code && code !== "ZZ") {
    const c = (h.countries[code] ??= { plays: 0, first: date, last: date });
    c.plays += 1;
    if (date < c.first) c.first = date;
    if (date > c.last) c.last = date;
  }
}

// Διαβάζει το export μία φορά· ξανά μόνο αν αλλάξουν τα αρχεία
export function loadExport(dir) {
  const files = findExportFiles(dir);
  const signature = files.map((f) => `${f}:${fs.statSync(f).size}:${fs.statSync(f).mtimeMs}`).join("|");
  if (signature === exportCache.signature) return exportCache;

  const plays = [];
  const habits = newHabits();
  for (const file of files) {
    for (const r of JSON.parse(fs.readFileSync(file, "utf8"))) {
      if (!r.master_metadata_track_name) continue; // podcasts, audiobooks κ.λπ.
      const time = localTime(r.ts);
      addHabit(habits, r, time.year, time.date);
      plays.push({
        ts: r.ts,
        ms: r.ms_played,
        name: r.master_metadata_track_name,
        artist: r.master_metadata_album_artist_name,
        album: r.master_metadata_album_album_name,
        id: r.spotify_track_uri?.split(":")[2] || null,
        fromExport: true,
        ...time,
      });
    }
  }
  plays.sort((a, b) => a.ts.localeCompare(b.ts));
  exportCache = { signature, plays, habits: habits.total ? habits : null, end: plays.at(-1)?.ts || null };
  if (files.length) console.log(`Spotify export: ${plays.length} plays until ${exportCache.end}`);
  return exportCache;
}

// Οι καταγραμμένες ακροάσεις που είναι μετά το τέλος του export
export function recordedAfter(recorded, exportEnd, exportPlays = []) {
  // Ίδιο track id με το export → ίδιο όνομα/καλλιτέχνη/άλμπουμ, για να μετράει στο ίδιο τραγούδι
  // (το API μπορεί να γράφει αλλιώς τον καλλιτέχνη από το export)
  const known = new Map();
  for (const p of exportPlays) if (p.id && !known.has(p.id)) known.set(p.id, p);

  return recorded
    .filter((p) => !exportEnd || p.playedAt > exportEnd)
    .map((p) => {
      const same = known.get(p.id);
      return {
        ts: p.playedAt,
        ms: p.durationMs || 0,
        name: same?.name ?? p.name,
        artist: same?.artist ?? (p.mainArtist || p.artist.split(", ")[0]),
        album: same?.album ?? p.album,
        id: p.id,
        fromExport: false,
        ...localTime(p.playedAt),
      };
    });
}

// ---------- Υπολογισμοί ----------

function countBy(list, keyOf) {
  const map = new Map();
  for (const item of list) {
    const key = keyOf(item);
    const cur = map.get(key) || { count: 0, ms: 0, first: item };
    cur.count += 1;
    cur.ms += item.ms;
    if (!cur.first.id && item.id) cur.first = item;
    map.set(key, cur);
  }
  return [...map.values()];
}

// Πόσες φορές το πολύ άκουσες κάθε τραγούδι μέσα σε 7 μέρες
function obsessions(counted) {
  const byTrack = new Map();
  for (const p of counted) {
    const key = `${p.name}\u0000${p.artist}`;
    if (!byTrack.has(key)) byTrack.set(key, []);
    byTrack.get(key).push(p);
  }
  const best = [];
  for (const plays of byTrack.values()) {
    let start = 0;
    let top = { plays: 0, date: null };
    for (let i = 0; i < plays.length; i += 1) {
      const t = Date.parse(plays[i].ts);
      while (t - Date.parse(plays[start].ts) > 7 * DAY_MS) start += 1;
      if (i - start + 1 > top.plays) top = { plays: i - start + 1, date: plays[i].date };
    }
    best.push({ name: plays[0].name, artist: plays[0].artist, plays: top.plays, date: shortDate(top.date) });
  }
  return best.sort((a, b) => b.plays - a.plays).slice(0, 5);
}

// Τραγούδια που σταματάς πριν τα 30" (μόνο από το export: η καταγραφή δεν το ξέρει)
function alwaysSkipped(yearPlays) {
  const byTrack = new Map();
  for (const p of yearPlays) {
    if (!p.fromExport) continue;
    const key = `${p.name}\u0000${p.artist}`;
    const cur = byTrack.get(key) || { name: p.name, artist: p.artist, starts: 0, skips: 0 };
    cur.starts += 1;
    if (p.ms < MIN_PLAY_MS) cur.skips += 1;
    byTrack.set(key, cur);
  }
  return [...byTrack.values()]
    .filter((r) => r.starts >= 12)
    .map(({ name, artist, starts, skips }) => ({ name, artist, starts, skipPct: Math.round((skips / starts) * 100) }))
    .sort((a, b) => b.skipPct - a.skipPct || b.starts - a.starts)
    .slice(0, 5);
}

// Η μεγαλύτερη σειρά συνεχόμενων ημερών με ακρόαση
function longestStreak(dates, today) {
  const days = [...new Set(dates)].sort();
  let best = { length: 0, from: null, to: null };
  let from = days[0];
  for (let i = 0; i < days.length; i += 1) {
    const isNext = i > 0 && Date.parse(days[i]) - Date.parse(days[i - 1]) === DAY_MS;
    if (!isNext) from = days[i];
    const length = Math.round((Date.parse(days[i]) - Date.parse(from)) / DAY_MS) + 1;
    if (length > best.length) best = { length, from, to: days[i] };
  }
  const ongoing = best.to && Date.parse(today) - Date.parse(best.to) <= DAY_MS;
  return { ...best, ongoing };
}

/**
 * Όλα τα νούμερα μιας χρονιάς, στο ίδιο σχήμα με το spotifyMock.js.
 * allPlays: export + καταγραφή, ταξινομημένα κατά ώρα.
 */
// Οι 4 εποχές της χρονιάς. Χειμώνας = Ιαν, Φεβ και Δεκ της ίδιας χρονιάς (για να μη μπλέκουν δύο χρονιές).
const SEASONS = [
  { key: "winter", months: [1, 2, 12] },
  { key: "spring", months: [3, 4, 5] },
  { key: "summer", months: [6, 7, 8] },
  { key: "autumn", months: [9, 10, 11] },
];

function seasons(yearPlays, isCurrent, today) {
  return SEASONS.map(({ key, months }) => {
    const plays = yearPlays.filter((p) => months.includes(p.month));
    const counted = plays.filter((p) => p.ms >= MIN_PLAY_MS);
    if (!counted.length) return { key, months, tracks: [] }; // π.χ. εποχή που δεν έχει έρθει ακόμα
    const tracks = countBy(counted, (p) => `${p.name}\u0000${p.artist}`)
      .sort((a, b) => b.count - a.count || b.ms - a.ms)
      .slice(0, 3)
      .map((t) => ({ id: t.first.id, name: t.first.name, artist: t.first.artist, plays: t.count }));
    const artist = countBy(plays, (p) => p.artist).sort((a, b) => b.ms - a.ms)[0];
    return {
      key,
      months,
      tracks,
      topArtist: artist.first.artist,
      minutes: Math.round(plays.reduce((s, p) => s + p.ms, 0) / 60000),
      inProgress: isCurrent && months.includes(today.month),
    };
  });
}

// Σήμερα (μόνο στην τρέχουσα χρονιά): λεπτά, τραγούδια και ο μέσος όρος της χρονιάς ανά μέρα
function todayStats(yearPlays, today, totalMs) {
  const plays = yearPlays.filter((p) => p.date === today.date);
  const counted = plays.filter((p) => p.ms >= MIN_PLAY_MS);
  const dayOfYear = Math.round((Date.UTC(today.year, today.month - 1, today.day) - Date.UTC(today.year, 0, 1)) / DAY_MS) + 1;
  const top = countBy(counted, (p) => `${p.name}\u0000${p.artist}`).sort((a, b) => b.count - a.count || b.ms - a.ms)[0];
  return {
    date: today.date,
    minutes: Math.round(plays.reduce((s, p) => s + p.ms, 0) / 60000),
    songs: counted.length,
    avgMinutes: Math.round(totalMs / 60000 / dayOfYear),
    topTrack: top && top.count > 1 ? { name: top.first.name, artist: top.first.artist, plays: top.count } : null,
  };
}

// Καθημερινές (Δευ–Παρ) και Σαββατοκύριακο (Σαβ–Κυρ): top καλλιτέχνες και πόσο ακούς το ΣΚ.
// weights: ώρες ανά καλλιτέχνη, για το genre κάθε πλευράς (το βάζει το enrich, μετά σβήνονται)
const WEEKEND = new Set([5, 6]);
function weekparts(yearPlays, totalMs) {
  const side = (plays) => {
    const artists = countBy(plays, (p) => p.artist).sort((a, b) => b.ms - a.ms);
    return {
      top: artists.slice(0, 3).map((a) => ({ name: a.first.artist, hours: round1(a.ms / 3.6e6), trackId: a.first.id })),
      weights: artists.slice(0, 30).map((a) => ({ name: a.first.artist, ms: a.ms, trackId: a.first.id })),
    };
  };
  const weekend = yearPlays.filter((p) => WEEKEND.has(p.weekday));
  const weekday = yearPlays.filter((p) => !WEEKEND.has(p.weekday));
  if (!weekend.length || !weekday.length) return null;
  const weekendMs = weekend.reduce((s, p) => s + p.ms, 0);
  return { weekday: side(weekday), weekend: side(weekend), weekendPct: Math.round(pct(weekendMs, totalMs)) };
}

// genreOf(weights) → το πρώτο genre της πλευράς (ή null). Σβήνει τα weights.
export function finishWeekparts(wp, genreOf = () => null, imageOf = () => null) {
  if (!wp) return null;
  const finish = ({ top, weights }) => ({
    top: top.map(({ trackId, ...a }) => ({ ...a, image: imageOf(trackId) })),
    genre: genreOf(weights),
  });
  if (!wp.weekday.weights) return wp; // ήδη έτοιμο
  return { ...wp, weekday: finish(wp.weekday), weekend: finish(wp.weekend) };
}

// Το τραγούδι που έφτασε πιο γρήγορα τα 20 ακούσματα (στο Records: "4 days" + το όνομα) (από το πρώτο του άκουσμα, σε όλο το ιστορικό).
// Μετράει μόνο αν το 20ό άκουσμα έγινε μέσα στη χρονιά.
const OBSESSION_PLAYS = 20;
function fastestObsession(allPlays, year) {
  const byTrack = new Map();
  for (const p of allPlays) {
    if (p.ms < MIN_PLAY_MS) continue;
    const key = `${p.name}\u0000${p.artist}`;
    const list = byTrack.get(key) || [];
    if (list.length < OBSESSION_PLAYS) list.push(p);
    byTrack.set(key, list);
  }
  let best = null;
  for (const list of byTrack.values()) {
    if (list.length < OBSESSION_PLAYS) continue;
    const last = list[OBSESSION_PLAYS - 1];
    if (last.year !== year) continue;
    const ms = Date.parse(last.ts) - Date.parse(list[0].ts);
    if (!best || ms < best.ms) best = { ms, name: last.name, artist: last.artist };
  }
  if (!best) return null;
  const hours = best.ms / 3.6e6;
  const value = hours < 24 ? `${Math.max(1, Math.round(hours))} hours` : `${Math.ceil(hours / 24)} days`;
  return { value: value.replace(/^1 (hour|day)s$/, "1 $1"), name: best.name, artist: best.artist };
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function buildYear(allPlays, year, { now = new Date(), exportEnd = null } = {}) {
  const today = localTime(now.toISOString());
  const isCurrent = year === today.year;
  const yearPlays = allPlays.filter((p) => p.year === year);
  if (!yearPlays.length) return null;

  const counted = yearPlays.filter((p) => p.ms >= MIN_PLAY_MS);
  const totalMs = yearPlays.reduce((s, p) => s + p.ms, 0);

  // σύγκριση με την ίδια περίοδο πέρσι (για την τρέχουσα χρονιά) ή με όλη την περσινή
  const upTo = (p) => !isCurrent || p.month < today.month || (p.month === today.month && p.day <= today.day);
  const prevMs = allPlays.filter((p) => p.year === year - 1 && upTo(p)).reduce((s, p) => s + p.ms, 0);

  const monthly = MONTHS.map((month) => ({ month, minutes: 0 }));
  const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
  const byDay = new Map();
  let nightMs = 0;
  let commuteMs = 0;
  for (const p of yearPlays) {
    monthly[p.month - 1].minutes += p.ms / 60000;
    heatmap[p.weekday][p.hour] += p.ms / 60000;
    byDay.set(p.date, (byDay.get(p.date) || 0) + p.ms);
    if (p.hour >= 22 || p.hour < 4) nightMs += p.ms;
    if ([7, 8, 9, 17, 18, 19].includes(p.hour)) commuteMs += p.ms;
  }
  monthly.forEach((m) => (m.minutes = Math.round(m.minutes)));

  // πρώτη φορά που άκουσες κάθε καλλιτέχνη (σε όλο το ιστορικό)
  const firstYear = new Map();
  for (const p of allPlays) if (p.ms >= MIN_PLAY_MS && !firstYear.has(p.artist)) firstYear.set(p.artist, p.year);
  const newArtists = [...firstYear.values()].filter((y) => y === year).length;
  const knownBefore = new Set(allPlays.filter((p) => p.year < year).map((p) => p.artist));
  const loyalMs = yearPlays.filter((p) => knownBefore.has(p.artist)).reduce((s, p) => s + p.ms, 0);

  const tracks = countBy(counted, (p) => `${p.name}\u0000${p.artist}`).sort((a, b) => b.count - a.count || b.ms - a.ms);
  const artists = countBy(yearPlays, (p) => p.artist).sort((a, b) => b.ms - a.ms);
  const albums = countBy(counted, (p) => `${p.album}\u0000${p.artist}`).sort((a, b) => b.count - a.count || b.ms - a.ms);

  const topTracks = tracks.slice(0, 10).map((t) => ({
    id: t.first.id,
    name: t.first.name,
    artist: t.first.artist,
    plays: t.count,
  }));
  const topArtists = artists.slice(0, 10).map((a) => ({ name: a.first.artist, hours: round1(a.ms / 3.6e6), trackId: a.first.id }));
  const topAlbums = albums.slice(0, 10).map((a) => ({ name: a.first.album, artist: a.first.artist, trackId: a.first.id }));

  const [bigDay, bigMs] = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
  const bestMonth = monthly.reduce((best, m, i) => (m.minutes > monthly[best].minutes ? i : best), 0);
  const obsession = fastestObsession(allPlays, year);
  const streak = longestStreak(counted.map((p) => p.date), today.date);
  const changePct = prevMs ? Math.round(((totalMs - prevMs) / prevMs) * 100) : null;

  const commuterPct = pct(commuteMs, totalMs);
  const nightPct = pct(nightMs, totalMs);
  const loyaltyPct = pct(loyalMs, totalMs);

  return {
    year,
    computed: {
      at: now.toISOString(),
      exportUntil: exportEnd ? shortDate(localTime(exportEnd).date) : null,
      recordedPlays: yearPlays.filter((p) => !p.fromExport).length,
      plays: yearPlays.length,
    },
    kpis: {
      topTrack: topTracks[0] ? { ...topTracks[0] } : null,
      topArtist: topArtists[0]
        ? { name: topArtists[0].name, hours: topArtists[0].hours, rank: 1, totalArtists: artists.length }
        : null,
      minutes: { total: Math.round(totalMs / 60000), changePct },
    },
    monthly,
    // value: 0–100 για το σχήμα του radar (ίδια κλίμακα με το spotifyMock), label: το πραγματικό νούμερο
    dna: [
      { metric: "Commuter", value: Math.min(100, Math.round(commuterPct)), label: `${Math.round(commuterPct)}%` },
      { metric: "Night Owl", value: Math.min(100, Math.round(nightPct * 3.5)), label: `${Math.round(nightPct)}%` },
      { metric: "Discovery", value: Math.min(100, Math.round(newArtists / 6.6)), label: `${newArtists} new` },
      { metric: "Loyalty", value: Math.min(100, Math.round(loyaltyPct)), label: `${Math.round(loyaltyPct)}%` },
    ],
    heatmap: heatmap.map((row) => row.map(Math.round)),
    commuterPct: Math.round(commuterPct),
    obsessions: obsessions(counted),
    skipped: alwaysSkipped(yearPlays),
    topTracks,
    topArtists,
    topAlbums,
    weekparts: weekparts(yearPlays, totalMs),
    seasons: seasons(yearPlays, isCurrent, today),
    today: isCurrent ? todayStats(yearPlays, today, totalMs) : null,
    records: [
      { label: "Biggest day", value: `${round1(bigMs / 3.6e6)} h`, sub: shortDate(bigDay) },
      {
        label: "Longest streak",
        value: `${streak.length} days`,
        sub: streak.ongoing && isCurrent ? "ongoing 🔥" : `${shortDate(streak.from)} → ${shortDate(streak.to)}`,
      },
      { label: "New artists", value: newArtists.toLocaleString("en-US"), sub: isCurrent ? "and counting" : "first time heard", highlight: true },
      {
        label: "Unique tracks",
        value: new Set(yearPlays.map((p) => `${p.name}\u0000${p.artist}`)).size.toLocaleString("en-US"),
        sub: `${artists.length.toLocaleString("en-US")} artists`,
      },
      { label: "Best month", value: MONTH_NAMES[bestMonth], sub: `${round1(monthly[bestMonth].minutes / 60)} h` },
      obsession
        ? { label: "Fastest obsession", value: obsession.value, sub: obsession.name }
        : { label: "Fastest obsession", value: "—", sub: `no song hit ${OBSESSION_PLAYS} plays yet` },
    ],
    // για τα genres: ώρες ανά καλλιτέχνη (τα genres τα δίνει το API ανά καλλιτέχνη)
    artistWeights: artists.slice(0, 50).map((a) => ({ name: a.first.artist, ms: a.ms, trackId: a.first.id })),
  };
}

// Genres: κάθε καλλιτέχνης μετράει με τις ώρες του, στο πρώτο του genre
export function buildGenres(artistWeights, genresOf) {
  const totals = new Map();
  let known = 0;
  const all = new Set();
  for (const a of artistWeights) {
    const genres = genresOf(a) || [];
    genres.forEach((g) => all.add(g));
    if (!genres.length) continue;
    known += a.ms;
    totals.set(genres[0], (totals.get(genres[0]) || 0) + a.ms);
  }
  if (!known) return null;
  const title = (g) => g.replace(/\b\w/g, (c) => c.toUpperCase());
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 5).map(([g, ms]) => ({ name: title(g), value: Math.round((ms / known) * 100) }));
  const other = 100 - top.reduce((s, g) => s + g.value, 0);
  return {
    genres: other > 0 ? [...top, { name: "Other", value: other }] : top,
    totalGenres: all.size,
    topGenre: { name: top[0].name, sharePct: top[0].value },
  };
}

// On This Day: ένα μόνο γεγονός για τη σημερινή μέρα (ίδιος μήνας και μέρα) από προηγούμενες χρονιές.
// Πρώτα ένα τραγούδι που άκουσες πρώτη φορά σαν σήμερα και έγινε αγαπημένο.
// Αλλιώς το τραγούδι που έπαιξες τις περισσότερες φορές σαν σήμερα (σε ισοπαλία η πιο πρόσφατη χρονιά).
const FIRST_HEARD_MIN_PLAYS = 10;

export function buildOnThisDay(allPlays, now = new Date()) {
  const today = localTime(now.toISOString());
  const monthDay = today.date.slice(5);
  const keyOf = (p) => `${p.name}|${p.artist}`;
  const counted = allPlays.filter((p) => p.ms >= MIN_PLAY_MS).sort((a, b) => a.ts.localeCompare(b.ts));

  const firstPlay = new Map();
  const total = new Map();
  for (const p of counted) {
    const key = keyOf(p);
    if (!firstPlay.has(key)) firstPlay.set(key, p);
    total.set(key, (total.get(key) || 0) + 1);
  }
  const isThisDay = (p) => p.year < today.year && p.date.slice(5) === monthDay;
  const fact = (p, kind, plays) => ({
    kind,
    yearsAgo: today.year - p.year,
    date: p.date,
    name: p.name,
    artist: p.artist,
    trackId: p.id,
    plays,
  });

  const firsts = [...firstPlay.values()].filter(isThisDay);
  if (firsts.length) {
    const best = firsts.reduce((a, b) => (total.get(keyOf(b)) > total.get(keyOf(a)) ? b : a));
    if (total.get(keyOf(best)) >= FIRST_HEARD_MIN_PLAYS) return fact(best, "first", total.get(keyOf(best)));
  }

  const byTrackYear = new Map();
  for (const p of counted) {
    if (!isThisDay(p)) continue;
    const key = `${p.year}|${keyOf(p)}`;
    const cur = byTrackYear.get(key) || { p, plays: 0 };
    cur.plays += 1;
    byTrackYear.set(key, cur);
  }
  if (!byTrackYear.size) return null;
  const top = [...byTrackYear.values()].reduce((a, b) =>
    b.plays > a.plays || (b.plays === a.plays && b.p.year > a.p.year) ? b : a,
  );
  return fact(top.p, "played", top.plays);
}
