import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "./Emoji";
import Source from "./Source";
import { useSeeAll } from "./useSeeAll";
import "./extras.scss";

const DAYPARTS = {
  morning: { icon: "🌅", color: "#ffb547" },
  afternoon: { icon: "🌤", color: "#ff8a3d" },
  evening: { icon: "🌆", color: "#d9467a" },
  night: { icon: "🌙", color: "#7a3dd9" },
};
const capital = (t) => t[0].toUpperCase() + t.slice(1);
const COLLAPSED = 5;

// Τα daylists που σου έφτιαξε το Spotify: οι λέξεις των τίτλων = οι "διαθέσεις" σου
function DaylistsPanel({ data, className }) {
  const { open, toggle } = useSeeAll();
  const moods = open ? data.moods : data.moods.slice(0, COLLAPSED);
  const maxMood = data.moods[0]?.count || 1;
  const maxPart = Math.max(...data.dayparts.map((p) => p.count));
  const top = data.dayparts[0]?.part;
  return (
    <Panel icon={<Emoji>☀️</Emoji>} title="Your Daylists" extra={<SeeAll expanded={open} onToggle={toggle} />} className={className}>
      <div className="daylist-latest">
        <small>latest daylist</small>
        <div>{data.latest}</div>
      </div>
      <div className="x-label">your moods · from {data.total} daylists</div>
      <div className="mood-cloud">
        {moods.map((m) => (
          <span key={m.term} className="mood" style={{ fontSize: `${12 + (m.count / maxMood) * 7}px` }}>
            {m.term}
            <b>{m.count}</b>
          </span>
        ))}
      </div>
      {open && (
        <>
          <div className="x-label">when they were made</div>
          {data.dayparts.map((p) => (
            <div key={p.part} className="x-row">
              <span>{DAYPARTS[p.part]?.icon} {capital(p.part)}</span>
              <span className="x-bar"><i style={{ width: `${(p.count / maxPart) * 100}%`, background: DAYPARTS[p.part]?.color }} /></span>
              <em>{p.count}</em>
            </div>
          ))}
          <Insight>
            Your daylist is mostly <b>{data.moods[0]?.term}</b> &amp; <b>{data.moods[1]?.term}</b>, and it&apos;s made most in the <b>{top}</b>.
          </Insight>
        </>
      )}
      <Source>logs · {data.range}</Source>
    </Panel>
  );
}

export default DaylistsPanel;
