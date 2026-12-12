import { useState } from "react";
import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import Emoji from "../extras/Emoji";
import { artStyle } from "../ui/art";
import "./discogs.scss";

const TABS = [
  { id: "birthdays", label: "🎂 Birthdays" },
  { id: "oldest", label: "🕰️ Oldest" },
  { id: "popular", label: "🏆 Popular" },
];

// 48213 → "48.2k"
const short = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Μια σειρά: θέση, εξώφυλλο, τίτλος, καλλιτέχνης και το νούμερο της καρτέλας δεξιά
function Row({ n, r, sub, badge, tone }) {
  return (
    <div className="sit-row">
      <em>{n}</em>
      <i style={artStyle(r.image, r.title)} />
      <div>
        {r.title}
        <small>{sub}</small>
      </div>
      <span className={tone}>{badge}</span>
    </div>
  );
}

const details = (r, withYear = true) => [r.artist, r.format, withYear && r.year].filter(Boolean).join(" · ");

// Your Shelf In Time: η συλλογή σου στον χρόνο, σε τρεις καρτέλες
function ShelfInTimePanel({ data }) {
  const [tab, setTab] = useState("birthdays");
  if (!data) return null;
  const { birthdays, oldest, popular } = data;
  const status = popular.status || {};

  let body;
  let note;
  if (tab === "birthdays") {
    body = birthdays.items.map((r, i) => (
      <Row key={r.id} n={i + 1} r={r} sub={details(r)} badge={`🎂 ${r.age}`} tone="is-cake" />
    ));
    note = birthdays.count ? (
      <>
        <b>{plural(birthdays.count, "record")}</b> on your shelf {birthdays.count === 1 ? "has" : "have"} a round birthday in {data.year}
      </>
    ) : (
      <>No round birthdays on your shelf in {data.year}</>
    );
  } else if (tab === "oldest") {
    body = oldest.items.map((r, i) => <Row key={r.id} n={i + 1} r={r} sub={details(r, false)} badge={r.year} />);
    note = oldest.items.length ? (
      <>
        Your oldest record is <b>{plural(oldest.oldestAge, "year")} old</b> · average year on your shelf: <b>{oldest.averageYear}</b>
      </>
    ) : (
      <>No release years in your collection yet</>
    );
  } else {
    const counting = status.running || status.waiting;
    body = popular.items.map((r, i) => (
      <Row key={r.id} n={i + 1} r={r} sub={details(r)} badge={`${short(r.have)} have`} tone="is-gold" />
    ));
    if (counting && !popular.items.length) {
      body = (
        <div className="sit-wait">
          <span className="sit-wait__spin" />
          {status.running ? `Counting collectors on Discogs… ${status.done}/${status.total}` : "Waiting for prices to finish, then counting collectors…"}
        </div>
      );
    }
    note = counting ? (
      <>Counting collectors on Discogs{status.running ? ` · ${status.done}/${status.total}` : ""} · the list fills in as it goes</>
    ) : (
      <>🏆 Most owned by collectors on Discogs · <b>not sales</b>, but close</>
    );
  }

  return (
    <Panel icon={<Emoji>🎂</Emoji>} title="Your Shelf In Time" extra={plural(data.total, "record")}>
      <div className="sit-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "is-on" : ""} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="sit-list">{body}</div>
      <Insight>
        {data.sample && "Sample · "}
        {note}
      </Insight>
    </Panel>
  );
}

export default ShelfInTimePanel;
