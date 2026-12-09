// Κοινές ρυθμίσεις για όλα τα Recharts γραφήματα
export const GREEN = "#1ed760";
export const PURPLE = "#a78bfa";

export const PALETTE = ["#1ed760", "#8b5cf6", "#f5d547", "#3b9eff", "#f97316", "#34d399", "#f472b6", "#22d3ee"];

export const axisTick = { fill: "#e5e9ee", fontSize: 12 };

export const tooltipProps = {
  contentStyle: {
    background: "rgba(14, 19, 25, 0.95)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 10,
    color: "#fff",
  },
  labelStyle: { color: "#9aa5b1" },
  itemStyle: { color: "#fff" },
  cursor: { fill: "rgba(255,255,255,0.04)", stroke: "rgba(255,255,255,0.15)" },
};

export const compactNumber = (v) => (v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : v);
