import { useId } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from "recharts";
import { PURPLE, axisTick, tooltipProps, compactNumber } from "./chartTheme";

// Κάθετες μπάρες με πράσινο gradient. Η μπάρα στο highlightIndex βγαίνει μωβ.
function ColumnChart({ data, xKey, yKey, unit = "", height = 220, highlightIndex = -1 }) {
  const id = useId().replace(/:/g, "");
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: -10 }} barCategoryGap="30%">
          <defs>
            <linearGradient id={`col-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1ed760" />
              <stop offset="1" stopColor="#0f7a37" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#1f2833" />
          <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={{ stroke: "#3a4552" }} tickMargin={8} />
          <YAxis tick={axisTick} tickLine={false} axisLine={{ stroke: "#3a4552" }} tickFormatter={compactNumber} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${v.toLocaleString()} ${unit}`, ""]} separator="" />
          <Bar dataKey={yKey} radius={[4, 4, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === highlightIndex ? PURPLE : `url(#col-${id})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ColumnChart;
