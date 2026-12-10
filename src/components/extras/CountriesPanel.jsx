import Panel from "../ui/Panel";
import Pill from "../ui/Pill";
import Insight from "../ui/Insight";
import Emoji from "./Emoji";
import "./extras.scss";

// "GR" → 🇬🇷
const flag = (code) => String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));

function CountriesPanel({ countries, className }) {
  return (
    <Panel icon={<Emoji>✈️</Emoji>} title="Where You Listened" extra={<Pill variant="gray">all-time</Pill>} className={className}>
      {countries.map((c) => (
        <div key={c.code} className="country-row">
          <span>{flag(c.code)}</span>
          <div><b>{c.name}</b><small>{c.sub}</small></div>
          <em>{c.value}</em>
        </div>
      ))}
      <Insight>🌍 Your music came with you to <b>{countries.length} countries</b>.</Insight>
    </Panel>
  );
}

export default CountriesPanel;
