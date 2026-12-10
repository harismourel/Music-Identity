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
import InferencesPanel from "../components/spotify/InferencesPanel";
import {
  useSpotify,
  useSpotifyYear,
  useSpotifyInferences,
  useSpotifyExtras,
  mergeYear,
  timeAgo,
  SPOTIFY_LOGIN_URL,
} from "../data/useSpotify";
import WrappedSlider from "../components/spotify/WrappedSlider";
import { NowPlaying, Equalizer } from "../components/spotify/NowPlaying";
import DaylistsPanel from "../components/extras/DaylistsPanel";
import GearPanel from "../components/extras/GearPanel";
import LikesPanel from "../components/extras/LikesPanel";
import SuperfanPanel from "../components/extras/SuperfanPanel";
import SoundCapsulePanel from "../components/extras/SoundCapsulePanel";
import SeasonsPanels from "../components/spotify/SeasonsPanel";
import TodayPanel from "../components/spotify/TodayPanel";

// Η γραμμή κάτω από τον τίτλο στη live χρονιά: λέει από πού έρχονται τα δεδομένα
function LiveStatus({ spotify, stats, onSync }) {
  const { status, live, refresh } = spotify;
  const statsNote = stats?.computed
    ? ` · stats: export until ${stats.computed.exportUntil || "—"} + ${stats.computed.recordedPlays.toLocaleString()} new plays`
    : " · stats: sample (put your export in data/spotify-export/)";
  if (status === "live") {
    return (
      <div className="data-status is-live">
        <span className="live-dot" /> Live from Spotify · last sync <b>{timeAgo(live.lastSync)}</b>
        {statsNote}
        <button type="button" className="data-status__refresh" onClick={onSync}>↻ Sync now</button>
      </div>
    );
  }
  if (status === "not-connected") {
    return (
      <div className="data-status">
        Sample data · Spotify is not connected{" "}
        <a className="data-status__refresh" href={SPOTIFY_LOGIN_URL} target="_blank" rel="noreferrer">Connect Spotify</a>
        <button type="button" className="data-status__refresh" onClick={refresh}>↻ I&apos;m connected</button>
      </div>
    );
  }
  if (status === "not-configured") {
    return <div className="data-status">Sample data · add <b>SPOTIFY_CLIENT_ID</b> and <b>SPOTIFY_CLIENT_SECRET</b> to .env and restart the server</div>;
  }
  if (status === "offline") {
    return <div className="data-status">Sample data · start the server with <b>npm run server</b> to go live</div>;
  }
  return <div className="data-status">Connecting to Spotify…</div>;
}

// Η γραμμή κάτω από τον τίτλο στις παλιές χρονιές
function ExportStatus({ year, stats }) {
  if (!stats?.computed) {
    return <div className="data-status">📦 Sample data · put your Spotify export in data/spotify-export/ and run npm run server</div>;
  }
  return (
    <div className="data-status">
      📦 From your Spotify export · <b>{stats.computed.plays.toLocaleString()}</b> plays in {year}
      {stats.wrapped ? " · Wrapped included" : ""}
    </div>
  );
}

function SpotifyDashboard({ year }) {
  const sample = spotifyByYear[year];
  const [activeTrack, setActiveTrack] = useState(null);
  const [syncKey, setSyncKey] = useState(0);
  // Now Playing κ.λπ. μόνο στη live χρονιά· τα στατιστικά κάθε χρονιάς έρχονται από το export
  const liveYear = sample?.source?.type === "live";
  const spotify = useSpotify(liveYear);
  const stats = useSpotifyYear(year, true, syncKey, liveYear);
  const inferences = useSpotifyInferences(syncKey);
  const extras = useSpotifyExtras(syncKey);
  const d = sample && mergeYear(sample, stats);
  const syncNow = () => {
    spotify.refresh();
    setSyncKey((k) => k + 1);
  };

  if (!d) return <Panel title={`No data for ${year}`} />;

  const { kpis, source } = d;
  const isLive = source?.type === "live";
  // κάρτες που βγαίνουν μόνο από το export: στη live χρονιά δείχνουν μέχρι το τελευταίο export
  const exportTag = isLive ? <Pill variant="gray">export · until {source.exportUntil}</Pill> : null;
  const exportClass = isLive ? "panel--export" : "";
  // Κάρτες από τα logs / account data: μόνο στη χρονιά του export (π.χ. 2026)
  const fromLogs = extras?.year === year ? extras.recent : null;
  const logsRow = fromLogs ? [fromLogs.daylists, fromLogs.capsule, fromLogs.likes].filter(Boolean).length : 0;
  const playTrack = (track) => setActiveTrack((cur) => (cur?.id === track.id ? null : track));

  // Live από το Spotify όταν είμαστε συνδεδεμένοι, αλλιώς τα sample του spotifyMock
  const connected = isLive && spotify.status === "live";
  const nowTrack = connected && spotify.now ? spotify.now : d.live?.nowPlaying;
  const recent = connected
    ? spotify.live.recent.slice(0, 5).map((t) => ({ key: t.playedAt, name: t.name, sub: t.artist, image: t.image, value: timeAgo(t.playedAt) }))
    : d.live?.recent.map((t, i) => ({ key: i, name: t.name, sub: t.artist, value: t.ago }));
  const onRepeat = connected
    ? spotify.live.onRepeat.slice(0, 5).map((t, i) => ({ key: t.id, rank: i + 1, name: t.name, sub: t.artist, image: t.image }))
    : d.live?.onRepeat.map((t, i) => ({ key: i, rank: i + 1, name: t.name, sub: t.artist }));

  return (
    <div className="spotify-dashboard">
      {isLive ? (
        <LiveStatus spotify={spotify} stats={stats} onSync={syncNow} />
      ) : (
        <ExportStatus year={year} stats={stats} />
      )}

      {isLive && (
        <div className="dash-grid dash-grid--live">
          <NowPlaying track={nowTrack} status={nowTrack.status} />
          <Panel icon={Icon.clock} title="Recently Played" extra={connected ? "live" : "sample"}>
            <RankList items={recent.map((r) => ({ ...r, value: <span className="text-muted-soft">{r.value}</span> }))} />
          </Panel>
          <Panel icon={Icon.fire} title="On Repeat" extra="last 4 weeks">
            <RankList items={onRepeat} />
          </Panel>
        </div>
      )}

      {/* KPI */}
      <div className="dash-grid dash-grid--4">
        <StatCard
          icon={Icon.note}
          label="Top Track"
          value={`${kpis.topTrack.artist} - ${kpis.topTrack.name}`}
          sub={`${kpis.topTrack.plays} plays${isLive ? " · so far" : ""}`}
          cover={{ image: kpis.topTrack.image, seed: kpis.topTrack.name }}
          action="play"
          onAction={() => playTrack(d.topTracks[0])}
        />
        <StatCard
          icon={Icon.person}
          label="Top Artist"
          value={kpis.topArtist.name}
          sub={`${kpis.topArtist.hours} hours · #${kpis.topArtist.rank} of ${kpis.topArtist.totalArtists.toLocaleString()} artists`}
          cover={{ image: kpis.topArtist.image, seed: kpis.topArtist.name }}
          action="arrow"
        />
        <StatCard
          icon={Icon.clock}
          label={isLive ? "Minutes Played · est." : "Minutes Played"}
          value={kpis.minutes.total.toLocaleString()}
          change={kpis.minutes.changePct == null ? null : { value: `${kpis.minutes.changePct}%`, note: isLive ? `vs same date ${year - 1}` : `vs ${year - 1}` }}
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

      {/* Εποχές της χρονιάς (2 κάρτες) + σήμερα (μόνο στη live χρονιά) */}
      {d.seasons?.some((s) => s.tracks.length) && (
        <div className={`dash-grid dash-grid--${d.today ? 3 : 2}`}>
          <SeasonsPanels seasons={d.seasons} />
          {d.today && <TodayPanel today={d.today} connected={connected} />}
        </div>
      )}

      {/* Γραφήματα */}
      <div className="dash-grid dash-grid--wide">
        <Panel icon={Icon.bars} title="Listening Activity" extra={isLive ? <span className="live-tag"><Equalizer />updating</span> : "minutes / month"}>
          <ListeningOverTimeChart data={d.monthly} height={300} />
        </Panel>
        <Panel icon={Icon.dna} title="Your Listening DNA">
          <MusicDnaRadarChart data={d.dna} />
        </Panel>
        <Panel icon={Icon.genre} title="Genre Distribution">
          <DonutChart data={d.genres} centerTitle={year} centerSub={`${d.totalGenres} genres`} />
          <Insight>
            {d.genresLive ? (
              <>Genres from <b>Spotify API</b> · approximate</>
            ) : (
              <>Sample genres · connect Spotify for your real ones</>
            )}
          </Insight>
        </Panel>
      </div>

      {/* Πότε ακούς / obsessions / skipped */}
      <div className="dash-grid dash-grid--wide">
        <Panel icon={Icon.heat} title="When You Listen" extra={isLive ? <span className="live-tag"><span className="live-dot" />live</span> : "hour × weekday"}>
          <HeatmapChart data={d.heatmap} />
          <Insight>
            🚇 <b>Commuter:</b> {d.commuterPct}% of your listening happens 07–10 &amp; 17–20
          </Insight>
        </Panel>
        {fromLogs?.gear ? (
          <GearPanel data={fromLogs.gear} className={exportClass} />
        ) : (
          <Panel icon={Icon.fire} title="Obsessions" extra="plays in 7 days">
          <RankList
            items={d.obsessions.map((o) => ({
              name: o.name,
              sub: `${o.artist} · ${o.date}`,
              value: <span className="text-orange-strong">{o.plays}×</span>,
            }))}
          />
        </Panel>
        )}
        {fromLogs?.superfan ? (
          <SuperfanPanel data={fromLogs.superfan} className={exportClass} />
        ) : (
          <Panel icon={Icon.skip} title="Always Skipped" extra={exportTag || "skip rate"} className={exportClass}>
          <RankList
            items={d.skipped.map((s) => ({
              name: s.name,
              sub: `${s.artist} · ${s.starts} starts`,
              value: <span className="text-red-strong">{s.skipPct}%</span>,
            }))}
          />
        </Panel>
        )}
      </div>

      {/* Μόνο στη live χρονιά: από τα logs / account data του export */}
      {logsRow > 0 && (
        <div className={`dash-grid dash-grid--${logsRow === 3 ? 3 : 2}`}>
          {fromLogs.daylists && <DaylistsPanel data={fromLogs.daylists} className={exportClass} />}
          {fromLogs.capsule && <SoundCapsulePanel data={fromLogs.capsule} className={exportClass} />}
          {fromLogs.likes && <LikesPanel data={fromLogs.likes} className={exportClass} />}
        </div>
      )}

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
        {!d.wrapped && (
          <Panel icon={Icon.star} title={`Spotify Wrapped ${year}`} extra={<Pill variant="gray">not yet</Pill>} className="panel--export">
            <div className="wrapped-soon">
              <div className="wrapped-soon__big">🎁</div>
              <div>Your official Wrapped {year} arrives with your <b>next Spotify export</b>.</div>
              <div className="text-muted-soft">Request it from Spotify → Privacy → Download your data</div>
            </div>
          </Panel>
        )}
        {d.wrapped && <WrappedSlider year={year} w={d.wrapped} />}
        <Panel icon={Icon.mic} title="Podcasts" extra={exportTag} className={exportClass}>
          {d.podcasts.shows.length ? (
            <BarList items={d.podcasts.shows.map((s) => ({ label: s.name, value: s.hours, display: `${s.hours} h` }))} />
          ) : (
            <div className="text-muted-soft">No podcasts in {year}.</div>
          )}
          <div className="text-muted-soft">
            {d.podcasts.totalHours != null && <>{d.podcasts.totalHours} h in {year} · </>}
            {d.podcasts.totalHoursAllTime} hours of podcasts all-time
          </div>
        </Panel>
        <InferencesPanel live={inferences} sample={d.inferences} asOf={isLive ? source.exportUntil : null} className={exportClass} />
      </div>

      {activeTrack && <SpotifyBottomPlayer track={activeTrack} onClose={() => setActiveTrack(null)} />}
    </div>
  );
}

export default SpotifyDashboard;
