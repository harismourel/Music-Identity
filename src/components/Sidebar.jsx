import { useEffect, useState } from "react";
import "./Sidebar.scss";
import { tabInfo } from "../constants/tabInfo";
import { MONTHLY_QUOTES } from "../constants/monthlyQuotes";
import { athensMonth } from "../data/years";

const BRAND_BARS = [18, 30, 40, 26, 44, 32, 20];

// Διακοσμητικά κύματα για την κάρτα "Music is a journey".
// Η κυματομορφή αλλάζει σχήμα αργά και ομαλά (3 σχήματα σε κύκλο 14 s).
const WAVE_W = 220, WAVE_H = 120, WAVE_COUNT = 28;
// [αρχή, λαβή 1, λαβή 2, κορυφή, λαβή 3, τέλος]: ύψη ως ποσοστό του WAVE_H
const WAVE_SHAPES = [
  [0.75, 0.95, 0.1, 0.3, 0.2, 0.1],
  [0.6, 1.05, 0.25, 0.15, 0.35, 0.22],
  [0.85, 0.8, 0.0, 0.4, 0.1, 0.0],
];
const SPLINE = "0.45 0 0.55 1"; // ease-in-out σε κάθε βήμα

function wavePath([a, b, c, d, e, f], o) {
  const w = WAVE_W, h = WAVE_H;
  return `M0,${h * a + o} C${w * 0.3},${h * b + o} ${w * 0.45},${h * c + o} ${w * 0.7},${h * d + o} S${w},${h * e + o} ${w},${h * f + o}`;
}

function JourneyWaves() {
  const [still] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
  return (
    <svg viewBox="0 0 220 170" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: WAVE_COUNT }, (_, i) => {
        const o = i * (WAVE_H / WAVE_COUNT) * 0.35;
        const frames = [...WAVE_SHAPES, WAVE_SHAPES[0]].map((shape) => wavePath(shape, o));
        return (
          <path
            key={i}
            d={frames[0]}
            fill="none"
            stroke="#1ed760"
            strokeOpacity={0.9 * (1 - i / WAVE_COUNT)}
            strokeWidth="1"
          >
            {!still && (
              <animate
                attributeName="d"
                dur="14s"
                begin={`${-i * 0.06}s`}
                repeatCount="indefinite"
                values={frames.join(";")}
                keyTimes="0;0.333;0.667;1"
                calcMode="spline"
                keySplines={[SPLINE, SPLINE, SPLINE].join(";")}
              />
            )}
          </path>
        );
      })}
    </svg>
  );
}

// Η ατάκα του μήνα· ελέγχει κάθε ώρα, για να αλλάξει την 1η του μήνα ακόμα κι αν η σελίδα μείνει ανοιχτή
function useMonthlyQuote() {
  const [month, setMonth] = useState(athensMonth);
  useEffect(() => {
    const timer = setInterval(() => setMonth(athensMonth()), 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  return MONTHLY_QUOTES[month - 1];
}

function Sidebar({ activeTab, setActiveTab }) {
  const quote = useMonthlyQuote();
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
          {quote.text}
          {quote.by && <small>— {quote.by}</small>}
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
