// Time Machine: αναμνήσεις από το ιστορικό σου.
// - Released on this day: κομμάτι σου που κυκλοφόρησε επίσημα σαν σήμερα (όχι Rap/Hip Hop)
// - Forgotten gem: τραγούδι που άκουγες πολύ και έχεις να παίξεις πάνω από χρόνο (άλλο κάθε μέρα)
// - Time travel: τα top 5 τραγούδια κάθε μήνα
// - Longest love: παλιά τραγούδια που ακόμα παίζεις
// Οι ημερομηνίες κυκλοφορίας έρχονται από το MusicBrainz (βλ. musicbrainz.js) και
// δίνονται εδώ έτοιμες, ώστε όλα να δοκιμάζονται χωρίς δίκτυο.

const MIN_PLAY_MS = 30000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const TIME_MACHINE = {
  libraryMinPlays: 3, // "κομμάτια σου" = 3+ ακροάσεις
  libraryMax: 2000,
  gemMinPlays: 15, // Forgotten gem: 15+ ακροάσεις...
  gemMinDays: 365, // ...και καμία τον τελευταίο χρόνο
  monthMinPlays: 20, // μήνες με λιγότερες ακροάσεις δεν μπαίνουν στο Time travel
  monthTop: 5,
  loveRecentDays: 30, // Longest love: παίζεται ακόμα (τις τελευταίες 30 μέρες)...
  loveMinPlays: 5, // ...με 5+ ακροάσεις συνολικά
  loveMinYears: 1, // ...και το άκουσες πρώτη φορά πριν από 1+ χρόνο
  loveShown: 5,
};

export const trackKey = (name, artist) => `${artist}|${name}`;
const counted = (plays) => plays.filter((p) => p.ms >= MIN_PLAY_MS && p.name && p.artist);

// Τα κομμάτια σου, το πιο ακουσμένο πρώτο, με το πιο πρόσφατο Spotify id τους
export function library(plays) {
  const map = new Map();
  for (const p of counted(plays)) {
    const key = trackKey(p.name, p.artist);
    const t = map.get(key) || { key, name: p.name, artist: p.artist, plays: 0, trackId: null, first: p.ts, last: p.ts };
    t.plays += 1;
    if (p.id) t.trackId = p.id;
    if (p.ts < t.first) t.first = p.ts;
    if (p.ts > t.last) t.last = p.ts;
    map.set(key, t);
  }
  return [...map.values()].sort((a, b) => b.plays - a.plays);
}

const yearsBetween = (date, today) => {
  let years = Number(today.slice(0, 4)) - Number(date.slice(0, 4));
  if (today.slice(5) < date.slice(5)) years -= 1;
  return years;
};

// Released on this day: από όσα κομμάτια ξέρουμε την ημερομηνία, αυτά που έκλεισαν χρόνια σήμερα.
// isRap(artist) → true για να παραλειφθεί. Το πιο ακουσμένο κερδίζει.
export async function releasedToday({ tracks, releaseOf, today, isRap = async () => false }) {
  const md = today.slice(5);
  const candidates = tracks
    .map((t) => ({ ...t, release: releaseOf(t.key) }))
    .filter((t) => t.release?.date && t.release.date.slice(5) === md && t.release.date < today);
  for (const t of candidates) {
    if (await isRap(t.artist)) continue;
    return {
      name: t.name,
      artist: t.artist,
      trackId: t.trackId,
      releaseDate: t.release.date,
      release: t.release.release || null,
      yearsAgo: yearsBetween(t.release.date, today),
    };
  }
  return null;
}

// Πόσες μέρες από σήμερα μέχρι την επόμενη επέτειο της ημερομηνίας (0 = σήμερα, 364 = χθες)
export function daysUntil(date, today) {
  const day = (d) => {
    const md = d.slice(5, 10) === "02-29" ? "03-01" : d.slice(5, 10);
    return Date.UTC(2001, Number(md.slice(0, 2)) - 1, Number(md.slice(3, 5))) / 86400000;
  };
  return (((day(date) - day(today)) % 365) + 365) % 365;
}

// Με ποια σειρά ψάχνουμε στο MusicBrainz, για να γεμίζει πρώτα η κάρτα του σήμερα:
// first: κομμάτια που κατά το Spotify κυκλοφόρησαν σαν σήμερα (οι πιθανότεροι υποψήφιοι)
// rest: τα υπόλοιπα, πρώτα όσα έχουν επέτειο τις επόμενες μέρες, και στο τέλος όσα
// δεν ξέρουμε ημερομηνία από το Spotify (το πιο ακουσμένο πρώτο).
// spotifyDate(track) → "YYYY-MM-DD" ή null. Η λίστα έρχεται ήδη με το πιο ακουσμένο πρώτο.
export function lookupOrder({ tracks, spotifyDate, today }) {
  const dated = [];
  const undated = [];
  for (const t of tracks) {
    const d = spotifyDate(t);
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) dated.push({ t, days: daysUntil(d, today) });
    else undated.push(t);
  }
  dated.sort((a, b) => a.days - b.days); // σταθερή ταξινόμηση: ίδια μέρα → το πιο ακουσμένο πρώτο
  return {
    first: dated.filter((x) => x.days === 0).map((x) => x.t),
    rest: [...dated.filter((x) => x.days > 0).map((x) => x.t), ...undated],
  };
}

// Forgotten gem: από τα τραγούδια με 15+ ακροάσεις που έχεις να παίξεις πάνω από χρόνο,
// ένα διαφορετικό κάθε μέρα (με τη σειρά, από το πιο ακουσμένο). tracks: από το library().
export function forgottenGem(tracks, today) {
  const cutoff = new Date(Date.parse(today) - TIME_MACHINE.gemMinDays * DAY_MS).toISOString();
  const gems = tracks.filter((t) => t.plays >= TIME_MACHINE.gemMinPlays && t.last < cutoff);
  if (!gems.length) return null;
  const t = gems[Math.floor(Date.parse(today) / DAY_MS) % gems.length];
  return { name: t.name, artist: t.artist, trackId: t.trackId, plays: t.plays, last: t.last.slice(0, 10), total: gems.length };
}

// Time travel: τα top 5 κάθε μήνα (μόνο μήνες με αρκετές ακροάσεις)
export function monthlyTop(plays) {
  const byMonth = new Map();
  for (const p of counted(plays)) {
    const month = (p.date || p.ts).slice(0, 7);
    const m = byMonth.get(month) || { month, plays: 0, songs: new Map() };
    m.plays += 1;
    const key = trackKey(p.name, p.artist);
    const s = m.songs.get(key) || { name: p.name, artist: p.artist, plays: 0, trackId: null };
    s.plays += 1;
    if (p.id) s.trackId = p.id;
    m.songs.set(key, s);
    byMonth.set(month, m);
  }
  return [...byMonth.values()]
    .filter((m) => m.plays >= TIME_MACHINE.monthMinPlays)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      month: m.month,
      plays: m.plays,
      top: [...m.songs.values()].sort((a, b) => b.plays - a.plays).slice(0, TIME_MACHINE.monthTop),
    }));
}

// Longest love: τραγούδια που παίζεις ακόμα, με την πιο παλιά πρώτη ακρόαση
export function longestLove(tracks) {
  const lastTs = tracks.reduce((m, t) => (t.last > m ? t.last : m), "");
  if (!lastTs) return [];
  const end = Date.parse(lastTs);
  const recent = new Date(end - TIME_MACHINE.loveRecentDays * DAY_MS).toISOString();
  const old = new Date(end - TIME_MACHINE.loveMinYears * 365 * DAY_MS).toISOString();
  return tracks
    .filter((t) => t.last >= recent && t.first <= old && t.plays >= TIME_MACHINE.loveMinPlays)
    .sort((a, b) => a.first.localeCompare(b.first))
    .slice(0, TIME_MACHINE.loveShown)
    .map((t) => ({ name: t.name, artist: t.artist, trackId: t.trackId, since: t.first.slice(0, 10), plays: t.plays }));
}
