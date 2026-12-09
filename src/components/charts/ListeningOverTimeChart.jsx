import { useId } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { GREEN, axisTick, tooltipProps, compactNumber } from "./chartTheme";

// Γράφημα περιοχής με πράσινο gradient (π.χ. λεπτά ανά μήνα)
function ListeningOverTimeChart({ data, xKey = "month", yKey = "minutes", unit = "min", height = 240 }) {
  const id = useId().replace(/:/g, "");
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
          <defs>
            <linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={GREEN} stopOpacity={0.55} />
              <stop offset="1" stopColor={GREEN} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="#2a3441" />
          <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={{ stroke: "#3a4552" }} tickMargin={10} />
          <YAxis tick={axisTick} tickLine={false} axisLine={{ stroke: "#3a4552" }} tickFormatter={compactNumber} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${v.toLocaleString()} ${unit}`, ""]} separator="" />
          <Area
            type="monotone"
            dataKey={yKey}
            stroke={GREEN}
            strokeWidth={2.5}
            fill={`url(#area-${id})`}
            dot={{ r: 4, fill: GREEN, strokeWidth: 0 }}
            activeDot={{ r: 6, fill: GREEN, stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ListeningOverTimeChart;
