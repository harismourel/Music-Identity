// Your daily playlist: 10 κομμάτια κάθε μέρα, όλα από όσα έχεις ήδη ακούσει.
//
// Κάθε θέση έχει το δικό της κριτήριο (με τη σειρά που μπαίνουν):
//   🌅 opener   πάντα πρώτο: κομμάτι με το οποίο ξεκίνησες τη μέρα σου 3+ φορές
//   💎 gem      10+ ακροάσεις, καμία τους τελευταίους 6 μήνες
//   📅 season   3+ ακροάσεις γύρω από τη σημερινή ημερομηνία (±7 μέρες) σε προηγούμενη χρονιά
//   🎯 signature το #1 κομμάτι ενός από τους 50 καλλιτέχνες που ακούς περισσότερο
//   ♾️ timeless ακροάσεις σε 3+ διαφορετικές χρονιές
//   🎸 genre    ένα είδος τη μέρα (από τα genres του Spotify) και ένα αγαπημένο σου από αυτό
//   🏆 month    το #1 κομμάτι σου ενός παλιού μήνα
//   📈 rising   το πρωτάκουσες τις τελευταίες 6 εβδομάδες και το έπαιξες 5+ φορές
//   🔀 opposite αγαπημένο από είδος που δεν έχεις ακούσει τον τελευταίο μήνα
//   🌙 closer   πάντα τελευταίο: το τελευταίο κομμάτι πριν σταματήσεις να ακούς (2+ ώρες κενό), 4+ φορές
//
// Για όλα: το πολύ 1 κομμάτι ανά καλλιτέχνη, όχι τα 20 που λιώνεις αυτόν τον μήνα,
// όχι όσα βγήκαν τις τελευταίες 7 μέρες. Αν ένα κριτήριο δεν έχει κομμάτι, η θέση πάει σε 💎.
// Η επιλογή μέσα σε κάθε κριτήριο είναι τυχαία, αλλά ίδια όλη τη μέρα (seed = η ημερομηνία).
//
// Τα είδη δίνονται απ' έξω (genreOf), για να δοκιμάζεται χωρίς δίκτυο.

// Τα genres του Spotify είναι λεπτομερή ("melodic house", "greek trap"): τα μαζεύουμε σε μεγάλα είδη.
// Η σειρά μετράει: το πρώτο που ταιριάζει κερδίζει ("greek trap" → Greek, "indie pop" → Indie).
const GENRE_GROUPS = [
  ["Greek", /\b(greek|laiko|entechno|rebetiko|skiladiko|nisiotika)\b/],
  ["Rap/Hip Hop", /\b(rap|hip hop|trap|drill|grime)\b/],
  ["Classical & Soundtracks", /\b(classical|neoclassical|compositional|soundtrack|score|orchestra|piano|ambient)\b/],
  ["Pop", /\b(dance pop|electropop|k-pop)\b/],
  ["Electronic", /\b(house|techno|trance|edm|electro\w*|dance|dubstep|drum and bass|dnb|garage|breakbeat|idm|downtempo|disco|synthwave|afro house)\b/],
  ["Metal", /\b(metal|metalcore|hardcore)\b/],
  ["Rock", /\b(rock|punk|grunge)\b/],
  ["Indie", /\b(indie|alternative|shoegaze|dream pop|new wave|post-punk|psych\w*|lo-fi|lofi)\b/],
  ["R&B & Soul", /\b(r&b|soul|funk|neo soul)\b/],
  ["Jazz & Blues", /\b(jazz|blues|swing)\b/],
  ["Latin", /\b(latin|reggaeton|salsa|bachata|cumbia)\b/],
  ["Folk", /\b(folk|singer-songwriter|acoustic)\b/],
  ["Pop", /\bpop\b/],
];

// Το μεγάλο είδος ενός καλλιτέχνη: όποια ομάδα μαζεύει τα περισσότερα genres του (σε ισοπαλία η πρώτη)
export function broadGenre(genres = []) {
  const count = new Map();
  for (const g of genres) {
    const group = GENRE_GROUPS.find(([, re]) => re.test(String(g).toLowerCase()));
    if (group) count.set(group[0], (count.get(group[0]) || 0) + 1);
  }
  let best = null;
  for (const [name] of GENRE_GROUPS) if (count.get(name) > (count.get(best) || 0)) best = name;
  return best;
}

const MIN_PLAY_MS = 30000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const DAILY = {
  noRepeatDays: 7,
  hotWindowDays: 30, // "ό,τι λιώνεις": τα 20 πιο ακουσμένα των τελευταίων 30 ημερών
  hotTop: 20,
  dayStartHour: 5, // η μέρα ξεκινάει στις 05:00 (μια ακρόαση στις 2 τα ξημερώματα ανήκει στην προηγούμενη)
  openerMin: 3,
  gemMinPlays: 10,
  gemDays: 180,
  oldDays: 90, // τα περισσότερα κριτήρια: καμία ακρόαση τους τελευταίους 3 μήνες
  seasonWindowDays: 7,
  seasonMinPlays: 3,
  signatureArtists: 50,
  timelessYears: 3,
  genreMinPlays: 5,
  genreFreshDays: 30, // είδος/αντίθετο: όχι κάτι που άκουσες τον τελευταίο μήνα
  genreMinArtists: 3, // ένα είδος μετράει αν έχεις 3+ καλλιτέχνες του
  weekDays: 7,
  risingDays: 42,
  risingMinPlays: 5,
  closerGapMs: 2 * 60 * 60 * 1000,
  closerMin: 4,
};

// Η σειρά των θέσεων: opener πρώτο, closer τελευταίο, τα ενδιάμεσα ανακατεύονται κάθε μέρα
export const CRITERIA = ["opener", "gem", "season", "signature", "timeless", "genre", "month", "rising", "opposite", "closer"];

export const trackKey = (name, artist) => `${artist}|${name}`;

// Μικρή γεννήτρια τυχαίων με seed (mulberry32), για να βγαίνει ίδια λίστα όλη τη μέρα
function seeded(text) {
  let h = 1779033703;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const addDays = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const daysApart = (a, b) => Math.abs(Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY_MS));

// Το ίδιο μήνα-μέρα σε άλλη χρονιά (29/2 → 28/2)
function sameDayIn(year, today) {
  const md = today.slice(5) === "02-29" ? "02-28" : today.slice(5);
  return `${year}-${md}`;
}

// Στατιστικά ανά κομμάτι από τις ακροάσεις (30"+)
export function trackStats(plays) {
  const tracks = new Map();
  for (const p of plays) {
    if (p.ms < MIN_PLAY_MS || !p.name || !p.artist) continue;
    const key = trackKey(p.name, p.artist);
    let t = tracks.get(key);
    if (!t) {
      t = { key, name: p.name, artist: p.artist, trackId: null, plays: 0, first: p.ts, last: p.ts, years: new Set() };
      tracks.set(key, t);
    }
    t.plays += 1;
    if (p.id) t.trackId = p.id;
    if (p.ts < t.first) t.first = p.ts;
    if (p.ts > t.last) t.last = p.ts;
    t.years.add((p.date || p.ts).slice(0, 4));
  }
  return tracks;
}

// Οι υποψήφιοι κάθε κριτηρίου (λίστες από κλειδιά κομματιών)
export function candidatePools({ plays, today, genreOf = () => null }) {
  const counted = plays.filter((p) => p.ms >= MIN_PLAY_MS && p.name && p.artist).sort((a, b) => a.ts.localeCompare(b.ts));
  const tracks = trackStats(counted);
  if (!counted.length) return { tracks, pools: {}, hot: new Set(), genre: null, weekGenre: null };

  // Τα παράθυρα μετράνε από την τελευταία ακρόαση, ώστε ένα παλιό export να δίνει αποτέλεσμα
  const end = Date.parse(counted.at(-1).ts);
  const since = (days) => new Date(end - days * DAY_MS).toISOString();
  const notSince = (days) => {
    const cut = since(days);
    return (t) => t.last < cut;
  };
  const old = notSince(DAILY.oldDays);
  const list = [...tracks.values()];
  const keys = (arr) => arr.map((t) => t.key);

  // "ό,τι λιώνεις": δεν μπαίνει σε κανένα κριτήριο
  const recent = new Map();
  const hotFrom = since(DAILY.hotWindowDays);
  for (const p of counted) if (p.ts >= hotFrom) recent.set(trackKey(p.name, p.artist), (recent.get(trackKey(p.name, p.artist)) || 0) + 1);
  const hot = new Set([...recent.entries()].sort((a, b) => b[1] - a[1]).slice(0, DAILY.hotTop).map(([k]) => k));

  // 🌅 πρώτο της μέρας / 🌙 τελευταίο πριν από κενό 2+ ωρών
  const openers = new Map();
  const closers = new Map();
  const dayOf = (p) => (p.hour != null && p.hour < DAILY.dayStartHour ? addDays(p.date, -1) : p.date || p.ts.slice(0, 10));
  let prevDay = null;
  counted.forEach((p, i) => {
    const key = trackKey(p.name, p.artist);
    const day = dayOf(p);
    if (day !== prevDay) openers.set(key, (openers.get(key) || 0) + 1);
    prevDay = day;
    const next = counted[i + 1];
    if (next && Date.parse(next.ts) - Date.parse(p.ts) > DAILY.closerGapMs) closers.set(key, (closers.get(key) || 0) + 1);
  });
  const atLeast = (map, min) => [...map.entries()].filter(([, n]) => n >= min).map(([k]) => tracks.get(k));

  // 📅 γύρω από τη σημερινή ημερομηνία, σε προηγούμενη χρονιά
  const thisYear = Number(today.slice(0, 4));
  const seasonCount = new Map();
  for (const p of counted) {
    const date = p.date || p.ts.slice(0, 10);
    // η ίδια μέρα στην ίδια, την προηγούμενη ή την επόμενη χρονιά (π.χ. 28 Δεκ 2025 ↔ 3 Ιαν 2026)
    const y = Number(date.slice(0, 4));
    const year = [y - 1, y, y + 1].find((a) => a < thisYear && daysApart(date, sameDayIn(a, today)) <= DAILY.seasonWindowDays);
    if (year == null) continue;
    const k = `${trackKey(p.name, p.artist)}#${year}`;
    seasonCount.set(k, (seasonCount.get(k) || 0) + 1);
  }
  const season = new Set();
  for (const [k, n] of seasonCount) if (n >= DAILY.seasonMinPlays) season.add(k.slice(0, k.lastIndexOf("#")));

  // 🏆 το #1 κάθε μήνα (όχι οι τελευταίοι 3 μήνες)
  const byMonth = new Map();
  for (const p of counted) {
    const m = (p.date || p.ts).slice(0, 7);
    if (!byMonth.has(m)) byMonth.set(m, new Map());
    const c = byMonth.get(m);
    const k = trackKey(p.name, p.artist);
    c.set(k, (c.get(k) || 0) + 1);
  }
  const lastMonth = since(DAILY.oldDays).slice(0, 7);
  const monthOnes = new Set();
  for (const [m, c] of byMonth) {
    if (m >= lastMonth) continue;
    monthOnes.add([...c.entries()].sort((a, b) => b[1] - a[1])[0][0]);
  }

  // 🎯 το #1 κάθε top καλλιτέχνη
  const byArtist = new Map();
  for (const t of list) byArtist.set(t.artist, [...(byArtist.get(t.artist) || []), t]);
  const signature = [...byArtist.entries()]
    .map(([, ts]) => ({ total: ts.reduce((s, t) => s + t.plays, 0), top: [...ts].sort((a, b) => b.plays - a.plays)[0] }))
    .sort((a, b) => b.total - a.total)
    .slice(0, DAILY.signatureArtists)
    .map((a) => a.top);

  // 🎸 / 🔀 είδη: μετράνε όσα έχουν 3+ καλλιτέχνες με αγαπημένο κομμάτι (5+ ακροάσεις)
  const loved = list.filter((t) => t.plays >= DAILY.genreMinPlays);
  const genreArtists = new Map();
  for (const t of loved) {
    const g = genreOf(t.artist);
    if (!g) continue;
    if (!genreArtists.has(g)) genreArtists.set(g, new Set());
    genreArtists.get(g).add(t.artist);
  }
  const genres = [...genreArtists.entries()]
    .filter(([, a]) => a.size >= DAILY.genreMinArtists)
    .map(([g]) => g)
    .sort();
  const dayNumber = Math.floor(Date.parse(`${today}T00:00:00Z`) / DAY_MS);
  const genre = genres.length ? genres[dayNumber % genres.length] : null;
  const fresh = notSince(DAILY.genreFreshDays);

  // Το είδος της εβδομάδας και όσα είδη δεν άκουσες τον τελευταίο μήνα
  const weekFrom = since(DAILY.weekDays);
  const monthFrom = since(DAILY.genreFreshDays);
  const weekCount = new Map();
  const monthGenres = new Set();
  for (const p of counted) {
    if (p.ts < monthFrom) continue;
    const g = genreOf(p.artist);
    if (!g) continue;
    monthGenres.add(g);
    if (p.ts >= weekFrom) weekCount.set(g, (weekCount.get(g) || 0) + 1);
  }
  const weekGenre = [...weekCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const opposite = genres.filter((g) => g !== weekGenre && !monthGenres.has(g));

  const pools = {
    opener: keys(atLeast(openers, DAILY.openerMin).filter(old)),
    gem: keys(list.filter((t) => t.plays >= DAILY.gemMinPlays).filter(notSince(DAILY.gemDays))),
    season: keys([...season].map((k) => tracks.get(k)).filter(old)),
    signature: keys(signature.filter(old)),
    timeless: keys(list.filter((t) => t.years.size >= DAILY.timelessYears).filter(old)),
    genre: genre ? keys(loved.filter((t) => genreOf(t.artist) === genre).filter(fresh)) : [],
    month: keys([...monthOnes].map((k) => tracks.get(k)).filter(old)),
    rising: keys(list.filter((t) => t.first >= since(DAILY.risingDays) && t.plays >= DAILY.risingMinPlays)),
    opposite: keys(loved.filter((t) => opposite.includes(genreOf(t.artist))).filter(fresh)),
    closer: keys(atLeast(closers, DAILY.closerMin).filter(old)),
  };
  return { tracks, pools, hot, genre, weekGenre };
}

// Οι θέσεις που χρειάζονται τα είδη του Deezer
export const GENRE_CRITERIA = ["genre", "opposite"];

// Τα 10 της ημέρας. recent: κλειδιά κομματιών που βγήκαν τις τελευταίες 7 μέρες.
// genresReady = false: οι θέσεις 🎸/🔀 μένουν "pending" (χωρίς κομμάτι) μέχρι να έρθουν τα είδη.
// keep: η λίστα που ήδη βγήκε σήμερα· κρατιούνται όλα τα κομμάτια της και γεμίζουν μόνο οι "pending" θέσεις.
export function buildDailyPlaylist({ plays, today, genreOf = () => null, recent = new Set(), genresReady = true, keep = null }) {
  const { tracks, pools, hot, genre, weekGenre } = candidatePools({ plays, today, genreOf });
  if (!tracks.size) return null;

  const random = seeded(keep ? `${today}|genres` : today);
  const usedArtists = new Set();
  const usedKeys = new Set();
  for (const t of keep || []) {
    if (t.pending) continue;
    usedArtists.add(t.artist);
    usedKeys.add(t.key);
  }
  const ok = (k) => {
    const t = tracks.get(k);
    return t?.trackId && !hot.has(k) && !recent.has(k) && !usedKeys.has(k) && !usedArtists.has(t.artist);
  };
  function take(criterion, from = pools[criterion]) {
    const pool = (from || []).filter(ok).sort();
    if (!pool.length) return null;
    const t = tracks.get(pool[Math.floor(random() * pool.length)]);
    usedKeys.add(t.key);
    usedArtists.add(t.artist);
    return { criterion, name: t.name, artist: t.artist, trackId: t.trackId, key: t.key };
  }
  // Όσα δεν βρήκαν κομμάτι: 💎, κι αν τελειώσουν κι αυτά, οποιοδήποτε κομμάτι σου με 3+ ακροάσεις
  const anyPool = [...tracks.values()].filter((t) => t.plays >= 3).map((t) => t.key);
  const fallback = () => take("gem") || take("gem", anyPool);
  const result = (list) => ({
    date: today,
    genre,
    weekGenre,
    pools: Object.fromEntries(CRITERIA.map((c) => [c, pools[c]?.length || 0])),
    tracks: list.filter(Boolean),
  });

  // Γέμισμα μόνο των θέσεων που περίμεναν τα είδη, στην ίδια θέση
  if (keep) {
    const filled = keep.map((t) => (t.pending ? { pending: true, criterion: t.criterion, pick: null } : t));
    for (const slot of filled) if (slot.pending) slot.pick = take(slot.criterion);
    return result(filled.map((slot) => (slot.pending ? slot.pick || fallback() : slot)));
  }

  // τα ενδιάμεσα 8 ανακατεμένα
  const middle = CRITERIA.slice(1, -1);
  for (let i = middle.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [middle[i], middle[j]] = [middle[j], middle[i]];
  }
  const order = [CRITERIA[0], ...middle, CRITERIA.at(-1)];
  const waiting = (c) => !genresReady && GENRE_CRITERIA.includes(c);

  // Πρώτα τα κριτήρια με τους λιγότερους υποψήφιους, για να μη τους "φάνε" τον καλλιτέχνη τα μεγάλα
  const bySize = order.filter((c) => !waiting(c)).sort((a, b) => (pools[a]?.length || 0) - (pools[b]?.length || 0));
  const chosen = new Map();
  for (const c of bySize) chosen.set(c, take(c));
  return result(order.map((c) => (waiting(c) ? { criterion: c, pending: true } : chosen.get(c) || fallback())));
}

// Από το ιστορικό των προηγούμενων ημερών: ό,τι βγήκε τις τελευταίες 7 μέρες (όχι σήμερα)
export function recentKeys(history, today) {
  const from = addDays(today, -DAILY.noRepeatDays);
  const keys = new Set();
  for (const [date, list] of Object.entries(history || {})) {
    if (date >= from && date < today) for (const t of list) if (t.key) keys.add(t.key);
  }
  return keys;
}
