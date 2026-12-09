import { useState } from "react";
import Panel from "../ui/Panel";
import RankList from "../ui/RankList";
import SeeAll from "../ui/SeeAll";

// Κάρτα "Top 10": δείχνει τα πρώτα 5 και με το "See all" ανοίγει και τα 10.
function TopListPanel({ icon, title, items, collapsedCount = 5 }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, collapsedCount);

  return (
    <Panel
      icon={icon}
      title={title}
      extra={items.length > collapsedCount && <SeeAll expanded={expanded} onToggle={() => setExpanded((e) => !e)} />}
    >
      <RankList items={visible} />
    </Panel>
  );
}

export default TopListPanel;
