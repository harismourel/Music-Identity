import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import Emoji from "../extras/Emoji";
import "../extras/extras.scss";

// Σήμερα: λεπτά και τραγούδια της μέρας σε σύγκριση με τη μέση μέρα της χρονιάς
function TodayPanel({ today, connected }) {
  const { minutes, songs, avgMinutes, topTrack } = today;
  const pct = avgMinutes ? Math.round((minutes / avgMinutes) * 100) : 0;
  let note;
  if (!minutes) note = <>Nothing played yet today · your average day is <b>{avgMinutes} min</b></>;
  else if (minutes >= avgMinutes) note = <>🔥 <b>{minutes - avgMinutes} min</b> above your average day</>;
  else note = <>You&apos;re at <b>{pct}%</b> of your usual day</>;

  return (
    <Panel
      icon={<Emoji>☀️</Emoji>}
      title="Today"
      className="today-panel"
      extra={connected ? <span className="live-tag"><span className="live-dot" />live</span> : "not synced"}
    >
      <div className="x-kpis">
        <div className="x-kpi"><b>{minutes}</b><span>minutes today</span></div>
        <div className="x-kpi"><b>{songs}</b><span>songs</span></div>
        <div className="x-kpi"><b className="text-muted-soft">{avgMinutes}</b><span>daily avg</span></div>
      </div>
      <div className="today-bar">
        <i style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <div className="today-scale"><span>0</span><span>avg {avgMinutes} min</span></div>
      {topTrack && (
        <div className="today-top">🔁 On repeat today: <b>{topTrack.name}</b> · {topTrack.artist} ({topTrack.plays}×)</div>
      )}
      <Insight>{connected ? note : <>Today counts the plays of the live sync · connect Spotify</>}</Insight>
    </Panel>
  );
}

export default TodayPanel;
