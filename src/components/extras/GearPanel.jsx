import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "./Emoji";
import Source from "./Source";
import { useSeeAll } from "./useSeeAll";
import "./extras.scss";

const ICONS = { headphones: "🎧", phone: "📱", speaker: "🔊", computer: "💻", tv: "📺", car: "🚗" };
const pct = (n) => (n < 1 ? "<1%" : `${Math.round(n)}%`);
const COLLAPSED = 3;

// Από πού βγαίνει ο ήχος (AirPods, ηχείο κ.λπ.) και τι πατάς από τα ακουστικά
function GearPanel({ data, className }) {
  const { open, toggle } = useSeeAll();
  const max = data.devices[0]?.pct || 1;
  const top = data.devices[0];
  const devices = open ? data.devices : data.devices.slice(0, COLLAPSED);
  return (
    <Panel icon={<Emoji>🎧</Emoji>} title="Listening Gear" extra={<SeeAll expanded={open} onToggle={toggle} />} className={className}>
      {devices.map((d) => (
        <div key={d.name} className="gear-row">
          <span>{ICONS[d.kind] || "🔈"}</span>
          <div>
            {d.name}
            <div className="x-bar"><i style={{ width: `${Math.max(1, (d.pct / max) * 100)}%`, background: "#1ed760" }} /></div>
          </div>
          <em>{pct(d.pct)}</em>
        </div>
      ))}
      {open && (
        <>
          <div className="x-label">from your headphones</div>
          <div className="x-chips">
            <span className="x-chip">⏭ <b>{data.controls.skips}</b> skips</span>
            <span className="x-chip">⏸ <b>{data.controls.pauses}</b> pauses</span>
            <span className="x-chip">⏮ <b>{data.controls.back}</b> back</span>
          </div>
          {top && <Insight><b>{Math.round(top.pct)}%</b> of your listening is on <b>{top.name}</b> {ICONS[top.kind]}</Insight>}
        </>
      )}
      <Source>logs · {data.range}</Source>
    </Panel>
  );
}

export default GearPanel;
