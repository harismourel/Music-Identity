import "./ui.scss";

// Πλέγμα 2x2 με μικρά στατιστικά: [{ label, value, sub, highlight, small }]
function MiniStats({ items, className = "" }) {
  return (
    <div className={`mini-stats ${className}`}>
      {items.map((it) => (
        <div className="mini-stats__item" key={it.label}>
          <div className="mini-stats__label">{it.label}</div>
          <div className={`mini-stats__value ${it.highlight ? "is-highlight" : ""} ${it.small ? "is-small" : ""}`}>{it.value}</div>
          {it.sub && <div className="mini-stats__sub">{it.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export default MiniStats;
