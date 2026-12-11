import StatCard from "../components/cards/StatCard";
import Panel from "../components/ui/Panel";
import RankList from "../components/ui/RankList";
import BarList from "../components/ui/BarList";
import MiniStats from "../components/ui/MiniStats";
import Insight from "../components/ui/Insight";
import { Icon } from "../components/ui/cardIcons";
import ColumnChart from "../components/charts/ColumnChart";
import ListeningOverTimeChart from "../components/charts/ListeningOverTimeChart";
import ArtistRaceChart from "../components/charts/ArtistRaceChart";
import { evolutionMock } from "../data/evolutionMock";
import HowYouPlayPanel from "../components/extras/HowYouPlayPanel";
import DevicesByYearPanel from "../components/extras/DevicesByYearPanel";
import CountriesPanel from "../components/extras/CountriesPanel";
import PlaylistsPanel from "../components/extras/PlaylistsPanel";
import DiscoveryLinePanel from "../components/evolution/DiscoveryLinePanel";
import SeeAll from "../components/ui/SeeAll";
import { useSeeAll } from "../components/extras/useSeeAll";
import { useSpotifyExtras, useSpotifyEvolution } from "../data/useSpotify";
import "./EvolutionDashboard.scss";

const NUMBER_ONE_SHOWN = 5; // τα 5 τελευταία χρόνια, τα υπόλοιπα με See all

// "Mar 12, 2026" από ISO ημερομηνία
const day = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function EvolutionDashboard() {
  // Όλες οι κάρτες από το ιστορικό σου (export + live). Χωρίς server: sample data.
  const evo = useSpotifyEvolution();
  const live = Boolean(evo.data);
  const d = evo.data || evolutionMock;
  const g = d.growthNote;
  // Από το export: συσκευές ανά χρονιά, χώρες, πώς παίζεις, playlists (null χωρίς server)
  const all = useSpotifyExtras()?.allTime;
  const numberOne = useSeeAll();
  const numberOneRows = numberOne.open ? d.numberOneByYear : d.numberOneByYear.slice(0, NUMBER_ONE_SHOWN);

  return (
    <div className="evolution-dashboard">
      <div className={`data-status ${live ? "is-live" : ""}`}>
        {evo.loading
          ? "Loading your history…"
          : live
            ? <>● From your Spotify history · export until {day(d.exportUntil)}{d.livePlays ? ` + ${d.livePlays.toLocaleString("en-US")} live plays` : ""}</>
            : <>Sample data · start the server with <code>npm run server</code> to load your history{evo.error ? ` (${evo.error})` : ""}</>}
      </div>

      {/* Hero */}
      <div className="dash-grid dash-grid--2-1">
        <Panel>
          <div className="evo-hero">
            {d.hero.map((h) => (
              <div key={h.label}>
                <div className={`evo-hero__num ${h.highlight ? "is-highlight" : ""}`}>{h.value}</div>
                <div className="evo-hero__label">{h.label}</div>
              </div>
            ))}
          </div>
          <Insight>
            {g.factor > 1 ? (
              <>Your listening grew <b>×{g.factor}</b> from {g.from.year} to {g.to.year}: from {g.from.hours} h to {g.to.hours} h a year</>
            ) : (
              <>Your biggest year: <b>{g.to.year}</b> with {g.to.hours} h of music</>
            )}
          </Insight>
        </Panel>
        <StatCard
          icon={Icon.play}
          label="Where it all began"
          value={`${d.firstTrack.artist} - ${d.firstTrack.name}`}
          sub={d.firstTrack.date}
          cover={{ image: d.firstTrack.image, seed: d.firstTrack.name }}
        />
      </div>

      {/* Ώρες & νέοι καλλιτέχνες */}
      <div className="dash-grid dash-grid--2-1">
        <Panel icon={Icon.bars} title="Hours Listened per Year">
          <ColumnChart data={d.hoursPerYear} xKey="year" yKey="hours" unit="h" height={250} highlightIndex={d.peakYearIndex} />
        </Panel>
        <Panel icon={Icon.compass} title="New Artists per Year">
          <ListeningOverTimeChart data={d.newArtistsPerYear} xKey="year" yKey="artists" unit="artists" height={200} />
          <Insight>
            Record year: <b>{d.discoveryRecord.artists} new artists</b> in {d.discoveryRecord.year}
          </Insight>
        </Panel>
      </div>

      {/* Ο καλλιτέχνης που ανακάλυψες κάθε χρονιά */}
      <div className="dash-grid">
        <DiscoveryLinePanel years={d.discoveryLine} />
      </div>

      {/* Eras */}
      <div className="dash-grid">
        <Panel icon={Icon.dna} title="Your Eras">
          <div className="evo-eras">
            {d.eras.map((e) => (
              <div className="evo-era" key={e.years} style={{ "--accent": e.color }}>
                <div className="evo-era__years">{e.years}</div>
                <div className="evo-era__title">{e.title}</div>
                <div className="evo-era__who">
                  {e.artists.join(" · ")}
                  <br />🎵 {e.track}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Artist race & #1 ανά χρονιά */}
      <div className="dash-grid dash-grid--2-1">
        <Panel icon={Icon.trophy} title="Artist Race" extra={`yearly rank · ${d.artistRace.years[0]} → ${d.artistRace.years.at(-1)}`}>
          <ArtistRaceChart years={d.artistRace.years} artists={d.artistRace.artists} />
        </Panel>
        <Panel
          icon={Icon.star}
          title="#1 of Every Year"
          extra={d.numberOneByYear.length > NUMBER_ONE_SHOWN && <SeeAll expanded={numberOne.open} onToggle={numberOne.toggle} />}
        >
          <RankList
            items={numberOneRows.map((n) => ({
              key: n.year,
              rank: <span className="text-green-strong">{n.year}</span>,
              name: n.artist,
              sub: n.track,
              image: n.image,
              round: true,
            }))}
          />
        </Panel>
      </div>

      {/* Loyalty / comebacks / devices */}
      <div className="dash-grid dash-grid--3">
        <Panel icon={Icon.heart} title="Ride or Die" extra="years listened">
          <RankList
            items={d.loyalty.map((l) => ({ name: l.artist, image: l.image, round: true, value: <span className="text-green-strong">{l.years} years</span> }))}
          />
        </Panel>
        <Panel icon={Icon.back} title="Comebacks" extra="gap before return">
          <RankList
            items={d.comebacks.map((c) => ({
              name: c.artist,
              sub: c.span,
              image: c.image,
              round: true,
              value: <span className="text-cyan-strong">{c.gapYears} y</span>,
            }))}
          />
        </Panel>
        {all?.devicesByYear || !d.devices ? (
          <Panel icon={Icon.trophy} title="All-time Records">
            <MiniStats items={d.records.filter((r) => !(all?.countries && r.label === "Countries"))} />
          </Panel>
        ) : (
          <Panel icon={Icon.device} title="Devices & Records">
            <BarList items={d.devices.map((x) => ({ label: x.name, value: x.plays, display: `${x.pct}%` }))} />
            <MiniStats items={d.records} className="mt-3" />
          </Panel>
        )}
      </div>

      {/* Συσκευές / χώρες */}
      {all?.devicesByYear && (
        <div className={all.countries ? "dash-grid dash-grid--2-1" : "dash-grid"}>
          <DevicesByYearPanel years={all.devicesByYear} />
          {all.countries && <CountriesPanel countries={all.countries} />}
        </div>
      )}

      {/* Πώς παίζεις / playlists */}
      {(all?.howYouPlay || all?.playlists) && (
        <div className={all.howYouPlay && all.playlists ? "dash-grid dash-grid--2" : "dash-grid"}>
          {all.howYouPlay && <HowYouPlayPanel data={all.howYouPlay} />}
          {all.playlists && <PlaylistsPanel data={all.playlists} />}
        </div>
      )}
    </div>
  );
}

export default EvolutionDashboard;
