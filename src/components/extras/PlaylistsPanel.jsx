import Panel from "../ui/Panel";
import Pill from "../ui/Pill";
import BarList from "../ui/BarList";
import Insight from "../ui/Insight";
import Emoji from "./Emoji";
import "./extras.scss";

function PlaylistsPanel({ data, className }) {
  return (
    <Panel
      icon={<Emoji>📂</Emoji>}
      title="Your Playlists"
      extra={<Pill variant="gray">{data.total} playlists · {data.songs.toLocaleString()} songs</Pill>}
      className={className}
    >
      <BarList items={data.top.map((p) => ({ label: p.name, value: p.count, display: p.count }))} />
      <Insight>Your playlists are named by <b>genre</b>, so the dashboard can use them for your real genres.</Insight>
    </Panel>
  );
}

export default PlaylistsPanel;
