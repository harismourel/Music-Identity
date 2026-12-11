// Music Radar: νέες κυκλοφορίες από τα αγαπημένα σου και 5 προτάσεις στο ύφος σου.
//
// 1. Αγαπημένα του μήνα: οι καλλιτέχνες που άκουσες σε 5+ διαφορετικές μέρες τις τελευταίες 30
//    (όχι οι ώρες: ένα μπίνζ μιας μέρας δεν σε κάνει fan).
// 2. Τα είδη σου: κάθε αγαπημένος παίρνει το είδος των κυκλοφοριών του στο Deezer. Ένα είδος
//    μετράει μόνο αν το ακούς από 3+ αγαπημένους. Αν το ακούς από έναν μόνο, δεν βγάζει προτάσεις.
// 3. Υποψήφιοι: οι "related" του Deezer για κάθε αγαπημένο, με 10K+ fans.
//    Κρατάμε όποιον είναι σε είδος σου ΚΑΙ έχει στη δική του λίστα "related" 2+ αγαπημένους σου
//    (αμφίδρομη ομοιότητα: κόβει τις τυχαίες προτάσεις).
// 4. Σειρά: ταίριασμα × δημοτικότητα × φρεσκάδα. Από κάθε κυκλοφορία παίζει το πιο δημοφιλές
//    κομμάτι που δεν έχεις ακούσει.
//
// Αν με τα αυστηρά κριτήρια δεν βρεθούν 5, χαλαρώνουν ένα βήμα τη φορά (το είδος και τα fans μένουν πάντα).
// Οι πιο αυστηρές προτάσεις μπαίνουν πρώτες.
//
// Για ταχύτητα: τα είδη βγαίνουν από τη λίστα κυκλοφοριών που φέρνουμε ούτως ή άλλως (genre_id),
// και ο έλεγχος "αμφίδρομης ομοιότητας" (1 κλήση) γίνεται μόνο σε όσους έχουν νέα κυκλοφορία
// σε είδος σου, και σταματάει μόλις βρεθούν αρκετοί.
//
// Όλες οι εξωτερικές κλήσεις έρχονται απ' έξω (deezer, findOnSpotify), για να δοκιμάζεται εύκολα.

const MIN_PLAY_MS = 30000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const RADAR = {
  favoriteWindowDays: 30,
  favoriteMinDays: 5, // αγαπημένος = 5+ διαφορετικές μέρες στις 30
  maxFavorites: 15,
  ownWindowDays: 180, // δεν προτείνουμε όσους ήδη ακούς (top 30 του εξαμήνου)
  ownArtists: 30,
  genreMinArtists: 3,
  minFans: 10000,
  mutualMin: 2,
  candidates: 40, // πόσους υποψήφιους ελέγχουμε το πολύ
  theirRelated: 50, // πόσο μεγάλη λίστα "related" του υποψηφίου κοιτάμε για τους αγαπημένους σου
  ownDays: 28, // New from your favorites: 4 εβδομάδες
  ownShown: 6,
  similarDays: 60, // Picked for your taste: 2 μήνες...
  similarMaxDays: 180, // ...ή 6 αν δεν βρεθούν 5
  picks: 5,
  spare: 3, // έξτρα, για να μπαίνουν στη θέση όσων πατήσεις 👎
};

// Τα είδη του Deezer (genre_id των κυκλοφοριών)
const GENRES = {
  132: "Pop", 116: "Rap/Hip Hop", 152: "Rock", 113: "Dance", 165: "R&B", 85: "Alternative", 106: "Electro",
  466: "Folk", 144: "Reggae", 129: "Jazz", 98: "Classical", 173: "Soundtracks", 464: "Metal", 169: "Soul & Funk",
  2: "African", 12: "Arabic", 16: "Asian", 75: "Brazilian", 81: "Indian", 197: "Latin", 153: "Blues", 84: "Country",
};
export const genreName = (id) => GENRES[id] || null;

// "Fred again.." → "fred again", "Song (feat. X)" → "song"
export function norm(s = "") {
  return String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[([][^)\]]*\b(feat|ft|with)\b[^)\]]*[)\]]/g, "")
    .replace(/\s+(feat|ft)\.?\s.*$/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// Σημερινή ημερομηνία στην Αθήνα, YYYY-MM-DD
export function athensDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Athens" }).format(now);
}

const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

// Αγαπημένοι του μήνα, ποιους ακούς ήδη και ποια κομμάτια έχεις ακούσει
export function listeningProfile(plays) {
  const counted = plays.filter((p) => p.ms >= MIN_PLAY_MS && p.artist);
  const heardTracks = new Set();
  const heardIds = new Set();
  let lastTs = "";
  for (const p of counted) {
    heardTracks.add(`${norm(p.artist)}|${norm(p.name)}`);
    if (p.id) heardIds.add(p.id);
    if (p.ts > lastTs) lastTs = p.ts;
  }
  if (!lastTs) return { favorites: [], exclude: new Set(), heardTracks, heardIds };

  // Τα παράθυρα μετράνε από την τελευταία ακρόαση, ώστε ένα παλιό export να δίνει αποτέλεσμα
  const end = Date.parse(lastTs);
  const since = (days) => new Date(end - days * DAY_MS).toISOString();

  const byArtist = new Map();
  const monthStart = since(RADAR.favoriteWindowDays);
  for (const p of counted) {
    if (p.ts < monthStart) continue;
    const a = byArtist.get(p.artist) || { name: p.artist, days: new Set(), ms: 0 };
    a.days.add(p.date || p.ts.slice(0, 10));
    a.ms += p.ms;
    byArtist.set(p.artist, a);
  }
  const ranked = [...byArtist.values()]
    .map((a) => ({ name: a.name, days: a.days.size, ms: a.ms }))
    .sort((a, b) => b.days - a.days || b.ms - a.ms);
  let favorites = ranked.filter((a) => a.days >= RADAR.favoriteMinDays);
  if (favorites.length < 3) favorites = ranked.filter((a) => a.days >= 2).slice(0, 8); // ήσυχος μήνας
  favorites = favorites.slice(0, RADAR.maxFavorites);
  const totalDays = favorites.reduce((s, a) => s + a.days, 0) || 1;
  favorites = favorites.map((a) => ({ name: a.name, days: a.days, weight: a.days / totalDays }));

  // όσους ήδη ακούς: δεν τους "προτείνουμε"
  const msHalfYear = new Map();
  const halfYear = since(RADAR.ownWindowDays);
  for (const p of counted) if (p.ts >= halfYear) msHalfYear.set(p.artist, (msHalfYear.get(p.artist) || 0) + p.ms);
  const own = [...msHalfYear.entries()].sort((a, b) => b[1] - a[1]).slice(0, RADAR.ownArtists).map(([name]) => name);
  const exclude = new Set([...own, ...favorites.map((f) => f.name)].map(norm));

  return { favorites, exclude, heardTracks, heardIds };
}

// Το είδος ενός καλλιτέχνη: το πιο συχνό genre_id στις κυκλοφορίες του
export function artistGenre(albums) {
  const count = new Map();
  for (const al of albums) if (genreName(al?.genre_id)) count.set(al.genre_id, (count.get(al.genre_id) || 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

// Τα είδη που μετράνε: όσα έχουν 3+ αγαπημένους. Αν κανένα, 2+. Αν πάλι κανένα, null (χωρίς φίλτρο).
export function allowedGenres(genreOfFavorite) {
  const count = new Map();
  for (const g of genreOfFavorite.values()) if (g != null) count.set(g, (count.get(g) || 0) + 1);
  for (const min of [RADAR.genreMinArtists, 2]) {
    const ok = new Set([...count.entries()].filter(([, n]) => n >= min).map(([g]) => g));
    if (ok.size) return ok;
  }
  return null;
}

// Υποψήφιοι από τις λίστες "related" των αγαπημένων: χωρίς όσους ήδη ακούς, όσους πάτησες 👎 και όσους έχουν <10K fans
export function scoreCandidates(relatedByFavorite, { exclude, disliked = new Set() }) {
  const byId = new Map();
  for (const { favorite, related } of relatedByFavorite) {
    related.forEach((a, rank) => {
      const key = norm(a?.name);
      // αν το Deezer δεν δώσει fans, δεν τον κόβουμε
      if (!a?.id || exclude.has(key) || disliked.has(key) || (a.nb_fan != null && a.nb_fan < RADAR.minFans)) return;
      const c = byId.get(a.id) || { id: a.id, name: a.name, fans: a.nb_fan ?? null, score: 0, from: new Set() };
      c.score += favorite.weight * (1 - rank / (related.length + 5));
      c.from.add(favorite.name);
      byId.set(a.id, c);
    });
  }
  return [...byId.values()].sort((a, b) => b.score - a.score);
}

const RELEASE_TYPES = { single: "single", ep: "ep", album: "album", compile: "compilation" };

// Οι κυκλοφορίες ενός καλλιτέχνη μέσα στο παράθυρο (όχι μελλοντικές), πιο πρόσφατη πρώτη
export function recentReleases(albums, today, days) {
  return albums
    .filter((al) => al?.release_date && al.release_date <= today && daysBetween(al.release_date, today) <= days)
    .map((al) => ({
      albumId: al.id,
      title: al.title,
      type: RELEASE_TYPES[al.record_type] || "album",
      releaseDate: al.release_date,
      daysAgo: daysBetween(al.release_date, today),
      cover: al.cover_medium || al.cover || null,
      link: al.link || null,
    }))
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
}

// Το κομμάτι που θα παίξει: το πιο δημοφιλές που δεν έχεις ακούσει. null αν τα έχεις ακούσει όλα.
export function pickTrack(tracks, artist, heardTracks) {
  const fresh = tracks.filter((t) => t?.title && !heardTracks.has(`${norm(artist)}|${norm(t.title)}`));
  if (!fresh.length) return null;
  return [...fresh].sort((a, b) => (b.rank || 0) - (a.rank || 0))[0];
}

// Το ίδιο όνομα στο Deezer: ακριβώς, ή χωρίς πρόσθετα όπως "-GR" ("DarkMatters -GR" ↔ "DarkMatters")
export function sameArtist(ours, theirs) {
  const a = norm(ours);
  const b = norm(theirs);
  if (!a || !b) return false;
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 4 && long.startsWith(`${short} `) && long.length - short.length <= 4;
}

// Τα βήματα, από το πιο αυστηρό: αμφίδρομα ταιριάσματα, πόσοι αγαπημένοι τον προτείνουν, πόσο νέα η κυκλοφορία
export const LEVELS = [
  { mutual: 2, from: 1, maxDays: 60 },
  { mutual: 2, from: 1, maxDays: 180 },
  { mutual: 1, from: 1, maxDays: 180, orFrom: 2 },
  { mutual: 0, from: 1, maxDays: 180 },
];

// Ταίριασμα × δημοτικότητα × φρεσκάδα
export function pickScore({ linkWeight, fans, daysAgo }) {
  const popularity = Math.log10(Math.max(fans ?? 1e4, 10));
  const freshness = Math.max(0.3, 1 - daysAgo / 90);
  return linkWeight * popularity * freshness;
}

export async function buildRadar({
  plays,
  now = new Date(),
  deezer,
  findOnSpotify = async () => null,
  artistIds = new Map(),
  disliked = new Set(),
  similarPicks = true, // false: μόνο "New from your favorites" (χωρίς τις κλήσεις για τους παρόμοιους)
  log = () => {},
}) {
  const today = athensDate(now);
  const profile = listeningProfile(plays);
  if (!profile.favorites.length) return null;

  // Αν το Deezer δεν απαντά καθόλου, το λέμε αντί να δείξουμε άδεια λίστα
  let firstError = null;
  let calls = 0;
  const safe = async (fn, fallback) => {
    calls += 1;
    try {
      return await fn();
    } catch (error) {
      firstError ||= error;
      log(error.message);
      return fallback;
    }
  };

  // Deezer id κάθε αγαπημένου: μόνο αν το όνομα ταιριάζει ακριβώς (σώζεται, για να μη ξαναψάχνει)
  async function deezerId(name) {
    if (artistIds.has(name)) return artistIds.get(name);
    const found = await safe(() => deezer.searchArtist(name), null);
    if (found === null) return null; // σφάλμα: δεν το σώζουμε, θα ξαναδοκιμάσει
    const id = (found.find((a) => norm(a.name) === norm(name)) || found.find((a) => sameArtist(name, a.name)))?.id || 0;
    if (id) artistIds.set(name, id); // το "δεν βρέθηκε" δεν το σώζουμε: ξαναψάχνει στην επόμενη σάρωση
    return id;
  }

  // Ολοκληρώνει μια κυκλοφορία με το κομμάτι που παίζει (Spotify id ή 30" preview του Deezer)
  async function withTrack(release) {
    const tracks = await safe(() => deezer.albumTracks(release.albumId), []);
    const t = pickTrack(tracks, release.artist, profile.heardTracks);
    if (!t) return null;
    const isrc = t.isrc || (await safe(() => deezer.track(t.id), null))?.isrc || null;
    const spotifyId = await findOnSpotify({ isrc, title: t.title, artist: release.artist }).catch(() => null);
    if (spotifyId && profile.heardIds.has(spotifyId)) return null;
    return { ...release, track: { name: t.title, spotifyId, preview: t.preview || null, link: t.link || null } };
  }

  // ----- Αγαπημένοι: id, κυκλοφορίες (→ είδος) και related, όλα μαζί -----
  const favs = (
    await Promise.all(
      profile.favorites.map(async (f) => {
        const id = await deezerId(f.name);
        if (!id) return null;
        const [albums, related] = await Promise.all([safe(() => deezer.albums(id), []), safe(() => deezer.related(id), [])]);
        return { ...f, id, albums, related, genre: artistGenre(albums) };
      }),
    )
  ).filter(Boolean);
  const allowed = allowedGenres(new Map(favs.map((f) => [f.name, f.genre])));

  // ----- 1. New from your favorites -----
  const ownReleases = favs.flatMap((f) => recentReleases(f.albums, today, RADAR.ownDays).map((r) => ({ ...r, artist: f.name })));
  const ownUnique = [...new Map(ownReleases.map((r) => [r.albumId, r])).values()]
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
    .slice(0, RADAR.ownShown * 2);
  const fromYourArtists = (await Promise.all(ownUnique.map(withTrack))).filter(Boolean).slice(0, RADAR.ownShown);

  if (!similarPicks) {
    if (calls && firstError && !favs.length) throw firstError;
    return {
      generatedAt: now.toISOString(),
      today,
      favorites: profile.favorites.map((f) => f.name),
      genres: allowed ? [...allowed].map(genreName) : [],
      ownDays: RADAR.ownDays,
      calls,
      fromYourArtists,
      similar: [],
    };
  }

  // ----- 2. Picked for your taste -----
  const candidates = scoreCandidates(
    favs.map((f) => ({ favorite: f, related: f.related })),
    { exclude: profile.exclude, disliked },
  ).slice(0, RADAR.candidates);

  // Κυκλοφορίες και είδος κάθε υποψηφίου. Μένουν όσοι έχουν νέα κυκλοφορία σε είδος σου.
  let inGenre = 0;
  const withReleases = (
    await Promise.all(
      candidates.map(async (c) => {
        const albums = await safe(() => deezer.albums(c.id), []);
        const genre = artistGenre(albums);
        if (allowed && !allowed.has(genre)) return null;
        inGenre += 1;
        const release = recentReleases(albums, today, RADAR.similarMaxDays)[0];
        return release ? { ...c, genre, release } : null;
      }),
    )
  ).filter(Boolean);

  // Αμφίδρομη ομοιότητα: ποιοι αγαπημένοι σου είναι στη δική του λίστα (1 κλήση, μία φορά ανά υποψήφιο)
  const backCache = new Map();
  async function backLinks(c) {
    if (!backCache.has(c.id)) {
      const theirs = await safe(() => deezer.related(c.id, RADAR.theirRelated), []);
      backCache.set(c.id, profile.favorites.filter((f) => theirs.some((a) => sameArtist(f.name, a?.name))).map((f) => f.name));
    }
    return backCache.get(c.id);
  }

  const wanted = RADAR.picks + RADAR.spare;
  const accepted = [];
  const taken = new Set();
  let level = 0;
  for (; level < LEVELS.length && accepted.length < RADAR.picks; level += 1) {
    const rule = LEVELS[level];
    const atLevel = [];
    for (const c of withReleases) {
      if (taken.has(c.id) || c.release.daysAgo > rule.maxDays || c.from.size < rule.from) continue;
      if (accepted.length + atLevel.length >= wanted) break;
      const back = rule.mutual || rule.orFrom ? await backLinks(c) : [];
      const passes = back.length >= rule.mutual || (rule.orFrom && c.from.size >= rule.orFrom);
      if (!passes) continue;
      const links = [...new Set([...c.from, ...back])];
      const linkWeight = profile.favorites.filter((f) => links.includes(f.name)).reduce((s, f) => s + f.weight, 0);
      atLevel.push({ ...c, links, level, score: pickScore({ linkWeight, fans: c.fans, daysAgo: c.release.daysAgo }) });
    }
    // στο ίδιο βήμα, κατά σκορ· τα αυστηρότερα βήματα πάντα πρώτα
    atLevel.sort((a, b) => b.score - a.score);
    for (const c of atLevel) {
      accepted.push(c);
      taken.add(c.id);
    }
  }
  const relaxed = accepted.some((c) => c.level > 0);
  const similarDays = accepted.some((c) => c.release.daysAgo > RADAR.similarDays) ? RADAR.similarMaxDays : RADAR.similarDays;

  const weightOf = new Map(profile.favorites.map((f) => [f.name, f.weight]));
  const similar = (
    await Promise.all(
      accepted.map((c) =>
        withTrack({
          ...c.release,
          artist: c.name,
          genre: genreName(c.genre),
          fans: c.fans,
          matches: c.links.length,
          strict: c.level === 0,
          because: [...c.links].sort((a, b) => weightOf.get(b) - weightOf.get(a)).slice(0, 3),
        }),
      ),
    )
  )
    .filter(Boolean)
    .slice(0, wanted);

  // Πού "κόπηκαν" οι υποψήφιοι: για το log και για την κενή κατάσταση της σελίδας
  const mutual2 = [...backCache.values()].filter((b) => b.length >= 2).length;
  const funnel = {
    favorites: profile.favorites.length,
    onDeezer: favs.length,
    candidates: candidates.length,
    inGenre,
    withRelease: withReleases.length,
    mutualChecked: backCache.size,
    mutual2,
    picks: similar.length,
  };
  log(`funnel ${JSON.stringify(funnel)}`);

  if (calls && firstError && !favs.length) throw firstError;

  return {
    generatedAt: now.toISOString(),
    today,
    favorites: profile.favorites.map((f) => f.name),
    genres: allowed ? [...allowed].map(genreName) : [],
    ownDays: RADAR.ownDays,
    similarDays,
    relaxed,
    funnel,
    picks: RADAR.picks,
    calls,
    fromYourArtists,
    similar,
  };
}
