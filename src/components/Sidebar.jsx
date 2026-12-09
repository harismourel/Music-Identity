import "./Sidebar.scss";
import { tabInfo } from "../constants/tabInfo";

const BRAND_BARS = [18, 30, 40, 26, 44, 32, 20];

// Διακοσμητικά κύματα για την κάρτα "Music is a journey"
function JourneyWaves() {
  const w = 220, h = 120, count = 28;
  return (
    <svg viewBox="0 0 220 170" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const o = i * (h / count) * 0.35;
        return (
          <path
            key={i}
            d={`M0,${h * 0.75 + o} C${w * 0.3},${h * 0.95 + o} ${w * 0.45},${h * 0.1 + o} ${w * 0.7},${h * 0.3 + o} S${w},${h * 0.2 + o} ${w},${h * 0.1 + o}`}
            fill="none"
            stroke="#1ed760"
            strokeOpacity={0.9 * (1 - i / count)}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}

function Sidebar({ activeTab, setActiveTab }) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__bars">
          {BRAND_BARS.map((h, i) => (
            <span key={i} style={{ height: h }} />
          ))}
        </div>
        <div className="sidebar__brand-text">
          MY MUSIC
          <br />
          DASHBOARD
        </div>
      </div>

      <nav className="sidebar__nav">
        {Object.entries(tabInfo).map(([key, tab]) => (
          <button
            key={key}
            type="button"
            className={`sidebar__item ${activeTab === key ? "is-active" : ""}`}
            onClick={() => setActiveTab(key)}
          >
            <span className="sidebar__icon">
              <tab.NavIcon />
            </span>
            <span className="sidebar__label">{tab.label}</span>
            {tab.badge && <span className="sidebar__badge">{tab.badge}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar__journey">
        <JourneyWaves />
        <p>
          Music is
          <br />a journey...
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
