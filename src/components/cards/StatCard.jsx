import { artStyle } from "../ui/art";
import { Icon } from "../ui/cardIcons";
import "./StatCard.scss";

/**
 * Κάρτα KPI στην πάνω σειρά.
 * - Με `cover` (όνομα για placeholder ή { image, seed }) εμφανίζει εξώφυλλο αριστερά.
 * - `change`: { value: "2%", note: "vs 2024" } για το πράσινο ↑.
 * - `chart`: μικρό γράφημα κάτω δεξιά (Sparkline / MiniBars).
 * - `action`: "play" | "arrow" για το στρογγυλό κουμπί κάτω δεξιά.
 */
function StatCard({ icon, label, value, sub, change, cover, chart, action, onAction, size = "lg" }) {
  const body = (
    <div className="stat-card__body">
      <div className="stat-card__label">
        {icon}
        <span>{label}</span>
      </div>
      <div className={`stat-card__value stat-card__value--${cover ? "md" : size}`}>{value}</div>
      {change && (
        <div className={`stat-card__change${String(change.value).startsWith("-") ? " is-down" : ""}`}>
          {String(change.value).startsWith("-") ? `↓ ${String(change.value).slice(1)}` : `↑ ${change.value}`} {change.note && <span>{change.note}</span>}
        </div>
      )}
      {sub && <div className="stat-card__sub">{sub}</div>}
    </div>
  );

  return (
    <div className="stat-card">
      {cover ? (
        <div className="stat-card__with-cover">
          <div className="stat-card__cover" style={artStyle(cover.image, cover.seed ?? cover)} />
          {body}
        </div>
      ) : (
        body
      )}

      {chart && <div className="stat-card__chart">{chart}</div>}

      {action && (
        <button type="button" className="stat-card__action" onClick={onAction} aria-label={action}>
          {action === "play" ? Icon.playSmall : Icon.arrowRight}
        </button>
      )}
    </div>
  );
}

export default StatCard;
