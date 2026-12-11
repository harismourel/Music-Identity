import { useEffect, useRef, useState } from "react";
import Panel from "../components/ui/Panel";
import Emoji from "../components/extras/Emoji";
import { artStyle } from "../components/ui/art";
import SpotifyBottomPlayer from "../components/top-tracks/SpotifyBottomPlayer";
import { SPOTIFY_LOGIN_URL, timeAgo, useSpotifyRadar } from "../data/useSpotify";
import "./RadarDashboard.scss";

const TYPE_LABEL = { single: "New single", ep: "New EP", album: "New album", compilation: "Compilation" };

// "today", "3 days ago", "2 weeks ago", "4 months ago"
function ago(days) {
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

// 310K, 1.1M
function fans(n) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
  return String(n);
}

// Πού κόπηκαν οι υποψήφιοι, όταν δεν βγαίνει καμία πρόταση
function funnelText(f) {
  return [
    `${f.onDeezer} of ${f.favorites} favorites found on Deezer`,
    `${f.candidates} similar artists`,
    `${f.inGenre} in your genres`,
    `${f.withRelease} with a new release`,
    `${f.mutual2} matched 2+ of your favorites`,
  ].join(" → ");
}

function PlayButton({ active, onClick, label }) {
  return (
    <button type="button" className={`radar-play ${active ? "is-active" : ""}`} onClick={onClick} aria-label={label}>
      {active ? "■" : "▶"}
    </button>
  );
}

function ReleaseCard({ r, active, onPlay }) {
  return (
    <div className="radar-card">
      <div className="radar-card__cover" style={artStyle(r.cover, r.title)}>
        <span className="radar-card__badge">{TYPE_LABEL[r.type] || "New"}</span>
        <PlayButton active={active} onClick={onPlay} label={`Play ${r.track.name}`} />
      </div>
      <div className="radar-card__artist">{r.artist}</div>
      <div className="radar-card__sub" title={`${r.track.name} · ${r.title}`}>
        {r.track.name}
      </div>
      <div className="radar-card__when">{ago(r.daysAgo)}</div>
    </div>
  );
}

function PickRow({ r, active, onPlay, onDislike }) {
  return (
    <div className="radar-pick">
      <PlayButton active={active} onClick={onPlay} label={`Play ${r.track.name}`} />
      <i className="radar-pick__cover" style={artStyle(r.cover, r.artist)} />
      <div className="radar-pick__text">
        <div className="radar-pick__title">
          <b>{r.artist}</b> <span title={r.title}>· {r.track.name}</span>
        </div>
        <div className="radar-pick__meta">
          {TYPE_LABEL[r.type] || "New"} · <em>{ago(r.daysAgo)}</em>
          {r.genre && ` · ${r.genre}`}
          {r.because?.length > 0 && ` · ↔ ${r.because.join(", ")}`}
        </div>
      </div>
      <span className="radar-pick__match">matches {r.matches} of your artists</span>
      <span className="radar-pick__fans">{r.fans != null && `${fans(r.fans)} fans`}</span>
      <button type="button" className="radar-pick__dislike" onClick={onDislike} title="Not for me: don't suggest this artist again">
        👎
      </button>
    </div>
  );
}

function RadarDashboard() {
  const { data, loading, error, refresh, dislike } = useSpotifyRadar();
  // Ό,τι παίζει: με Spotify id ανοίγει ο player κάτω· αλλιώς 30" preview από το Deezer
  const [playing, setPlaying] = useState(null);
  const audio = useRef(null);

  useEffect(() => () => audio.current?.pause(), []);

  function play(r) {
    const key = r.albumId;
    audio.current?.pause();
    if (playing?.key === key) return setPlaying(null);
    if (r.track.spotifyId) return setPlaying({ key, spotify: { id: r.track.spotifyId, name: r.track.name, artist: r.artist } });
    if (r.track.preview) {
      audio.current = new Audio(r.track.preview);
      audio.current.onended = () => setPlaying(null);
      audio.current.play().catch(() => setPlaying(null));
      return setPlaying({ key });
    }
    if (r.track.link || r.link) window.open(r.track.link || r.link, "_blank", "noreferrer");
  }

  const isActive = (r) => playing?.key === r.albumId;
  const picks = data ? data.similar.slice(0, data.picks || 5) : [];
  const months = data ? Math.round(data.similarDays / 30) : 2;

  return (
    <div className="radar-dashboard">
      <div className={`data-status ${data ? "is-live" : ""}`}>
        {loading ? (
          <>📡 Scanning new releases…</>
        ) : data ? (
          <>
            ● From your favorites this month · scanned {timeAgo(data.generatedAt)}
            <button type="button" className="data-status__refresh" onClick={refresh}>↻ Refresh</button>
          </>
        ) : (
          <>
            Radar needs the server: start it with <code>npm run server</code>
            {error ? ` (${error})` : ""}
            <button type="button" className="data-status__refresh" onClick={refresh}>↻ Try again</button>
          </>
        )}
      </div>

      {data && !data.connected && (
        <div className="radar-note">
          ▶ plays a 30-second preview.{" "}
          <a href={SPOTIFY_LOGIN_URL} target="_blank" rel="noreferrer">Connect Spotify</a> to play full songs.
        </div>
      )}

      <Panel
        className="radar-panel"
        icon={<Emoji>🆕</Emoji>}
        title="New from your favorites"
        extra={<span className="radar-tag">last {Math.round((data?.ownDays || 28) / 7)} weeks</span>}
      >
        {data?.fromYourArtists.length ? (
          <div className="radar-cards">
            {data.fromYourArtists.map((r) => (
              <ReleaseCard key={r.albumId} r={r} active={isActive(r)} onPlay={() => play(r)} />
            ))}
          </div>
        ) : (
          <div className="radar-empty">{loading ? "Looking…" : "Nothing new from your favorites in the last 4 weeks that you haven't played."}</div>
        )}
      </Panel>

      <Panel
        className="radar-panel"
        icon={<Emoji>🧭</Emoji>}
        title="Picked for your taste"
        extra={<span className="radar-tag">ranked by match · popularity · freshness</span>}
      >
        {picks.length ? (
          <>
            <div className="radar-picks">
              {picks.map((r) => (
                <PickRow key={r.albumId} r={r} active={isActive(r)} onPlay={() => play(r)} onDislike={() => dislike(r.artist)} />
              ))}
            </div>
            {data.relaxed && (
              <div className="radar-note radar-note--inside">
                Not enough strong matches this month, so some picks match fewer of your favorites. Strongest first.
              </div>
            )}
            <div className="radar-rules">
              <span><b>✓</b> genre backed by 3+ of your artists</span>
              {!data.relaxed && <span><b>✓</b> their own “similar” list has 2+ of your favorites</span>}
              <span><b>✓</b> 10K+ fans on Deezer</span>
              <span><b>✓</b> released in the last {months} months</span>
              <span><b>✓</b> nothing you&apos;ve played</span>
              <span>▶ plays its most popular track</span>
            </div>
          </>
        ) : (
          <div className="radar-empty">
            {loading ? "Looking…" : "No new releases right now from artists that match your taste."}
            {!loading && data?.funnel && <div className="radar-funnel">{funnelText(data.funnel)}</div>}
          </div>
        )}
      </Panel>

      {playing?.spotify && <SpotifyBottomPlayer track={playing.spotify} onClose={() => setPlaying(null)} />}
    </div>
  );
}

export default RadarDashboard;
