import { useCallback, useEffect, useState } from "react";
import { athensYear, yearMenu } from "./years";

const API = "http://localhost:3000/api/spotify";
export const SPOTIFY_LOGIN_URL = "http://127.0.0.1:3000/auth/spotify";

const NOW_EVERY_MS = 5000; // Now Playing
const LIVE_EVERY_MS = 60 * 1000; // Recently Played / On Repeat

async function getJson(url) {
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || `Server error ${res.status}`), { status: res.status });
  return body;
}

// "3 min ago", "2 h ago", "Dec 4"
export function timeAgo(iso, now = Date.now()) {
  if (!iso) return "";
  const min = Math.round((now - new Date(iso).getTime()) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  if (h < 48) return "yesterday";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/**
 * Live δεδομένα Spotify από τον server.
 * status:
 *  - "loading"
 *  - "offline": ο server δεν τρέχει → το dashboard δείχνει sample data
 *  - "not-configured": λείπουν SPOTIFY_CLIENT_ID / SECRET στο .env
 *  - "not-connected": χρειάζεται login από το SPOTIFY_LOGIN_URL
 *  - "live"
 * enabled = false (π.χ. όταν βλέπεις το 2025): δεν κάνει καμία κλήση.
 */
export function useSpotify(enabled) {
  const [status, setStatus] = useState("loading");
  const [live, setLive] = useState(null);
  const [now, setNow] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  // Recently Played + On Repeat
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;

    const load = (force) =>
      getJson(`${API}/live${force ? "?refresh=1" : ""}`)
        .then((data) => {
          if (cancelled) return;
          if (data.connected) {
            setLive(data);
            setStatus("live");
          } else {
            setStatus(data.configured === false ? "not-configured" : "not-connected");
          }
        })
        .catch((error) => {
          if (cancelled) return;
          setStatus(error.status === 401 ? "not-connected" : "offline");
          if (error.status !== 401) console.warn("Spotify: using sample data:", error.message);
        });

    load(reloadKey > 0);
    const timer = setInterval(() => load(false), LIVE_EVERY_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled, reloadKey]);

  // Now Playing: μόνο όταν είμαστε συνδεδεμένοι
  useEffect(() => {
    if (!enabled || status !== "live") return undefined;
    let cancelled = false;
    const load = () =>
      getJson(`${API}/now`)
        .then((data) => !cancelled && setNow(data))
        .catch((error) => console.warn("Spotify now playing:", error.message));
    load();
    const timer = setInterval(load, NOW_EVERY_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled, status, reloadKey]);

  return { status, live, now, refresh };
}

const YEAR_EVERY_MS = 2 * 60 * 1000;

/**
 * Τα νούμερα μιας χρονιάς από τον server (export + καταγραφή).
 * Επιστρέφει null όσο δεν υπάρχουν (server κλειστός, δεν υπάρχει export): τότε μένουν τα sample.
 * reloadKey: όταν αλλάζει, ξαναζητάει αμέσως (κουμπί Sync now).
 */
// Οι χρονιές της λίστας: { years, soon } (βλ. yearMenu). Από τον server: όσες έχουν ακροάσεις + η τρέχουσα.
// Χωρίς server: η τρέχουσα και η προηγούμενη (sample).
const YEARS_EVERY_MS = 60 * 60 * 1000; // για να αλλάξει μόνη της την 1η Δεκεμβρίου / 1η Ιανουαρίου αν η σελίδα μείνει ανοιχτή
export function useSpotifyYears() {
  const [all, setAll] = useState(() => {
    const current = athensYear();
    return [current, current - 1];
  });
  const [, setTick] = useState(0); // ξανα-render κάθε ώρα: το "soon" εξαρτάται από την ημερομηνία
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      setTick((t) => t + 1);
      getJson(`${API}/years`)
        .then((data) => !cancelled && data.years?.length && setAll(data.years))
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, YEARS_EVERY_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  return yearMenu(all);
}

export function useSpotifyYear(year, enabled, reloadKey = 0, poll = false) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    const load = () =>
      getJson(`${API}/year/${year}`)
        .then((data) => !cancelled && setStats(data))
        .catch((error) => {
          if (cancelled) return;
          setStats(null);
          if (error.status !== 404) console.warn(`Spotify ${year} stats:`, error.message);
        });
    load();
    // μόνο η live χρονιά αλλάζει· οι παλιές φορτώνονται μία φορά
    const timer = poll ? setInterval(load, YEAR_EVERY_MS) : null;
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [year, enabled, reloadKey, poll]);

  return enabled ? stats : null;
}

// Βάζει τα πραγματικά νούμερα πάνω στα sample. Ό,τι δεν δίνει ο server
// (π.χ. genres χωρίς login, Wrapped χωρίς WrappedXXXX.json) μένει από το spotifyMock.
export function mergeYear(sample, stats) {
  if (!stats) return sample;
  const kpis = {
    ...sample.kpis,
    ...Object.fromEntries(Object.entries(stats.kpis).filter(([, v]) => v != null)),
  };
  return {
    ...sample,
    ...stats,
    kpis,
    genres: stats.genres || sample.genres,
    totalGenres: stats.totalGenres || sample.totalGenres,
    skipped: stats.skipped?.length ? stats.skipped : sample.skipped,
    wrapped: stats.wrapped || sample.wrapped,
    genresLive: Boolean(stats.genres),
    source: { ...sample.source, exportUntil: stats.computed.exportUntil || sample.source?.exportUntil },
    liveStats: true,
  };
}

// Όνομα + φωτογραφία από το προφίλ Spotify (για το avatar). null όσο δεν υπάρχει σύνδεση.
export function useSpotifyProfile() {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getJson(`${API}/me`)
        .then((data) => !cancelled && setProfile(data.connected ? data : null))
        .catch(() => !cancelled && setProfile(null));
    load();
    const timer = setInterval(load, 5 * 60 * 1000); // π.χ. αν συνδεθείς αργότερα
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  return profile;
}

// "What Spotify Thinks You Are" από το Inferences.json (null αν δεν υπάρχει → sample)
export function useSpotifyInferences(reloadKey = 0) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let cancelled = false;
    getJson(`${API}/inferences`)
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setData(null));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);
  return data;
}

// Έξτρα κάρτες από το export: { year, recent: {gear}, allTime: {...} }
// null όσο ο server δεν απαντάει (τότε οι κάρτες απλά δεν εμφανίζονται).
export function useSpotifyExtras(reloadKey = 0) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let cancelled = false;
    getJson(`${API}/extras`)
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setData(null));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);
  return data;
}

// My Evolution: όλα τα χρόνια από τον server (export + live). null όσο φορτώνει ή χωρίς server.
export function useSpotifyEvolution(reloadKey = 0) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    getJson(`${API}/evolution`)
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error) => !cancelled && setState({ data: null, loading: false, error: error.message }));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);
  return state;
}

// On This Day: { kind, yearsAgo, name, artist, trackId, plays, image } ή null (τότε η κάρτα δεν εμφανίζεται)
export function useSpotifyOnThisDay(reloadKey = 0) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let cancelled = false;
    getJson(`${API}/on-this-day`)
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setData(null));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);
  return data;
}

// Music Radar: { fromYourArtists, similar, picks, ownDays, similarDays, connected, generatedAt } ή error.
// Η σάρωση γίνεται στο παρασκήνιο από τον server (μία φορά τη μέρα), οπότε συνήθως είναι έτοιμη.
// refresh() ξαναψάχνει από την αρχή, dislike(artist) κρύβει έναν καλλιτέχνη για πάντα.
export function useSpotifyRadar() {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [request, setRequest] = useState({ n: 0, force: false });
  useEffect(() => {
    let cancelled = false;
    getJson(`${API}/radar${request.force ? "?refresh=1" : ""}`)
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error) => !cancelled && setState((s) => ({ data: s.data, loading: false, error: error.message })));
    return () => {
      cancelled = true;
    };
  }, [request]);
  const refresh = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setRequest((r) => ({ n: r.n + 1, force: true }));
  }, []);
  const dislike = useCallback((artist) => {
    // αμέσως στην οθόνη· ο server το θυμάται και φέρνει την επόμενη πρόταση
    setState((s) => s.data && { ...s, data: { ...s.data, similar: s.data.similar.filter((r) => r.artist !== artist) } });
    fetch(`${API}/radar/dislike`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ artist }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data?.similar && setState((s) => ({ ...s, data: { ...s.data, similar: data.similar } })))
      .catch(() => {});
  }, []);
  return { ...state, refresh, dislike };
}

// Time Machine: { today, released, born, months, love, lookup } ή null αν δεν υπάρχει server.
// Όσο ο server ψάχνει ημερομηνίες στο MusicBrainz (ή περιμένει να ξαναδοκιμάσει), ξαναρωτάει κάθε 30".
export function useSpotifyTimeMachine() {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    let timer = null;
    const load = () =>
      getJson(`${API}/time-machine`)
        .then((data) => {
          if (cancelled) return;
          setState({ data, loading: false, error: null });
          if (data.lookup?.running || data.lookup?.paused) timer = setTimeout(load, 30000);
        })
        .catch((error) => !cancelled && setState({ data: null, loading: false, error: error.message }));
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);
  return state;
}

// Your daily playlist (Radar). Όσο έρχονται ακόμα τα genres από το Spotify, ξαναρωτάει σε λίγα δευτερόλεπτα.
export function useSpotifyDaily() {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    let timer = null;
    const load = () =>
      getJson(`${API}/daily`)
        .then((data) => {
          if (cancelled) return;
          setState({ data, loading: false, error: null });
          if (data.genres?.pending) timer = setTimeout(load, 5000);
        })
        .catch((error) => !cancelled && setState({ data: null, loading: false, error: error.message }));
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);
  return state;
}
