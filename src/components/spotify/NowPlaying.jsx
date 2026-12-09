import { useEffect, useState } from "react";
import { artStyle } from "../ui/art";
import { timeAgo } from "../../data/useSpotify";
import "./NowPlaying.scss";

export function Equalizer({ paused }) {
  return (
    <span className={`eq${paused ? " is-paused" : ""}`} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}

const LABELS = { playing: "NOW PLAYING", paused: "PAUSED", idle: "LAST PLAYED" };
const DEVICE_ICONS = { Smartphone: "📱", Computer: "💻", Speaker: "🔊", TV: "📺", CastVideo: "📺", Automobile: "🚗" };

const clock = (ms) => {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

// Live track (από τον server, με ms) ή sample (με έτοιμα strings)
function useProgress(track, status) {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (status !== "playing" || !track.durationMs) return undefined;
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [status, track.durationMs]);

  if (!track.durationMs) return { elapsed: track.elapsed, duration: track.duration, progress: track.progress };
  const ms = Math.min(track.durationMs, track.progressMs + (status === "playing" ? Math.max(0, tick - track.fetchedAt) : 0));
  return { elapsed: clock(ms), duration: clock(track.durationMs), progress: (ms / track.durationMs) * 100 };
}

// Τι παίζει αυτή τη στιγμή (Spotify API: currently-playing).
// status: playing | paused | idle (δεν παίζει τίποτα → τελευταίο από recently-played)
export function NowPlaying({ track, status = "playing" }) {
  const { elapsed, duration, progress } = useProgress(track, status);
  const device = track.device ? `${DEVICE_ICONS[track.deviceType] || "🎧"} ${status === "paused" ? "Paused on" : "Playing on"} ${track.device}` : "";
  const ago = track.ago || timeAgo(track.playedAt);

  if (!track.name) {
    return (
      <section className="panel now-playing is-idle">
        <div className="now-playing__body">
          <div className="now-playing__label">◷ NOTHING YET</div>
          <div className="now-playing__hint">Press play anywhere on Spotify and it shows up here.</div>
        </div>
      </section>
    );
  }

  return (
    <section className={`panel now-playing is-${status}`}>
      <div className="now-playing__cover" style={artStyle(track.image, track.album)}>
        {status === "paused" && <span className="now-playing__overlay">❚❚</span>}
      </div>
      <div className="now-playing__body">
        <div className="now-playing__label">
          {status === "idle" ? <span className="now-playing__clock">◷</span> : <Equalizer paused={status === "paused"} />}
          {LABELS[status]}
        </div>
        <div className="now-playing__title">{track.name}</div>
        <div className="now-playing__artist">
          {track.artist}
          {track.album && <> · <span>{track.album}</span></>}
        </div>

        {status === "idle" ? (
          <div className="now-playing__idle">
            <div>🕑 {ago}{track.device ? ` · on ${track.device}` : ""}</div>
            <div className="now-playing__hint">Nothing playing right now — press play anywhere and this card goes live.</div>
          </div>
        ) : (
          <>
            <div className="now-playing__bar"><span style={{ width: `${progress}%` }} /></div>
            <div className="now-playing__times">
              <span>{elapsed}</span>
              <span className="now-playing__device">{device}</span>
              <span>{duration}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
