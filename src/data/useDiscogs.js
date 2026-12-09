import { useCallback, useEffect, useState } from "react";
import { discogsMock } from "./discogsMock";
import { spotifyByYear, spotifyYears } from "./spotifyMock";

const SUMMARY_URL = "http://localhost:3000/api/discogs/summary";

// Ποιοι από τους top καλλιτέχνες του Spotify υπάρχουν στη συλλογή
function compareWithSpotify(ownedArtists) {
  const owned = new Set(ownedArtists.map((a) => a.toLowerCase()));
  const top = spotifyByYear[spotifyYears[0]].topArtists;
  const rows = top.map((a) => ({ artist: a.name, owned: owned.has(a.name.toLowerCase()) }));
  return { streamedVsOwned: rows.slice(0, 6), ownedOfTop10: rows.filter((r) => r.owned).length };
}

/**
 * Φέρνει τα δεδομένα Discogs από τον server.
 * Ό,τι δεν δίνει το API (π.χ. τιμές marketplace, BPM) μένει από το discogsMock.
 * live = false σημαίνει ότι όλη η σελίδα δείχνει sample data.
 */
export function useDiscogs() {
  const [state, setState] = useState({ data: discogsMock, live: false, loading: true, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  // refresh(): ζητάει από τον server να ξαναφέρει τα δεδομένα από το Discogs, αγνοώντας την cache
  const refresh = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(reloadKey ? `${SUMMARY_URL}?refresh=1` : SUMMARY_URL)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || `Server error ${res.status}`);
        return body;
      })
      .then((api) => {
        if (cancelled) return;
        const data = {
          ...discogsMock,
          ...api,
          value: api.value ? { ...api.value, trend: null } : discogsMock.value,
          ...compareWithSpotify(api.ownedArtists),
        };
        setState({ data, live: true, loading: false, error: null });
      })
      .catch((error) => {
        if (cancelled) return;
        console.warn("Discogs: using sample data:", error.message);
        setState({ data: discogsMock, live: false, loading: false, error: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return { ...state, refresh };
}
