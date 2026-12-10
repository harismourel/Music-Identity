import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "./Emoji";
import Source from "./Source";
import { useSeeAll } from "./useSeeAll";
import "./extras.scss";

const ICONS = { first: "🔭", fans: "🙌", standout: "💥", streak: "🔥", milestone: "🏁" };
const COLLAPSED = 3;

// Τα highlights του Sound Capsule (YourSoundCapsule.json)
function SoundCapsulePanel({ data, className }) {
  const { open, toggle } = useSeeAll();
  const items = open ? data.highlights : data.highlights.slice(0, COLLAPSED);
  return (
    <Panel icon={<Emoji>💊</Emoji>} title="Sound Capsule" extra={<SeeAll expanded={open} onToggle={toggle} />} className={className}>
      {items.map((h) => (
        <div key={h.title + h.sub} className="capsule-row">
          <span>{ICONS[h.type] || "✨"}</span>
          <div>{h.title}<small>{h.sub}</small></div>
          <b>{h.value}</b>
        </div>
      ))}
      {open && (
        <Insight>
          🔭 <b>{data.firstToDiscover} times</b> you found a song before almost everyone else.
        </Insight>
      )}
      <Source>export · {data.range}</Source>
    </Panel>
  );
}

export default SoundCapsulePanel;
