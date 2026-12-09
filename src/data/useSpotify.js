import { useCallback, useEffect, useState } from "react";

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
