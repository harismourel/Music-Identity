import Panel from "../ui/Panel";
import Pill from "../ui/Pill";
import Emoji from "./Emoji";
import "./extras.scss";

const DEVICE_COLORS = { iPhone: "#1ed760", Android: "#8bc34a", Mac: "#8b5cf6", Web: "#ffb547", Windows: "#4fa3ff", Other: "#5b6673" };

// Η κύρια συσκευή κάθε χρονιάς: τα "eras" (Web → Android → Mac → iPhone). Δείχνουμε όσα κράτησαν 2+ χρόνια.
function eras(years) {
  const out = [];
  for (const y of years) {
    const main = Object.keys(DEVICE_COLORS).reduce((a, b) => ((y[b] || 0) > (y[a] || 0) ? b : a));
    const last = out.at(-1);
    if (last?.device === main) last.to = y.year;
    else out.push({ device: main, from: y.year, to: y.year });
  }
  return out;
}
const short = (y) => `'${String(y).slice(2)}`;

function DevicesByYearPanel({ years, className }) {
  const used = Object.keys(DEVICE_COLORS).filter((k) => years.some((y) => y[k]));
  return (
    <Panel icon={<Emoji>📱</Emoji>} title="Your Devices Through the Years" extra={<Pill variant="gray">share of listening time</Pill>} className={className}>
      <div className="years-chart">
        {years.map((y) => (
          <div key={y.year} className="years-col" title={used.filter((k) => y[k]).map((k) => `${k} ${y[k]}%`).join(" · ")}>
            <div className="years-stack">
              {used.filter((k) => y[k]).map((k) => <i key={k} style={{ height: `${y[k]}%`, background: DEVICE_COLORS[k] }} />)}
            </div>
            <small>{short(y.year)}</small>
          </div>
        ))}
      </div>
      <div className="x-keys" style={{ marginTop: 12 }}>
        {used.map((k) => <span key={k}><i style={{ background: DEVICE_COLORS[k] }} />{k}</span>)}
      </div>
      <div className="years-eras">
        {eras(years).filter((e) => e.to > e.from).map((e) => (
          <span key={e.from} className="x-chip">
            {short(e.from)}{e.to !== e.from && `–${short(e.to)}`} <b>{e.device}</b>
          </span>
        ))}
      </div>
    </Panel>
  );
}

export default DevicesByYearPanel;
