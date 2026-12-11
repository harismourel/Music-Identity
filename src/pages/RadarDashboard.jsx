import { useEffect, useRef, useState } from "react";
import Panel from "../components/ui/Panel";
import Emoji from "../components/extras/Emoji";
import { artStyle } from "../components/ui/art";
import SpotifyBottomPlayer from "../components/top-tracks/SpotifyBottomPlayer";
import SpotifyQueuePlayer from "../components/top-tracks/SpotifyQueuePlayer";
import { SPOTIFY_LOGIN_URL, timeAgo, useSpotifyDaily, useSpotifyRadar } from "../data/useSpotify";
import "./RadarDashboard.scss";

const TYPE_LABEL = { single: "New single", ep: "New EP", album: "New album", compilation: "Compilation" };

// Τα κριτήρια της daily playlist, με τη σειρά που εξηγούνται κάτω από τη λίστα
const CRITERIA = [
  { id: "opener", icon: "🌅", title: "Day opener", count: "always first", text: "A song you started your day with, 3+ times." },
  { id: "gem", icon: "💎", title: "Forgotten gem", count: "1 song", text: "You played it 10+ times, but not in the last 6 months." },
  { id: "season", icon: "📅", title: "This time, years ago", count: "1 song", text: "You played it 3+ times around this date in a past year." },
  { id: "timeless", icon: "♾️", title: "Timeless", count: "1 song", text: "You played it in 3+ different years." },
  { id: "rising", icon: "📈", title: "New love", count: "1 song", text: "First heard in the last 6 weeks and played 5+ times." },
  { id: "month", icon: "🏆", title: "#1 of the month", count: "1 song", text: "Your most played song of a past month." },
  { id: "signature", icon: "🎯", title: "Signature song", count: "1 song", text: "The #1 song of one of your 50 top artists." },
  { id: "genre", icon: "🎸", title: "Genre of the day", count: "1 song", text: "A genre per day, a favourite of yours from it." },
  { id: "opposite", icon: "🔀", title: "Opposite of the week", count: "1 song", text: "A favourite from a genre you haven't played lately." },
  { id: "closer", icon: "🌙", title: "Night closer", count: "always last", text: "The last song before you stopped listening, 4+ times." },
];
const CRITERION = Object.fromEntries(CRITERIA.map((c) => [c.id, c]));

// "today", "3 days ago", "2 weeks ago", "4 months ago"
function ago(days) {
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

// "Friday 11 Dec"
function dayLabel(date) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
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

// Η λεζάντα κάθε κριτηρίου· στο είδος/αντίθετο λέει και ποιο είδος είναι σήμερα
function criterionText(c, daily) {
  if (c.id === "genre" && daily.genre) return `Today: ${daily.genre}. A favourite of yours from it.`;
  if (c.id === "opposite" && daily.weekGenre) return `This week you played mostly ${daily.weekGenre}: a favourite from a genre you haven't played lately.`;
  return c.text;
}

function DailyPlaylist({ daily, loading, error, activeIndex, onPlay }) {
  if (!daily) {
    return (
      <div className="radar-empty">
        {loading ? "Picking today's songs…" : error ? `No daily playlist right now (${error}).` : "No listening history yet."}
      </div>
    );
  }
  return (
    <>
      <div className="daily-top">
        <span className="daily-top__date">
          <b>{dayLabel(daily.date)}</b> · {daily.tracks.length} songs you already know · new every day at midnight
        </span>
        <button type="button" className="daily-top__play" onClick={() => onPlay(daily.tracks.findIndex((t) => !t.pending))}>
          ▶ Play all {daily.tracks.filter((t) => !t.pending).length}
        </button>
      </div>

      <div className="daily-list">
        {daily.tracks.map((t, i) => {
          const c = CRITERION[t.criterion] || CRITERION.gem;
          if (t.pending) {
            return (
              <div key={`pending-${t.criterion}`} className="daily-row daily-row--pending">
                <span className="daily-row__n">{i + 1}</span>
                <span className="daily-row__wait" />
                <i className="daily-row__cover" />
                <div className="daily-row__text">
                  <b>{c.title}</b>
                  <span>Getting your genres from Spotify…</span>
                </div>
                <span className={`daily-row__icon daily-row__icon--${c.id}`} title={c.title}>
                  <Emoji>{c.icon}</Emoji>
                </span>
              </div>
            );
          }
          return (
            <div key={`${t.artist}|${t.name}`} className="daily-row">
              <span className="daily-row__n">{i + 1}</span>
              <PlayButton active={activeIndex === i} onClick={() => onPlay(i)} label={`Play ${t.name}`} />
              <i className="daily-row__cover" style={artStyle(t.image, t.name)} />
              <div className="daily-row__text">
                <b title={t.name}>{t.name}</b>
                <span>{t.artist}</span>
              </div>
              <span className={`daily-row__icon daily-row__icon--${c.id}`} title={c.title}>
                <Emoji>{c.icon}</Emoji>
              </span>
            </div>
          );
        })}
      </div>

      {daily.genres && !daily.genres.connected && !daily.genre && (
        <div className="radar-note radar-note--inside">
          🎸 and 🔀 need your genres from Spotify: <a href={SPOTIFY_LOGIN_URL} target="_blank" rel="noreferrer">connect Spotify</a>. Until then they
          are forgotten gems.
        </div>
      )}

      <div className="daily-criteria">
        <div className="daily-criteria__head">
          How today&apos;s {daily.tracks.length} are picked · max 1 per artist · no repeats for 7 days · nothing you&apos;re overplaying
        </div>
        {CRITERIA.map((c) => (
          <div key={c.id} className={`daily-criterion daily-criterion--${c.id}`}>
            <Emoji>{c.icon}</Emoji>
            <div>
              <b>
                {c.title}
                <em>{c.count}</em>
              </b>
              <small>{criterionText(c, daily)}</small>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function RadarDashboard() {
  const { data, loading, error, refresh } = useSpotifyRadar();
  const daily = useSpotifyDaily();
  // Ό,τι παίζει: με Spotify id ανοίγει ο player κάτω· αλλιώς 30" preview από το Deezer
  const [playing, setPlaying] = useState(null);
  // Η daily playlist παίζει στη σειρά: ποια γραμμή της παίζει τώρα (null = τίποτα)
  const [playingRow, setPlayingRow] = useState(null);
  const audio = useRef(null);

  useEffect(() => () => audio.current?.pause(), []);

  function play(r) {
    const key = r.albumId;
    audio.current?.pause();
    setPlayingRow(null);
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

  // Η σειρά του player: μόνο όσα έχουν κομμάτι (όχι οι θέσεις που περιμένουν τα είδη)
  const queue = (daily.data?.tracks || [])
    .map((t, row) => ({ id: t.trackId, name: t.name, artist: t.artist, row }))
    .filter((t) => t.id);

  // Από αυτό το κομμάτι (γραμμή της λίστας) και μετά, στη σειρά. Ξανά πάτημα στο ίδιο = σταματάει.
  function playDaily(row) {
    if (!queue.some((t) => t.row === row)) return;
    audio.current?.pause();
    setPlaying(null);
    setPlayingRow((current) => (current === row ? null : row));
  }
  const queueIndex = queue.findIndex((t) => t.row === playingRow);

  const isActive = (r) => playing?.key === r.albumId;

  return (
    <div className={`radar-dashboard ${queueIndex >= 0 || playing?.spotify ? "has-player" : ""}`}>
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

      <Panel className="radar-panel" icon={<Emoji>🎧</Emoji>} title="Your daily playlist" extra={<span className="radar-tag">from your own songs</span>}>
        <DailyPlaylist daily={daily.data} loading={daily.loading} error={daily.error} activeIndex={playingRow} onPlay={playDaily} />
      </Panel>

      {queueIndex >= 0 && (
        <SpotifyQueuePlayer
          tracks={queue}
          index={queueIndex}
          onIndex={(i) => setPlayingRow(queue[i]?.row ?? null)}
          onClose={() => setPlayingRow(null)}
          label="Your daily playlist"
        />
      )}
      {playing?.spotify && <SpotifyBottomPlayer track={playing.spotify} onClose={() => setPlaying(null)} />}
    </div>
  );
}

export default RadarDashboard;
