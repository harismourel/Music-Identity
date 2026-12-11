import Panel from "../ui/Panel";
import Emoji from "../extras/Emoji";
import { artStyle } from "../ui/art";
import "./OnThisDayPanel.scss";

const ago = (n) => (n === 1 ? "1 year ago today" : `${n} years ago today`);

// On This Day: μία μόνο γραμμή για τη σημερινή μέρα από προηγούμενες χρονιές. Πατώντας την παίζει το τραγούδι.
function OnThisDayPanel({ fact, onPlay, active }) {
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  let title;
  if (fact.kind === "first") title = <>You first heard <b>{fact.name}</b></>;
  else if (fact.plays > 1) title = <>You played <b>{fact.name}</b> {fact.plays} times</>;
  else title = <>You listened to <b>{fact.name}</b></>;
  const sub = fact.kind === "first" ? `${fact.artist} · ${fact.plays} plays since` : fact.artist;

  return (
    <Panel icon={<Emoji>📅</Emoji>} title="On This Day" extra={today}>
      <button
        type="button"
        className={`spotify-otd${active ? " is-active" : ""}`}
        onClick={onPlay}
        disabled={!fact.trackId}
      >
        <i style={artStyle(fact.image, fact.name)} />
        <span className="spotify-otd__text">
          <small>{ago(fact.yearsAgo)}</small>
          <span>{title}</span>
          <em>{sub}</em>
        </span>
        {fact.trackId && <span className="spotify-otd__play">{active ? "■" : "▶"}</span>}
      </button>
    </Panel>
  );
}

export default OnThisDayPanel;
