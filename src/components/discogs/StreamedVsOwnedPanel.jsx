import { useState } from "react";
import Panel from "../ui/Panel";
import RankList from "../ui/RankList";
import Insight from "../ui/Insight";
import { Icon } from "../ui/cardIcons";
import "./discogs.scss";

const SHOWN = 6;

// Οι top καλλιτέχνες σου στο Spotify (φέτος ή όλων των εποχών) και αν τους έχεις σε δίσκο
function StreamedVsOwnedPanel({ data }) {
  const tabs = [
    data.thisYear && { key: "thisYear", label: data.year ? String(data.year) : "Top" },
    data.allTime && { key: "allTime", label: "All time" },
  ].filter(Boolean);
  const [tab, setTab] = useState(tabs[0]?.key);
  const list = data[tab] || data[tabs[0]?.key] || [];
  const ownedOfTop = list.filter((a) => a.owned).length;

  return (
    <Panel
      icon={Icon.link}
      title="Streamed vs Owned"
      extra={
        tabs.length > 1 ? (
          <span className="seg">
            {tabs.map((t) => (
              <button key={t.key} type="button" className={t.key === tab ? "is-on" : ""} onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            ))}
          </span>
        ) : (
          "top Spotify artists"
        )
      }
    >
      <RankList
        items={list.slice(0, SHOWN).map((a) => ({
          key: a.name,
          name: a.name,
          sub: a.hours != null ? `${a.hours} h on Spotify` : undefined,
          image: a.image,
          round: true,
          value: a.owned ? (
            <span className="text-green-strong">✓ {a.owned} {a.owned === 1 ? "record" : "records"}</span>
          ) : (
            <span className="text-red-strong">✕ Missing</span>
          ),
        }))}
      />
      <Insight>
        {data.sample ? "Sample · " : ""}You own <b>{ownedOfTop} of your top {list.length}</b> Spotify artists on vinyl
        {tab === "allTime" ? " (all time)" : data.year ? ` (${data.year})` : ""}
      </Insight>
    </Panel>
  );
}

export default StreamedVsOwnedPanel;
