import StatCard from "../components/cards/StatCard";
import Panel from "../components/ui/Panel";
import RankList from "../components/ui/RankList";
import BarList from "../components/ui/BarList";
import MiniStats from "../components/ui/MiniStats";
import Insight from "../components/ui/Insight";
import Pill from "../components/ui/Pill";
import { Icon } from "../components/ui/cardIcons";
import Sparkline from "../components/charts/Sparkline";
import MiniBars from "../components/charts/MiniBars";
import ColumnChart from "../components/charts/ColumnChart";
import DonutChart from "../components/charts/DonutChart";
import { useDiscogs } from "../data/useDiscogs";

const Loader = () => <span className="discogs-loader" />;

function DiscogsDashboard() {
  const { data: d, live, loading, error, refresh } = useDiscogs();
  const sample = live && <Pill variant="gray">sample</Pill>;

  const mv = d.mostValuable;

  return (
    <div className="discogs-dashboard">
      <div className={`data-status ${live ? "is-live" : ""}`}>
        {loading
          ? "Loading your collection…"
          : live
            ? <>● Live from Discogs · <b>{d.username}</b> <button type="button" className="data-status__refresh" onClick={refresh}>↻ Refresh</button></>
            : <>Sample data · start the server with <code>npm run server</code> to load your collection{error ? ` (${error})` : ""}</>}
      </div>

      {/* KPI */}
      <div className="dash-grid dash-grid--4">
        <StatCard
          icon={Icon.disc}
          label="Records"
          value={loading ? <Loader /> : d.totalRecords}
          change={{ value: d.addedThisYear, note: "this year" }}
          chart={<Sparkline values={d.recordsTrend} />}
        />
        <StatCard
          icon={Icon.euro}
          label="Collection Value"
          value={`€${d.value.median.toLocaleString()}`}
          sub={`min €${d.value.min.toLocaleString()} · max €${d.value.max.toLocaleString()}`}
          chart={d.value.trend && <Sparkline values={d.value.trend} />}
        />
        <StatCard
          icon={Icon.trophy}
          label={live ? "Most Valuable (sample)" : "Most Valuable"}
          value={`${mv.artist} - ${mv.title}`}
          sub={`${mv.format} · ${mv.year} · €${mv.price}`}
          cover={mv.title}
        />
        <StatCard
          icon={Icon.heart}
          label="Wantlist"
          value={loading ? <Loader /> : d.totalWantlist}
          sub="records you're hunting"
          chart={<MiniBars values={[10, 18, 14, 24, 20, 30, 26, 36]} />}
        />
      </div>

      {/* Γραφήματα */}
      <div className="dash-grid dash-grid--wide">
        <Panel icon={Icon.bars} title="Collection Growth" extra="records added / year">
          <ColumnChart data={d.growth} xKey="year" yKey="records" unit="records" highlightIndex={d.growth.length - 1} />
        </Panel>
        <Panel icon={Icon.genre} title="Styles">
          <DonutChart data={d.styles} centerTitle={d.totalRecords} centerSub="records" />
        </Panel>
        <Panel icon={Icon.clock} title="Release Decades">
          <ColumnChart data={d.decades} xKey="decade" yKey="records" unit="records" />
        </Panel>
      </div>

      {/* Σύνδεση με Spotify */}
      <div className="dash-grid dash-grid--3">
        <Panel icon={Icon.link} title="Streamed vs Owned" extra="top Spotify artists">
          <RankList
            items={d.streamedVsOwned.map((a) => ({
              name: a.artist,
              round: true,
              value: a.owned ? <span className="text-green-strong">✓ Owned</span> : <span className="text-red-strong">✕ Missing</span>,
            }))}
          />
          <Insight>
            You own <b>{d.ownedOfTop10} of your top 10</b> Spotify artists on vinyl
          </Insight>
        </Panel>
        {live ? (
          <Panel icon={Icon.cart} title="Your Wantlist" extra={`${d.totalWantlist} records`}>
            <RankList
              items={d.wantlist.slice(0, 5).map((w) => ({
                key: w.id,
                name: w.title,
                sub: [w.artist, w.year].filter(Boolean).join(" · "),
                value: <span className="text-muted-soft">{w.format}</span>,
                image: w.image,
              }))}
            />
          </Panel>
        ) : (
          <Panel icon={Icon.cart} title="Vinyl Wishlist" extra="most streamed, not owned">
            <RankList items={d.wishlist.map((w) => ({ name: w.title, sub: w.artist, value: `from €${w.priceFrom}` }))} />
            <Insight>
              Top 5 missing albums: <b>€{d.wishlist.reduce((s, w) => s + w.priceFrom, 0)}</b> total on the marketplace
            </Insight>
          </Panel>
        )}
        <Panel icon={Icon.back} title="Rediscover Your Shelf" extra={sample || "owned, rarely streamed"}>
          <RankList
            items={d.rediscover.map((r) => ({
              name: r.title,
              sub: `${r.artist} · ${r.year}`,
              value: <span className="text-muted-soft">{r.plays} plays</span>,
            }))}
          />
          <Insight>
            💿 <b>{d.neverStreamed} records</b> you own but never played on Spotify
          </Insight>
        </Panel>
      </div>

      {/* Labels / formats / BPM */}
      <div className="dash-grid dash-grid--3">
        <Panel icon={Icon.star} title="Top Labels">
          <BarList variant="purple" items={d.labels.map((l) => ({ label: l.name, value: l.records }))} />
        </Panel>
        <Panel icon={Icon.disc} title="Formats">
          <BarList items={d.formats.map((f) => ({ label: f.name, value: f.records }))} />
          <MiniStats
            className="mt-3"
            items={[
              d.oldestPressing && { label: "Oldest release", value: d.oldestPressing.year, sub: d.oldestPressing.title },
              live
                ? { label: "Artists", value: d.totalArtists, sub: "in your collection" }
                : { label: "Countries", value: d.countries.count, sub: d.countries.sample },
            ].filter(Boolean)}
          />
        </Panel>
        <Panel icon={Icon.heat} title="BPM Profile" extra={<Pill variant="purple">via Beatport · soon</Pill>}>
          <ColumnChart data={d.bpm} xKey="bpm" yKey="tracks" unit="tracks" height={200} highlightIndex={4} />
          <Insight>
            🎧 Sweet spot: <b>{d.bpmSweetSpot}</b> · most common key <b>{d.topKey}</b>
          </Insight>
        </Panel>
      </div>
    </div>
  );
}

export default DiscogsDashboard;
