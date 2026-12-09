import { artStyle } from "../ui/art";
import "./NowPlaying.scss";

export function Equalizer({ paused }) {
  return (
    <span className={`eq${paused ? " is-paused" : ""}`} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}

const LABELS = { playing: "NOW PLAYING", paused: "PAUSED", idle: "LAST PLAYED" };

// Τι παίζει αυτή τη στιγμή (Spotify API: currently-playing).
// status: playing | paused | idle (δεν παίζει τίποτα → τελευταίο από recently-played)
export function NowPlaying({ track, status = "playing" }) {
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
        <div className="now-playing__artist">{track.artist} · <span>{track.album}</span></div>

        {status === "idle" ? (
          <div className="now-playing__idle">
            <div>🕑 {track.ago} · on {track.device}</div>
            <div className="now-playing__hint">Nothing playing right now — press play anywhere and this card goes live.</div>
          </div>
        ) : (
          <>
            <div className="now-playing__bar"><span style={{ width: `${track.progress}%` }} /></div>
            <div className="now-playing__times">
              <span>{track.elapsed}</span>
              <span className="now-playing__device">📱 {status === "paused" ? "Paused on" : "Playing on"} {track.device}</span>
              <span>{track.duration}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
