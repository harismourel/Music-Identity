import { useState } from "react";
import Panel from "../ui/Panel";
import Pill from "../ui/Pill";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import { Icon } from "../ui/cardIcons";

// Πόσα pills δείχνει κάθε ομάδα όταν η κάρτα είναι κλειστή
const COLLAPSED = 6;

function PillGroup({ title, items, variant, limit }) {
  if (!items.length) return null;
  const shown = limit ? items.slice(0, limit) : items;
  const more = items.length - shown.length;
  return (
    <div className="inferences__group">
      <div className="inferences__title">
        {title} <span>{items.length}</span>
      </div>
      <div className="pills">
        {shown.map((t) => (
          <Pill key={t} variant={variant}>{t}</Pill>
        ))}
        {more > 0 && <Pill variant="gray">+{more}</Pill>}
      </div>
    </div>
  );
}

/**
 * "What Spotify Thinks You Are".
 * Κλειστή: Thinks you like + Your interests (λίγα).
 * See all: όλα, μαζί με Advertisers και events.
 * live: από τον server (Inferences.json του export) · sample: από το spotifyMock
 */
function InferencesPanel({ live, sample, asOf, className }) {
  const [expanded, setExpanded] = useState(false);

  if (!live) {
    return (
      <Panel icon={Icon.eye} title="What Spotify Thinks You Are" className={className}>
        <div className="pills">
          {sample.highlighted.map((t) => (
            <Pill key={t} variant="purple">{t}</Pill>
          ))}
          {sample.other.map((t) => (
            <Pill key={t} variant="gray">{t}</Pill>
          ))}
        </div>
        <Insight>
          Sample · put the <b>Spotify Account Data</b> folder in data/spotify-export/
        </Insight>
      </Panel>
    );
  }

  const limit = expanded ? 0 : COLLAPSED;
  return (
    <Panel
      icon={Icon.eye}
      title="What Spotify Thinks You Are"
      extra={<SeeAll expanded={expanded} onToggle={() => setExpanded((e) => !e)} />}
      className={`inferences ${className}`}
    >
      {/* Ανοιχτή: όλα σε κουτί με δικό του scroll, για να μη μεγαλώνει η κάρτα */}
      <div className={expanded ? "inferences__body is-expanded" : "inferences__body"}>
        <PillGroup title="🎵 Thinks you like" items={live.music} variant="purple" limit={limit} />
        <PillGroup title="🧭 Your interests" items={live.interests} variant="green" limit={limit} />
        {expanded && (
          <PillGroup title="🏷️ Advertisers see you as" items={live.advertisers} variant="gray" />
        )}
      </div>
      <Insight>
        <b>{live.total.toLocaleString()}</b> labels in your Spotify <b>ad profile</b>
        {expanded && live.artistAffinities > 0 && <> · tracked for {live.artistAffinities} artists</>}
        {expanded && live.events.length > 0 && <> · events: {live.events.join(", ")}</>}
        {asOf && <> · export until {asOf}</>}
      </Insight>
    </Panel>
  );
}

export default InferencesPanel;
