import StatCard from "../components/cards/StatCard";
import Panel from "../components/ui/Panel";
import RankList from "../components/ui/RankList";
import BarList from "../components/ui/BarList";
import MiniStats from "../components/ui/MiniStats";
import Insight from "../components/ui/Insight";
import { Icon } from "../components/ui/cardIcons";
import Sparkline from "../components/charts/Sparkline";
import MiniBars from "../components/charts/MiniBars";
import ColumnChart from "../components/charts/ColumnChart";
import DonutChart from "../components/charts/DonutChart";
import { useDiscogs } from "../data/useDiscogs";
import StreamedVsOwnedPanel from "../components/discogs/StreamedVsOwnedPanel";
import ValueAddedPanel from "../components/discogs/ValueAddedPanel";
import OnThisDayPanel from "../components/discogs/OnThisDayPanel";

const Loader = () => <span className="discogs-loader" />;

function DiscogsDashboard() {
  const { data: d, live, loading, error, refresh } = useDiscogs();
  // Most Valuable: ο πιο ακριβός δίσκος, από τις ίδιες τιμές με το Value Added
  const va = d.valueAdded;
  const mv = va?.top?.[0];
  const symbol = { EUR: "€", USD: "$", GBP: "£" }[va?.currency] || "€";
  const fetchingPrices = va?.status?.running;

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
        {mv ? (
          <StatCard
            icon={Icon.trophy}
            label="Most Valuable"
            value={`${mv.artist} - ${mv.title}`}
            sub={[mv.format, mv.year, mv.condition, `${symbol}${Math.round(mv.price).toLocaleString("en-US")}`].filter(Boolean).join(" · ")}
            cover={{ image: mv.image, seed: mv.title }}
          />
        ) : (
          <StatCard
            icon={Icon.trophy}
            label="Most Valuable"
            value={loading || fetchingPrices ? <Loader /> : "—"}
            sub={fetchingPrices ? `fetching prices ${va.status.done}/${va.status.total}…` : "no prices from Discogs yet"}
          />
        )}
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
        <StreamedVsOwnedPanel data={d.streamedVsOwned} />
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
        <OnThisDayPanel data={d.onThisDay} currency={va?.currency} />
      </div>

      {/* Labels / formats / αξία ανά μήνα */}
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
        <ValueAddedPanel data={d.valueAdded} collectionValue={d.value?.median} />
      </div>
    </div>
  );
}

export default DiscogsDashboard;
