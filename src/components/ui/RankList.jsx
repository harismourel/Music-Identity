import { artStyle } from "./art";
import "./ui.scss";

// Λίστα με αρίθμηση, εικόνα, όνομα/υπότιτλο και τιμή δεξιά.
// items: [{ key, name, sub, value, image, round, rank, onClick, active }]
function RankList({ items, showThumb = true }) {
  return (
    <ol className="rank-list">
      {items.map((it, i) => {
        const Row = it.onClick ? "button" : "div";
        return (
          <li key={it.key ?? `${it.name}-${i}`}>
            <Row
              type={it.onClick ? "button" : undefined}
              className={`rank-list__row ${it.onClick ? "is-clickable" : ""} ${it.active ? "is-active" : ""}`}
              onClick={it.onClick}
            >
              <span className="rank-list__rank">{it.rank ?? i + 1}</span>
              {showThumb && (
                <span className={`rank-list__thumb ${it.round ? "is-round" : ""}`} style={artStyle(it.image, it.name)} />
              )}
              <span className="rank-list__name">
                {it.name}
                {it.sub && <small>{it.sub}</small>}
              </span>
              {it.value != null && <span className="rank-list__value">{it.value}</span>}
            </Row>
          </li>
        );
      })}
    </ol>
  );
}

export default RankList;
