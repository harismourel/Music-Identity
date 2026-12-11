import { useState } from "react";
import Panel from "../components/ui/Panel";
import Emoji from "../components/extras/Emoji";
import { artStyle } from "../components/ui/art";
import SpotifyBottomPlayer from "../components/top-tracks/SpotifyBottomPlayer";
import { useSpotifyTimeMachine } from "../data/useSpotify";
import "./TimeMachineDashboard.scss";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2024-10" → "October 2024"
const monthLabel = (m) => `${LONG_MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
// "2021-01-15" → "Jan 2021"
const shortMonth = (d) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
// "2026-12-11" → "11 Dec"
const dayLabel = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function PlayButton({ active, onClick, label, small }) {
  return (
    <button type="button" className={`tm-play ${small ? "tm-play--small" : ""} ${active ? "is-active" : ""}`} onClick={onClick} aria-label={label}>
      {active ? "■" : "▶"}
    </button>
  );
}

// Πού είναι η αναζήτηση στο MusicBrainz (τρέχει στο παρασκήνιο την πρώτη φορά)
function lookupText(lookup) {
  const done = lookup?.tracksDone;
  const total = lookup?.tracksTotal;
  if (total && done >= total) return null;
  if (lookup?.running) return `Looking up official release dates${total ? `… ${done} / ${total}` : "…"}`;
  if (lookup?.paused) return `Couldn't reach MusicBrainz${lookup.error ? ` (${lookup.error})` : ""}. Trying again in 10 minutes.`;
  return null;
}

// Πόσος καιρός από τότε: "1 year 7 months", "2 years", "13 months" → "1 year 1 month"
function timeSince(date, today) {
  let months = (Number(today.slice(0, 4)) - Number(date.slice(0, 4))) * 12 + Number(today.slice(5, 7)) - Number(date.slice(5, 7));
  if (today.slice(8, 10) < date.slice(8, 10)) months -= 1;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && plural(years, "year"), rest && plural(rest, "month")].filter(Boolean).join(" ");
}

function Released({ r, lookup, active, onPlay }) {
  if (!r) {
    return <div className="tm-empty">{lookupText(lookup) || "None of your songs had its official release on this day."}</div>;
  }
  const years = r.yearsAgo === 0 ? "OUT TODAY" : `${plural(r.yearsAgo, "YEAR").toUpperCase()} AGO TODAY`;
  return (
    <div className="tm-released">
      <i className="tm-released__cover" style={artStyle(r.image, r.name)} />
      <div className="tm-released__text">
        <div className="tm-kicker">{years}</div>
        <div className="tm-released__title">
          <b>{r.name}</b> · {r.artist}
        </div>
        <div className="tm-released__meta" title={r.release}>
          Official release · {r.releaseDate.slice(0, 4)}
          {r.release && r.release !== r.name ? ` · ${r.release}` : ""}
        </div>
      </div>
      {r.trackId && <PlayButton active={active} onClick={onPlay} label={`Play ${r.name}`} />}
    </div>
  );
}

function Gem({ g, today, active, onPlay }) {
  if (!g) return <div className="tm-empty">No forgotten favourites yet: you still play everything you loved.</div>;
  return (
    <>
      <div className="tm-released">
        <i className="tm-released__cover" style={artStyle(g.image, g.name)} />
        <div className="tm-released__text">
          <div className="tm-kicker tm-kicker--cyan">Not played for {timeSince(g.last, today)}</div>
          <div className="tm-released__title">
            <b>{g.name}</b> · {g.artist}
          </div>
          <div className="tm-released__meta">
            {plural(g.plays, "play")} · last time {shortMonth(g.last)}
          </div>
        </div>
        {g.trackId && <PlayButton active={active} onClick={onPlay} label={`Play ${g.name}`} />}
      </div>
      <div className="tm-foot">A different forgotten favourite every day · {g.total} waiting</div>
    </>
  );
}

// Ο ίδιος μήνας πέρσι, αλλιώς ο πιο πρόσφατος
function defaultMonth(months, today) {
  const lastYear = `${Number(today.slice(0, 4)) - 1}${today.slice(4, 7)}`;
  const i = months.findIndex((m) => m.month === lastYear);
  return i >= 0 ? i : months.length - 1;
}

function TimeTravel({ months, today, isActive, onPlay }) {
  const [picked, setPicked] = useState(null);
  if (!months.length) return <div className="tm-empty">Not enough plays yet.</div>;
  const index = picked ?? defaultMonth(months, today);
  const m = months[index];
  // κάθε χρονιά στη θέση του πρώτου της μήνα· παραλείπουμε όσες θα έπεφταν πάνω στην προηγούμενη
  const pos = (i) => (months.length > 1 ? (i / (months.length - 1)) * 100 : 0);
  const years = [];
  months.forEach((x, i) => {
    const year = x.month.slice(0, 4);
    if (years.at(-1)?.year === year) return;
    if (years.length && pos(i) - years.at(-1).left < 7) return;
    years.push({ year, left: pos(i) });
  });
  const fill = pos(index);

  return (
    <div className="tm-travel">
      <div className="tm-travel__month">
        {monthLabel(m.month)} <span>{plural(m.plays, "play")} · drag to travel</span>
      </div>
      <input
        className="tm-travel__slider"
        type="range"
        min={0}
        max={months.length - 1}
        value={index}
        onChange={(e) => setPicked(Number(e.target.value))}
        style={{ "--fill": `${fill}%` }}
        aria-label="Month"
      />
      <div className="tm-travel__years">
        {years.map((y) => (
          <span key={y.year} style={{ left: `${y.left}%` }}>
            {y.year}
          </span>
        ))}
      </div>
      <ol className="tm-list">
        {m.top.map((t, i) => (
          <li key={`${t.artist}|${t.name}`} className="tm-row">
            <span className="tm-row__rank">{i + 1}</span>
            <i className="tm-row__cover" style={artStyle(t.image, t.name)} />
            <div className="tm-row__text">
              <div className="tm-row__title">{t.name}</div>
              <div className="tm-row__meta">
                {t.artist} · {plural(t.plays, "play")}
              </div>
            </div>
            {t.trackId && <PlayButton small active={isActive(t)} onClick={() => onPlay(t)} label={`Play ${t.name}`} />}
          </li>
        ))}
      </ol>
    </div>
  );
}

function LongestLove({ love, isActive, onPlay }) {
  if (!love.length) return <div className="tm-empty">No old songs in your recent plays yet.</div>;
  return (
    <ul className="tm-list">
      {love.map((t) => (
        <li key={`${t.artist}|${t.name}`} className="tm-row tm-row--love">
          <i className="tm-row__cover tm-row__cover--big" style={artStyle(t.image, t.name)} />
          <div className="tm-row__text">
            <div className="tm-row__title">{t.name}</div>
            <div className="tm-row__meta">
              {t.artist} · since {shortMonth(t.since)} · {plural(t.plays, "play")}
            </div>
          </div>
          <span className="tm-love__span">{t.since.slice(0, 4)} → now</span>
          {t.trackId && <PlayButton small active={isActive(t)} onClick={() => onPlay(t)} label={`Play ${t.name}`} />}
        </li>
      ))}
    </ul>
  );
}

function TimeMachineDashboard() {
  const { data, loading, error } = useSpotifyTimeMachine();
  const [playing, setPlaying] = useState(null);

  // ▶ ανοίγει τον player του Spotify κάτω· ξανά ▶ στο ίδιο τον κλείνει
  const play = (t) => {
    if (playing?.id === t.trackId) return setPlaying(null);
    setPlaying({ id: t.trackId, name: t.name, artist: t.artist });
  };
  const isActive = (t) => Boolean(t?.trackId) && playing?.id === t.trackId;

  if (!data) {
    return (
      <div className="tm-dashboard">
        <div className="data-status">
          {loading ? (
            <>⏳ Loading your memories…</>
          ) : (
            <>
              Time Machine needs the server and your Spotify export: start it with <code>npm run server</code>
              {error ? ` (${error})` : ""}
            </>
          )}
        </div>
      </div>
    );
  }


  return (
    <div className="tm-dashboard">
      <div className="tm-grid tm-grid--top">
        <Panel className="tm-panel" icon={<Emoji>🎂</Emoji>} title="Released on this day" extra={<span className="tm-tag">{dayLabel(data.today)}</span>}>
          <Released r={data.released} lookup={data.lookup} active={isActive(data.released)} onPlay={() => play(data.released)} />
        </Panel>
        <Panel className="tm-panel" icon={<Emoji>💎</Emoji>} title="Forgotten gem" extra={<span className="tm-tag">loved it, then forgot it</span>}>
          <Gem g={data.gem} today={data.today} active={isActive(data.gem)} onPlay={() => play(data.gem)} />
        </Panel>
      </div>

      <div className="tm-grid tm-grid--bottom">
        <Panel className="tm-panel" icon={<Emoji>⏮️</Emoji>} title="Time travel" extra={<span className="tm-tag">your top 5 of any month</span>}>
          <TimeTravel months={data.months} today={data.today} isActive={isActive} onPlay={play} />
        </Panel>
        <Panel className="tm-panel tm-panel--love" icon={<Emoji>💞</Emoji>} title="Longest love" extra={<span className="tm-tag">old songs you still play</span>}>
          <LongestLove love={data.love} isActive={isActive} onPlay={play} />
        </Panel>
      </div>

      {playing && <SpotifyBottomPlayer track={playing} onClose={() => setPlaying(null)} />}
    </div>
  );
}

export default TimeMachineDashboard;
