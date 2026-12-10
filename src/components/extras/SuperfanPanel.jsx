import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "./Emoji";
import Source from "./Source";
import { useSeeAll } from "./useSeeAll";
import "./extras.scss";

const COLLAPSED = 5;

// Marquee.json: σε ποια ομάδα ακροατών σε βάζει το Spotify για κάθε καλλιτέχνη
function SuperfanPanel({ data, className }) {
  const { open, toggle } = useSeeAll();
  const artists = open ? data.superArtists : data.superArtists.slice(0, COLLAPSED);
  const more = data.superArtists.length - artists.length;
  return (
    <Panel icon={<Emoji>⭐</Emoji>} title="Superfan Badges" extra={<SeeAll expanded={open} onToggle={toggle} />} className={className}>
      <div className="x-label">super listener of {data.superArtists.length} artists</div>
      <div className="fan-badges">
        {artists.map((a) => (
          <span key={a} className="fan-badge"><i>★</i>{a}</span>
        ))}
        {more > 0 && <span className="x-more">+{more}</span>}
      </div>
      {open && (
        <>
          <div className="x-label">all the artists you&apos;re tagged for</div>
          <div className="x-kpis">
            <div className="x-kpi"><b>{data.moderate}</b><span>moderate</span></div>
            <div className="x-kpi"><b>{data.light}</b><span>light</span></div>
            <div className="x-kpi"><b className="text-muted-soft">{data.previous.toLocaleString()}</b><span>used to listen</span></div>
          </div>
          <Insight>
            Spotify groups listeners for artist promos: you&apos;re a <b>Super Listener</b> of {data.superArtists.length} 🏆
          </Insight>
        </>
      )}
      <Source>export · Spotify&apos;s listener labels</Source>
    </Panel>
  );
}

export default SuperfanPanel;
