import "./charts.scss";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Heatmap ημέρας × ώρας. data: 7 πίνακες των 24 τιμών (λεπτά), ημέρα 0 = Δευτέρα.
// cap: από αυτή την τιμή και πάνω το κελί είναι πλήρως πράσινο.
function HeatmapChart({ data, cap = 700, unit = "min" }) {
  return (
    <div className="heatmap">
      {data.map((row, d) => (
        <div className="heatmap__row" key={DAYS[d]}>
          <span className="heatmap__day">{DAYS[d]}</span>
          {row.map((v, h) => (
            <span
              key={h}
              className="heatmap__cell"
              title={`${DAYS[d]} ${String(h).padStart(2, "0")}:00 · ${v} ${unit}`}
              style={{ background: v ? `rgba(30, 215, 96, ${0.08 + Math.min(v / cap, 1) * 0.92})` : undefined }}
            />
          ))}
        </div>
      ))}
      <div className="heatmap__row heatmap__hours">
        <span className="heatmap__day" />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h}>{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</span>
        ))}
      </div>
    </div>
  );
}

export default HeatmapChart;
