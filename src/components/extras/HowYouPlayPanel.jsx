import Panel from "../ui/Panel";
import Pill from "../ui/Pill";
import Insight from "../ui/Insight";
import Emoji from "./Emoji";
import "./extras.scss";

const COLORS = { picked: "#1ed760", skipped: "#ff5c6c", auto: "#4fa3ff", stopped: "#ffb547", done: "#1ed760" };

function Split({ title, parts }) {
  return (
    <>
      <div className="x-label">{title}</div>
      <div className="x-split">
        {parts.map((p) => <i key={p.key} style={{ width: `${p.pct}%`, background: COLORS[p.key] }} />)}
      </div>
      <div className="x-keys">
        {parts.map((p) => <span key={p.key}><i style={{ background: COLORS[p.key] }} />{p.label} {p.pct}%</span>)}
      </div>
    </>
  );
}

// Πώς ξεκινάει / τελειώνει κάθε τραγούδι, shuffle, offline (από το ιστορικό)
function HowYouPlayPanel({ data, className }) {
  const picker = data.start[0]?.key === "picked";
  return (
    <Panel icon={<Emoji>🎮</Emoji>} title="How You Play" extra={<Pill variant="gray">{data.plays.toLocaleString()} plays</Pill>} className={className}>
      <Split title="how a song starts" parts={data.start} />
      <Split title="how a song ends" parts={data.end} />
      <div className="x-kpis" style={{ marginTop: 16 }}>
        <div className="x-kpi"><b>{data.shufflePct}%</b><span>🔀 shuffle</span></div>
        <div className="x-kpi"><b>{data.offlinePct}%</b><span>📴 offline</span></div>
        <div className="x-kpi"><b>{data.privatePlays}</b><span>🕶 private plays</span></div>
      </div>
      <Insight>
        {picker ? <>You&apos;re a <b>picker</b>, not a shuffler: you choose the song yourself.</> : <>You let Spotify pick a lot.</>}
      </Insight>
    </Panel>
  );
}

export default HowYouPlayPanel;
