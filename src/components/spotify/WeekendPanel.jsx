import Panel from "../ui/Panel";
import RankList from "../ui/RankList";
import Insight from "../ui/Insight";
import Emoji from "../extras/Emoji";
import "../extras/extras.scss";
import "./WeekendPanel.scss";

const hours = (h) => (h < 0.1 ? "< 0.1 h" : `${h >= 10 ? Math.round(h) : h} h`);

function Side({ label, side }) {
  return (
    <div>
      <div className="x-label">{label}</div>
      <RankList showThumb={false} items={side.top.map((a) => ({ key: a.name, name: a.name, sub: hours(a.hours) }))} />
    </div>
  );
}

// Καθημερινές vs Σαββατοκύριακο: top 3 καλλιτέχνες, πόσο ακούς το ΣΚ και (αν τα ξέρουμε) τα genres
function WeekendPanel({ data, year, className }) {
  const { weekday, weekend, weekendPct } = data;
  let note;
  if (weekday.genre && weekend.genre && weekday.genre !== weekend.genre) {
    note = <>Weekdays: <b>{weekday.genre}</b> · weekends: <b>{weekend.genre}</b></>;
  } else if (weekday.genre && weekday.genre === weekend.genre) {
    note = <>Same vibe all week: <b>{weekday.genre}</b></>;
  } else {
    note = <>Weekends are <b>{weekendPct}%</b> of your listening</>;
  }
  return (
    <Panel icon={<Emoji>📆</Emoji>} title="Weekend vs Weekday" extra={year} className={`weekend-panel ${className}`}>
      <div className="weekend-panel__sides">
        <Side label="💼 Mon – Fri" side={weekday} />
        <Side label="🎉 Sat – Sun" side={weekend} />
      </div>
      <div className="x-label">weekend share · {weekendPct}%</div>
      <div className="x-bar weekend-panel__bar">
        <i style={{ width: `${weekendPct}%` }} />
      </div>
      <Insight>📆 {note}</Insight>
    </Panel>
  );
}

export default WeekendPanel;
