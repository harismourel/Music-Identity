import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import Emoji from "../extras/Emoji";
import { artStyle } from "../ui/art";
import "./DiscoveryLinePanel.scss";

// "12.5 h" ή "40 min" για όσους άκουσες λιγότερο από μία ώρα
const time = (y) => (y.hours >= 1 || y.minutes == null ? `${y.hours} h` : `${y.minutes} min`);

// Μία γραμμή με όλες τις χρονιές: για κάθε χρονιά ο καλλιτέχνης που ανακάλυψες τότε
// και άκουσες περισσότερο από εκεί και πέρα. Εναλλάξ πάνω / κάτω από τη γραμμή για να χωράνε.
function DiscoveryLinePanel({ years, currentYear = new Date().getFullYear() }) {
  if (!years?.length) return null;
  const first = years[0].year;
  const last = years.at(-1).year;
  const longest = years.reduce((a, b) => (b.hours > a.hours ? b : a));
  const newest = years.at(-1);

  return (
    <Panel
      icon={<Emoji>🧭</Emoji>}
      title="The Artist You Discovered Every Year"
      extra={`${first} → ${last} · one per year`}
      className="discovery-line"
    >
      <div className="dline__scroll">
        <div className="dline" style={{ gridTemplateColumns: `repeat(${years.length}, minmax(0, 1fr))` }}>
          <div className="dline__axis" />
          {years.map((y, i) => {
            const up = i % 2 === 0;
            const card = (
              <div className="dline__card">
                {y.topAllTime && <span className="dline__crown">👑 top 10 all time</span>}
                <i className="dline__avatar" style={artStyle(y.image, y.artist)} />
                <b>{y.artist}</b>
                <small>{y.firstDate} · «{y.firstSong}»</small>
                <em>{time(y)}</em>
              </div>
            );
            const label = (
              <span className="dline__year">
                {y.year}
                {y.year === currentYear && <small> so far</small>}
              </span>
            );
            return (
              <div key={y.year} className={`dline__node${up ? " is-up" : " is-down"}${y.topAllTime ? " is-top" : ""}`}>
                <div className="dline__half dline__half--up">{up ? card : label}</div>
                <span className="dline__dot" />
                <div className="dline__half dline__half--down">{up ? label : card}</div>
              </div>
            );
          })}
        </div>
      </div>
      <Insight>
        Your longest love: <b>{longest.artist}</b> (found {longest.year}, {time(longest)}) · newest: <b>{newest.artist}</b>, {time(newest)} since{" "}
        {newest.firstDate}
      </Insight>
    </Panel>
  );
}

export default DiscoveryLinePanel;
