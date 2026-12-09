import "./ui.scss";

// Οριζόντιες μπάρες: [{ label, value, display }]
function BarList({ items, variant = "green" }) {
  const max = Math.max(...items.map((i) => i.value));
  return (
    <div className="bar-list">
      {items.map((it) => (
        <div className="bar-list__row" key={it.label}>
          <span className="bar-list__label">{it.label}</span>
          <span className="bar-list__track">
            <span className={`bar-list__fill bar-list__fill--${variant}`} style={{ width: `${(it.value / max) * 100}%` }} />
          </span>
          <span className="bar-list__num">{it.display ?? it.value}</span>
        </div>
      ))}
    </div>
  );
}

export default BarList;
