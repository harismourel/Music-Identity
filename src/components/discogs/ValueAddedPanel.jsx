import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "../extras/Emoji";
import Source from "../extras/Source";
import { useSeeAll } from "../extras/useSeeAll";
import { artStyle } from "../ui/art";
import "./discogs.scss";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SYMBOL = { EUR: "€", USD: "$", GBP: "£" };

// Value Added per Month: πόσους δίσκους πρόσθεσες κάθε μήνα της χρονιάς και πόσο αξίζουν σήμερα.
// Ανοιχτή (See all): οι 5 πιο ακριβοί δίσκοι της συλλογής.
function ValueAddedPanel({ data, collectionValue }) {
  const { open, toggle } = useSeeAll();
  const cur = SYMBOL[data.currency] || `${data.currency} `;
  const money = (n) => `${cur}${Math.round(n).toLocaleString("en-US")}`;
  const max = Math.max(1, ...data.months.map((m) => m.value));
  const best = data.months.reduce((a, b) => (b.value > a.value ? b : a));
  const topTotal = data.top.reduce((s, t) => s + t.price, 0);
  const share = collectionValue ? Math.round((topTotal / collectionValue) * 100) : null;
  const running = data.status?.running;

  return (
    <Panel icon={<Emoji>💶</Emoji>} title="Value Added per Month" extra={<SeeAll expanded={open} onToggle={toggle} />}>
      <div className="x-kpis">
        <div className="x-kpi"><b>{money(data.total)}</b><span>added in {data.year}</span></div>
        <div className="x-kpi"><b>{data.records}</b><span>records</span></div>
        <div className="x-kpi"><b>{data.records ? money(data.total / data.records) : "—"}</b><span>avg per record</span></div>
      </div>

      <div className="va-chart">
        {data.months.map((m) => (
          <div key={m.month} className="va-col" title={`${MONTHS[m.month]}: ${m.records} records · ${money(m.value)}`}>
            {m.value > 0 && <em>{money(m.value)}</em>}
            <i className={m.value > 0 && m === best ? "is-top" : m.value ? "" : "is-empty"} style={{ height: `${Math.max(3, (m.value / max) * 120)}px` }} />
            <u>{m.records || ""}</u>
          </div>
        ))}
      </div>
      <div className="va-months">
        {MONTHS.map((m) => <span key={m}>{m[0]}</span>)}
      </div>

      {best.value > 0 && (
        <Insight>
          <b>{MONTHS[best.month]}</b> was your biggest month: {best.records} {best.records === 1 ? "record" : "records"} · ~{money(best.value)}
        </Insight>
      )}

      {open && data.top.length > 0 && (
        <>
          <div className="x-label">🏆 most valuable in your collection</div>
          {data.top.map((t, i) => (
            <div key={t.title + t.artist} className="va-top">
              <span>{i + 1}</span>
              <i style={artStyle(t.image, t.title)} />
              <div>
                {t.title}
                <small>
                  {[t.artist, t.format, t.year].filter(Boolean).join(" · ")}
                  {t.condition && <span className="va-cond">{t.condition}</span>}
                </small>
              </div>
              <b>{money(t.price)}</b>
            </div>
          ))}
          <Insight>
            Your top 5 are worth <b>{money(topTotal)}</b>
            {share != null && <> · {share}% of your collection value</>}
          </Insight>
        </>
      )}

      <Source>
        {data.suggested ? "suggested price for your condition" : "lowest listing on Discogs"}
        {" · number under each bar = records added"}
        {data.unpriced > 0 && ` · ${data.unpriced} without a price`}
        {running && ` · fetching prices ${data.status.done}/${data.status.total}…`}
        {!running && data.pending > 0 && ` · ${data.pending} prices pending`}
      </Source>
    </Panel>
  );
}

export default ValueAddedPanel;
