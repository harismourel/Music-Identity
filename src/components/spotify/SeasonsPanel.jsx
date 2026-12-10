import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "../extras/Emoji";
import { useSeeAll } from "../extras/useSeeAll";
import "./SeasonsPanel.scss";

const INFO = {
  winter: { icon: "❄️", name: "Winter", months: "Jan · Feb · Dec" },
  spring: { icon: "🌸", name: "Spring", months: "Mar – May" },
  summer: { icon: "☀️", name: "Summer", months: "Jun – Aug" },
  autumn: { icon: "🍂", name: "Autumn", months: "Sep – Nov" },
};

function SeasonTile({ season, open }) {
  const info = INFO[season.key];
  const [top, ...rest] = season.tracks;
  return (
    <div className={`season season--${season.key}`}>
      <div className="season__head">
        <b>{info.icon} {info.name}</b>
        {season.inProgress ? <span className="season__live">● in progress</span> : <span>{info.months}</span>}
      </div>
      {top ? (
        <div>
          <div className="season__song">{top.name}</div>
          <div className="season__artist">{top.artist}</div>
          <span className="season__plays">{top.plays} plays</span>
        </div>
      ) : (
        <div className="season__empty">Not yet</div>
      )}
      {open && top && (
        <>
          {rest.length > 0 && (
            <ol className="season__rest">
              {rest.map((t, i) => (
                <li key={t.name + t.artist}>
                  <span>{i + 2}. {t.name} · {t.artist}</span>
                  <b>{t.plays}×</b>
                </li>
              ))}
            </ol>
          )}
          <div className="season__foot">
            <span>🎤 {season.topArtist}</span>
            <span>{season.minutes.toLocaleString("en-US")} min</span>
          </div>
        </>
      )}
    </div>
  );
}

const HALVES = [
  { title: "Winter & Spring", keys: ["winter", "spring"] },
  { title: "Summer & Autumn", keys: ["summer", "autumn"] },
];

// Οι 4 εποχές σε δύο κάρτες (2 εποχές η καθεμία). Ένα See all ανοίγει και τις δύο, για να έχουν ίδιο ύψος.
// Κλειστές: μόνο το #1 τραγούδι· ανοιχτές: #2/#3, καλλιτέχνης, λεπτά.
function SeasonsPanels({ seasons }) {
  const { open, toggle } = useSeeAll();
  const played = seasons.filter((s) => s.tracks.length);
  if (!played.length) return null;
  const most = played.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  const loudest = played.reduce((a, b) => (b.tracks[0].plays > a.tracks[0].plays ? b : a));
  return HALVES.map((half, i) => (
    <Panel
      key={half.title}
      icon={<Emoji>🌗</Emoji>}
      title={half.title}
      extra={<SeeAll expanded={open} onToggle={toggle} />}
      className="seasons-panel"
    >
      <div className="seasons">
        {half.keys.map((key) => {
          const season = seasons.find((s) => s.key === key);
          return season && <SeasonTile key={key} season={season} open={open} />;
        })}
      </div>
      {open && i === 0 && (
        <Insight>
          You listened the most in <b>{INFO[most.key].name.toLowerCase()}</b> ({most.minutes.toLocaleString("en-US")} min).
        </Insight>
      )}
      {open && i === 1 && (
        <Insight>
          Biggest obsession: <b>{loudest.tracks[0].name}</b>, {loudest.tracks[0].plays}× in {INFO[loudest.key].name.toLowerCase()}.
        </Insight>
      )}
    </Panel>
  ));
}

export default SeasonsPanels;
