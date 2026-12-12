import { useCallback, useEffect, useState } from "react";
import { discogsMock } from "./discogsMock";

const SUMMARY_URL = "http://localhost:3000/api/discogs/summary";
const VALUE_URL = "http://localhost:3000/api/discogs/value";
const VALUE_EVERY_MS = 20 * 1000;
const SHELF_URL = "http://localhost:3000/api/discogs/shelf";

// Η σύγκριση με το Spotify από τον server· αν λείπει (π.χ. δεν υπάρχει export), μένει η sample
function sampleCompare() {
  return {
    year: null,
    thisYear: discogsMock.streamedVsOwned.map((a) => ({ name: a.artist, owned: a.owned ? 1 : 0 })),
    allTime: null,
    sample: true,
  };
}

/**
 * Φέρνει τα δεδομένα Discogs από τον server.
 * Ό,τι δεν δίνει ακόμα ο server μένει από το discogsMock.
 * live = false σημαίνει ότι όλη η σελίδα δείχνει sample data.
 */
export function useDiscogs() {
  const [state, setState] = useState({ data: { ...discogsMock, streamedVsOwned: sampleCompare() }, live: false, loading: true, error: null });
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
          streamedVsOwned: api.streamedVsOwned?.thisYear || api.streamedVsOwned?.allTime ? api.streamedVsOwned : sampleCompare(),
        };
        setState({ data, live: true, loading: false, error: null });
      })
      .catch((error) => {
        if (cancelled) return;
        console.warn("Discogs: using sample data:", error.message);
        setState({ data: { ...discogsMock, streamedVsOwned: sampleCompare() }, live: false, loading: false, error: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Όσο ο server μαζεύει τιμές (την πρώτη φορά θέλει λίγα λεπτά), ανανεώνουμε μόνο το Value Added
  const fetchingPrices = state.live && state.data.valueAdded?.status?.running;
  useEffect(() => {
    if (!fetchingPrices) return undefined;
    const timer = setInterval(() => {
      fetch(VALUE_URL)
        .then((res) => (res.ok ? res.json() : null))
        .then((valueAdded) => valueAdded && setState((s) => ({ ...s, data: { ...s.data, valueAdded } })))
        .catch(() => {});
    }, VALUE_EVERY_MS);
    return () => clearInterval(timer);
  }, [fetchingPrices]);

  // Όσο ο server μετράει συλλέκτες για το "Popular" (ή περιμένει να τελειώσουν οι τιμές), ανανεώνουμε μόνο το Your Shelf In Time
  const shelfStatus = state.data.shelf?.popular?.status;
  const countingCollectors = state.live && (shelfStatus?.running || shelfStatus?.waiting);
  useEffect(() => {
    if (!countingCollectors) return undefined;
    const timer = setInterval(() => {
      fetch(SHELF_URL)
        .then((res) => (res.ok ? res.json() : null))
        .then((shelf) => shelf && setState((s) => ({ ...s, data: { ...s.data, shelf } })))
        .catch(() => {});
    }, VALUE_EVERY_MS);
    return () => clearInterval(timer);
  }, [countingCollectors]);

  return { ...state, refresh };
}
