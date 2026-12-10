import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "./Emoji";
import Source from "./Source";
import { useSeeAll } from "./useSeeAll";
import "./extras.scss";

const GREEN = "#1ed760";
const RED = "#ff5c6c";

// Likes / unlikes ανά μήνα από τα logs
function LikesPanel({ data, className }) {
  const { open, toggle } = useSeeAll();
  const chartHeight = open ? 115 : 64;
  const max = Math.max(...data.months.flatMap((m) => [m.liked, m.unliked]));
  const h = (n) => `${Math.max(4, (n / max) * chartHeight)}px`;
  return (
    <Panel icon={<Emoji>💚</Emoji>} title="Likes & Second Thoughts" extra={<SeeAll expanded={open} onToggle={toggle} />} className={className}>
      <div className="x-kpis">
        <div className="x-kpi"><b style={{ color: GREEN }}>{data.liked}</b><span>songs liked</span></div>
        <div className="x-kpi"><b style={{ color: RED }}>{data.unliked}</b><span>unliked</span></div>
        <div className="x-kpi"><b>{data.kept}</b><span>kept ❤️</span></div>
      </div>
      <div className="x-label">per month</div>
      <div className="likes-months" style={{ height: chartHeight + 25 }}>
        {data.months.map((m) => (
          <div key={m.month} className="likes-month">
            <div className="likes-pair" style={{ height: chartHeight }}>
              <i style={{ height: h(m.liked), background: GREEN }} title={`${m.liked} liked`} />
              <i style={{ height: h(m.unliked), background: RED }} title={`${m.unliked} unliked`} />
            </div>
            <small>{m.month}</small>
          </div>
        ))}
      </div>
      {open && (
        <>
          <div className="x-keys" style={{ marginTop: 10 }}>
            <span><i style={{ background: GREEN }} />liked</span>
            <span><i style={{ background: RED }} />unliked</span>
          </div>
          <div className="x-label">also</div>
          <div className="x-chips">
            <span className="x-chip">🕓 <b>{data.later}</b> saved for later</span>
            <span className="x-chip">🔔 <b>{data.presaves}</b> pre-saves</span>
          </div>
          <Insight>🤔 <b>{data.quickUndo}</b> likes undone in under a minute</Insight>
        </>
      )}
      <Source>logs · {data.range}</Source>
    </Panel>
  );
}

export default LikesPanel;
