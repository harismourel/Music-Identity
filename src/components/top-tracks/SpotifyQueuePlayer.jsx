import { useEffect, useRef, useState } from "react";
import "./SpotifyBottomPlayer.scss";

// Παίζει μια λίστα κομματιών στη σειρά, με το Spotify iFrame API: μόλις τελειώσει ένα, φορτώνει το επόμενο.
// Αν το API δεν φορτώσει, μένει ο απλός player με ⏮ ⏭ (χωρίς αυτόματη συνέχεια).

const API_URL = "https://open.spotify.com/embed/iframe-api/v1";
let apiPromise = null;

function loadIframeApi() {
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const previous = window.onSpotifyIframeApiReady;
      window.onSpotifyIframeApiReady = (api) => {
        previous?.(api);
        resolve(api);
      };
      const script = document.createElement("script");
      script.src = API_URL;
      script.async = true;
      script.onerror = () => reject(new Error("Spotify player did not load"));
      document.body.appendChild(script);
      setTimeout(() => reject(new Error("Spotify player did not load")), 10000);
    }).catch((error) => {
      apiPromise = null; // την επόμενη φορά ξαναδοκιμάζει
      throw error;
    });
  }
  return apiPromise;
}

function SpotifyQueuePlayer({ tracks, index, onIndex, onClose, label }) {
  const host = useRef(null);
  const controller = useRef(null);
  const [fallback, setFallback] = useState(false);
  const track = tracks[index];

  // το τρέχον index και το onIndex για τον listener, χωρίς να ξαναφτιάχνεται ο player
  const latest = useRef({ index, onIndex, length: tracks.length });
  useEffect(() => {
    latest.current = { index, onIndex, length: tracks.length };
  });
  const started = useRef(false); // έπαιξε το τρέχον κομμάτι; (για να μη θεωρηθεί "τέλος" η αρχή του)

  // Ο player φτιάχνεται μία φορά· μετά αλλάζει μόνο το κομμάτι
  useEffect(() => {
    let cancelled = false;
    const box = host.current;
    loadIframeApi()
      .then((api) => {
        if (cancelled || !box) return;
        const el = document.createElement("div"); // το API το αντικαθιστά με το iframe
        box.appendChild(el);
        api.createController(el, { uri: `spotify:track:${tracks[latest.current.index]?.id}`, width: "100%", height: 80 }, (c) => {
          if (cancelled) return c.destroy?.();
          controller.current = c;
          c.addListener("playback_update", (e) => {
            const { isPaused, position, duration } = e.data || {};
            if (!duration) return;
            if (!isPaused && position > 0) started.current = true;
            // τέλος κομματιού: σταμάτησε στο τέλος ή γύρισε στην αρχή αφού είχε παίξει
            if (started.current && isPaused && (position === 0 || position >= duration - 1500)) {
              started.current = false;
              const { index: i, onIndex: go, length } = latest.current;
              if (i + 1 < length) go(i + 1);
            }
          });
          c.play();
        });
      })
      .catch(() => !cancelled && setFallback(true));
    return () => {
      cancelled = true;
      controller.current?.destroy?.();
      controller.current = null;
      if (box) box.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ο player φτιάχνεται μία φορά
  }, []);

  // άλλο κομμάτι: φόρτωμα στον ίδιο player
  useEffect(() => {
    if (!controller.current || !track?.id) return;
    started.current = false;
    controller.current.loadUri(`spotify:track:${track.id}`);
    controller.current.play();
  }, [track?.id]);

  if (!track?.id) return null;

  return (
    <div className="spotify-bottom-player spotify-queue-player" onClick={(e) => e.stopPropagation()}>
      <div className="spotify-queue-player__bar">
        <span className="spotify-queue-player__label">
          {label} · {index + 1}/{tracks.length}
        </span>
        <button type="button" onClick={() => onIndex(index - 1)} disabled={index === 0} aria-label="Previous song">
          ⏮
        </button>
        <button type="button" onClick={() => onIndex(index + 1)} disabled={index + 1 >= tracks.length} aria-label="Next song">
          ⏭
        </button>
      </div>
      <button
        className="spotify-bottom-player__close"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
        type="button"
      >
        ✕
      </button>
      {fallback ? (
        <iframe
          key={track.id}
          title={`${track.name} · ${track.artist}`}
          src={`https://open.spotify.com/embed/track/${track.id}?theme=0`}
          width="100%"
          height="80"
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen"
          loading="lazy"
        />
      ) : (
        <div ref={host} className="spotify-queue-player__host" />
      )}
    </div>
  );
}

export default SpotifyQueuePlayer;
