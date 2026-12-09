import { useState } from "react";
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
import ListeningOverTimeChart from "../components/charts/ListeningOverTimeChart";
import MusicDnaRadarChart from "../components/charts/MusicDnaRadarChart";
import DonutChart from "../components/charts/DonutChart";
import HeatmapChart from "../components/charts/HeatmapChart";
import TopListPanel from "../components/spotify/TopListPanel";
import SpotifyBottomPlayer from "../components/top-tracks/SpotifyBottomPlayer";
import { spotifyByYear } from "../data/spotifyMock";

function SpotifyDashboard({ year }) {
  const d = spotifyByYear[year];
  const [activeTrack, setActiveTrack] = useState(null);

  if (!d) return <Panel title={`No data for ${year}`} />;

  const { kpis } = d;
  const playTrack = (track) => setActiveTrack((cur) => (cur?.id === track.id ? null : track));

  return (
    <div className="spotify-dashboard">
      {/* KPI */}
      <div className="dash-grid dash-grid--4">
        <StatCard
          icon={Icon.note}
          label="Top Track"
          value={`${kpis.topTrack.artist} - ${kpis.topTrack.name}`}
          sub={`${kpis.topTrack.plays} plays`}
          cover={kpis.topTrack.name}
          action="play"
          onAction={() => playTrack(d.topTracks[0])}
        />
        <StatCard
          icon={Icon.person}
          label="Top Artist"
          value={kpis.topArtist.name}
          sub={`${kpis.topArtist.hours} hours · #${kpis.topArtist.rank} of ${kpis.topArtist.totalArtists.toLocaleString()} artists`}
          cover={kpis.topArtist.name}
          action="arrow"
        />
        <StatCard
          icon={Icon.clock}
          label="Minutes Played"
          value={kpis.minutes.total.toLocaleString()}
          change={{ value: `${kpis.minutes.changePct}%`, note: `vs ${year - 1}` }}
          chart={<Sparkline values={d.monthly.map((m) => m.minutes)} />}
        />
        <StatCard
          icon={Icon.star}
          label="Top Genre"
          value={kpis.topGenre.name}
          size="sm"
          sub={`${kpis.topGenre.sharePct}% of your listening`}
          chart={<MiniBars values={[10, 18, 14, 24, 20, 30, 26, 36]} />}
        />
      </div>

      {/* Γραφήματα */}
      <div className="dash-grid dash-grid--wide">
        <Panel icon={Icon.bars} title="Listening Activity" extra="minutes / month">
          <ListeningOverTimeChart data={d.monthly} height={300} />
        </Panel>
        <Panel icon={Icon.dna} title="Your Listening DNA">
          <MusicDnaRadarChart data={d.dna} />
        </Panel>
        <Panel icon={Icon.genre} title="Genre Distribution">
          <DonutChart data={d.genres} centerTitle={year} centerSub={`${d.totalGenres} genres`} />
          <Insight>
            Genres from your <b>playlists</b> + Spotify API
          </Insight>
        </Panel>
      </div>

      {/* Πότε ακούς / obsessions / skipped */}
      <div className="dash-grid dash-grid--wide">
        <Panel icon={Icon.heat} title="When You Listen" extra="hour × weekday">
          <HeatmapChart data={d.heatmap} />
          <Insight>
            🚇 <b>Commuter:</b> {d.commuterPct}% of your listening happens 07–10 &amp; 17–20
          </Insight>
        </Panel>
        <Panel icon={Icon.fire} title="Obsessions" extra="plays in 7 days">
          <RankList
            items={d.obsessions.map((o) => ({
              name: o.name,
              sub: `${o.artist} · ${o.date}`,
              value: <span className="text-orange-strong">{o.plays}×</span>,
            }))}
          />
        </Panel>
        <Panel icon={Icon.skip} title="Always Skipped" extra="skip rate">
          <RankList
            items={d.skipped.map((s) => ({
              name: s.name,
              sub: `${s.artist} · ${s.starts} starts`,
              value: <span className="text-red-strong">{s.skipPct}%</span>,
            }))}
          />
        </Panel>
      </div>

      {/* Top 10 */}
      <div className="dash-grid dash-grid--lists">
        <TopListPanel
          icon={Icon.list}
          title="Top 10 Tracks"
          items={d.topTracks.map((t) => ({
            key: t.id,
            name: `${t.artist} - ${t.name}`,
            value: `${t.plays} plays`,
            image: t.image,
            onClick: () => playTrack(t),
            active: activeTrack?.id === t.id,
          }))}
        />
        <TopListPanel
          icon={Icon.personGreen}
          title="Top 10 Artists"
          items={d.topArtists.map((a) => ({ name: a.name, value: `${a.hours} h`, image: a.image, round: true }))}
        />
        <TopListPanel
          icon={Icon.disc}
          title="Top 10 Albums"
          items={d.topAlbums.map((a) => ({ key: a.name + a.artist, name: a.name, sub: a.artist, image: a.image }))}
        />
        <Panel icon={Icon.trophy} title={`Records ${year}`}>
          <MiniStats items={d.records} />
        </Panel>
      </div>

      {/* Wrapped / podcasts / inferences */}
      <div className="dash-grid dash-grid--3">
        {d.wrapped && (
          <Panel icon={Icon.star} title={`Spotify Wrapped ${year}`} extra={<Pill>official</Pill>}>
            <MiniStats
              items={[
                { label: "Listening age", value: d.wrapped.listeningAge },
                { label: "Club", value: d.wrapped.club, sub: `Role: ${d.wrapped.role}`, small: true },
                { label: "Genres explored", value: d.wrapped.genresExplored },
                { label: "Top fan of top artist", value: `Top ${d.wrapped.topFanPct}%` },
              ]}
            />
          </Panel>
        )}
        <Panel icon={Icon.mic} title="Podcasts">
          <BarList items={d.podcasts.shows.map((s) => ({ label: s.name, value: s.hours, display: `${s.hours} h` }))} />
          <div className="text-muted-soft">{d.podcasts.totalHoursAllTime} hours of podcasts all-time</div>
        </Panel>
        <Panel icon={Icon.eye} title="What Spotify Thinks You Are">
          <div className="pills">
            {d.inferences.highlighted.map((t) => (
              <Pill key={t} variant="purple">{t}</Pill>
            ))}
            {d.inferences.other.map((t) => (
              <Pill key={t} variant="gray">{t}</Pill>
            ))}
          </div>
          <Insight>
            Based on your Spotify <b>ad profile</b> (Inferences.json)
          </Insight>
        </Panel>
      </div>

      {activeTrack && <SpotifyBottomPlayer track={activeTrack} onClose={() => setActiveTrack(null)} />}
    </div>
  );
}

export default SpotifyDashboard;
