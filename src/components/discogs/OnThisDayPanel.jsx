import Panel from "../ui/Panel";
import Insight from "../ui/Insight";
import SeeAll from "../ui/SeeAll";
import Emoji from "../extras/Emoji";
import { useSeeAll } from "../extras/useSeeAll";
import { artStyle } from "../ui/art";
import "./discogs.scss";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SYMBOL = { EUR: "€", USD: "$", GBP: "£" };

const ago = (n) => (n === 1 ? "1 year ago" : `${n} years ago`);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Μια σειρά της λίστας: εξώφυλλο, τίτλος, καλλιτέχνης και η μέρα που προστέθηκε
function Record({ r }) {
  return (
    <div className="otd-rec">
      <i style={artStyle(r.image, r.title)} />
      <div>
        {r.title}
        <small>{[r.artist, r.format, r.year].filter(Boolean).join(" · ")}</small>
      </div>
      <span>{r.day}</span>
    </div>
  );
}

// Χρονολόγιο: μια τελεία ανά χρονιά, με τους δίσκους της από κάτω
function Timeline({ groups, hot, showAgo }) {
  return (
    <div className="otd-tl">
      {groups.map((g) => (
        <div key={g.year} className={`otd-year${hot ? " is-hot" : ""}`}>
          <div className="otd-year__head"><em>{g.year}</em>{showAgo && ` · ${ago(g.yearsAgo)}`}</div>
          {g.items.map((r) => <Record key={r.id} r={r} />)}
        </div>
      ))}
    </div>
  );
}

// On This Day: τι πρόσθεσες στη συλλογή σαν σήμερα τα προηγούμενα χρόνια.
// Αν δεν υπάρχει δίσκος εκείνη τη μέρα, δείχνει τον πιο κοντινό της ίδιας εβδομάδας.
function OnThisDayPanel({ data, currency = "EUR" }) {
  const { open, toggle } = useSeeAll();
  const money = (n) => `${SYMBOL[currency] || `${currency} `}${Math.round(n).toLocaleString("en-US")}`;
  const { hero, date } = data;
  const hasMore = data.sameDay.length > 0 || data.sameWeek.length > 0;

  const header = {
    icon: <Emoji>📅</Emoji>,
    title: "On This Day",
    extra: (
      <span className="otd-head">
        <span className="otd-date">{date.label}</span>
        {hasMore && <SeeAll expanded={open} onToggle={toggle} />}
      </span>
    ),
  };

  if (!hero) {
    return (
      <Panel {...header}>
        <div className="otd-empty">
          <span>📭</span>
          <p>Nothing added around <b>{date.label}</b> in past years</p>
        </div>
        {data.monthCount > 0 && (
          <Insight>
            But you added <b>{plural(data.monthCount, "record")}</b> in past {MONTHS[date.month]}s
          </Insight>
        )}
      </Panel>
    );
  }

  const details = [`added ${hero.addedOn}`, hero.condition, hero.price != null && `~${money(hero.price)} today`].filter(Boolean);
  const busiest = data.busiestMonth;

  return (
    <Panel {...header}>
      <div className={`otd-hero${hero.exact ? "" : " is-week"}`}>
        <div className="otd-hero__cover" style={artStyle(hero.image, hero.title)} />
        <div>
          <small>{hero.exact ? `${ago(hero.yearsAgo)} today` : `this week · ${ago(hero.yearsAgo)}`}</small>
          <b>{hero.title}</b>
          <span>{[hero.artist, hero.format, hero.year].filter(Boolean).join(" · ")}</span>
          <p>{details.join(" · ")}</p>
        </div>
      </div>

      {!open && (
        <div className="x-kpis otd-kpis">
          {hero.exact ? (
            <>
              <div className="x-kpi"><b>{data.dayCount}</b><span>added on {date.label}</span></div>
              <div className="x-kpi"><b>{data.dayYears}</b><span>different {data.dayYears === 1 ? "year" : "years"}</span></div>
              <div className="x-kpi"><b>{data.dayValue != null ? money(data.dayValue) : "—"}</b><span>worth today</span></div>
            </>
          ) : (
            <>
              <div className="x-kpi"><b>0</b><span>records on {date.label}</span></div>
              <div className="x-kpi"><b>{data.weekCount}</b><span>this week in past years</span></div>
              <div className="x-kpi"><b>{data.monthCount}</b><span>this month in past years</span></div>
            </>
          )}
        </div>
      )}

      {open && (
        <>
          {data.sameDay.length > 0 && (
            <>
              <div className="x-label">every {date.label} on your shelf</div>
              <Timeline groups={data.sameDay} hot showAgo />
            </>
          )}
          {data.sameWeek.length > 0 && (
            <>
              <div className="x-label">same week in past years</div>
              <Timeline groups={data.sameWeek} />
            </>
          )}
        </>
      )}

      {open && busiest && busiest.month === date.month ? (
        <Insight>
          {MONTHS[date.month]} is your <b>busiest month</b> for new records · {data.monthCount} added in past {MONTHS[date.month]}s
        </Insight>
      ) : hero.exact ? (
        <Insight>
          🎧 <b>Spin it tonight</b> · it&apos;s been {ago(hero.yearsAgo).replace(" ago", "")} since it joined your shelf
        </Insight>
      ) : (
        <Insight>
          Nothing on <b>{date.label}</b> yet · showing the closest one from this week
        </Insight>
      )}
    </Panel>
  );
}

export default OnThisDayPanel;
