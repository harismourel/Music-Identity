// Deezer API: δωρεάν, χωρίς κλειδί. Το χρησιμοποιούμε για "παρόμοιους καλλιτέχνες"
// και νέες κυκλοφορίες, γιατί το Spotify έκλεισε αυτά τα endpoints για τα νέα apps (Nov 2024).
// Όριο του Deezer: ~50 κλήσεις ανά 5 δευτερόλεπτα, οπότε κάνουμε το πολύ 9 το δευτερόλεπτο.

const REQUESTS_PER_SECOND = 9;
const TIMEOUT_MS = 10000;

export function createDeezer({ apiUrl = "https://api.deezer.com" } = {}) {
  let queue = Promise.resolve();
  let last = 0;

  // Μία κλήση κάθε 1/9 δευτερολέπτου, με τη σειρά
  function slot() {
    const turn = queue.then(async () => {
      const wait = last + 1000 / REQUESTS_PER_SECOND - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
    });
    queue = turn.catch(() => {});
    return turn;
  }

  async function get(urlPath, retried = false) {
    await slot();
    const res = await fetch(`${apiUrl}${urlPath}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = await res.json().catch(() => null);
    // Το Deezer απαντά 200 και σε σφάλματα: { error: { type, message, code } }
    const error = !res.ok ? { message: `HTTP ${res.status}` } : body?.error;
    if (error) {
      // code 4 = πάρα πολλές κλήσεις: περιμένουμε λίγο και ξαναδοκιμάζουμε μία φορά
      if (error.code === 4 && !retried) {
        await new Promise((r) => setTimeout(r, 5000));
        return get(urlPath, true);
      }
      throw Object.assign(new Error(`Deezer error on ${urlPath}: ${error.message || error.type}`), { status: 502 });
    }
    return body;
  }

  const q = (s) => encodeURIComponent(s);

  return {
    searchArtist: (name) => get(`/search/artist?q=${q(name)}&limit=5`).then((b) => b?.data || []),
    related: (id, limit = 20) => get(`/artist/${id}/related?limit=${limit}`).then((b) => b?.data || []),
    albums: (id) => get(`/artist/${id}/albums?limit=30`).then((b) => b?.data || []),
    albumTracks: (id) => get(`/album/${id}/tracks?limit=50`).then((b) => b?.data || []),
    track: (id) => get(`/track/${id}`),
  };
}
