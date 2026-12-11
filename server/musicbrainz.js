// MusicBrainz: δωρεάν, χωρίς κλειδί. Το χρησιμοποιούμε για να βρούμε πότε κυκλοφόρησε
// ΕΠΙΣΗΜΑ ένα κομμάτι για πρώτη φορά (Released on this day).
// Το Spotify δίνει συχνά την ημερομηνία μιας επανέκδοσης ή συλλογής, οπότε δεν αρκεί.
//
// Κανόνες του MusicBrainz: το πολύ 1 κλήση το δευτερόλεπτο και ένα User-Agent με όνομα εφαρμογής.
// Αν θες, βάλε στο .env MUSICBRAINZ_USER_AGENT με δικό σου στοιχείο επικοινωνίας.

import { norm, sameArtist } from "./radar.js";

const MIN_GAP_MS = 1200; // λίγο πάνω από το όριο του 1/δευτ.· σε 503 περιμένουμε όσο ζητάει (Retry-After)
const TIMEOUT_MS = 15000;

// Εκδοχές του ίδιου κομματιού που δεν αλλάζουν την ημερομηνία κυκλοφορίας του
const VERSION = /\s*(?:-\s*|\(|\[)\s*(?:\d{4}\s+)?(?:remaster(?:ed)?(?:\s+\d{4})?(?:\s+version)?|radio edit|edit|original mix|extended mix|extended version|extended|single version|album version|mono|stereo|mixed)\s*[)\]]?\s*$/i;

export function baseTitle(title = "") {
  let t = String(title).trim();
  for (let i = 0; i < 3 && VERSION.test(t); i += 1) t = t.replace(VERSION, "").trim();
  return t;
}

// Lucene: μέσα σε "..." φτάνει να ξεφύγουν τα " και \
const phrase = (s) => `"${String(s).replace(/[\\"]/g, "\\$&")}"`;

const FULL_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Η πρώτη ΕΠΙΣΗΜΗ κυκλοφορία, με ακριβή μέρα. null αν δεν ξέρουμε με σιγουριά τη μέρα
// (π.χ. η πρώτη επίσημη κυκλοφορία έχει μόνο χρονιά).
export function firstOfficialDate(recordings, title, artist) {
  const wanted = norm(baseTitle(title));
  const dates = [];
  for (const rec of recordings || []) {
    if ((rec.score ?? 100) < 80) continue;
    if (norm(baseTitle(rec.title)) !== wanted) continue;
    const credit = (rec["artist-credit"] || []).map((c) => c.name || c.artist?.name);
    if (!credit.some((name) => sameArtist(artist, name) || norm(name) === norm(artist))) continue;
    for (const rel of rec.releases || []) {
      if (rel.status !== "Official" || !rel.date) continue;
      dates.push({ date: rel.date, title: rel.title });
    }
  }
  if (!dates.length) return null;
  dates.sort((a, b) => a.date.localeCompare(b.date));
  const full = dates.find((d) => FULL_DATE.test(d.date));
  if (!full) return null;
  // μια παλιότερη επίσημη κυκλοφορία χωρίς ακριβή μέρα σημαίνει ότι η "full" είναι μεταγενέστερη
  if (dates.some((d) => d.date < full.date && !full.date.startsWith(d.date))) return null;
  return { date: full.date, release: full.title };
}

export function createMusicBrainz({
  apiUrl = "https://musicbrainz.org/ws/2",
  userAgent = "my-music-dashboard/1.0 (personal listening dashboard)",
} = {}) {
  let queue = Promise.resolve();
  let last = 0;

  function slot() {
    const turn = queue.then(async () => {
      const wait = last + MIN_GAP_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
    });
    queue = turn.catch(() => {});
    return turn;
  }

  async function get(urlPath, retried = 0) {
    await slot();
    const res = await fetch(`${apiUrl}${urlPath}`, {
      headers: { "User-Agent": userAgent, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // 503/429 = πολλές κλήσεις ή φορτωμένος server: περιμένουμε λίγο περισσότερο κάθε φορά (3 προσπάθειες)
    if ((res.status === 503 || res.status === 429) && retried < 3) {
      // αν ο server λέει πόσο να περιμένουμε (Retry-After), το σεβόμαστε
      const after = Number(res.headers.get("retry-after"));
      const wait = after > 0 ? Math.min(after, 60) * 1000 : 5000 * (retried + 1);
      last = Date.now() + wait; // και οι επόμενες κλήσεις περιμένουν
      await new Promise((r) => setTimeout(r, wait));
      return get(urlPath, retried + 1);
    }
    // 400 = η αναζήτηση δεν πέρασε (περίεργοι χαρακτήρες στο όνομα): το μετράμε ως "δεν βρέθηκε"
    if (res.status === 400) return {};
    if (!res.ok) throw Object.assign(new Error(`MusicBrainz answered ${res.status}`), { status: 502 });
    return res.json();
  }

  return {
    async releaseDate(title, artist) {
      const query = `recording:${phrase(baseTitle(title))} AND artist:${phrase(artist)}`;
      const body = await get(`/recording?query=${encodeURIComponent(query)}&limit=25&fmt=json`);
      return firstOfficialDate(body?.recordings, title, artist);
    },
  };
}
