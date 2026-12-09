import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import { GREEN } from "./chartTheme";

// Ετικέτα άξονα: όνομα + τιμή σε πράσινο από κάτω
function AxisLabel({ x, y, cx, payload, data }) {
  const item = data.find((d) => d.metric === payload.value);
  const anchor = Math.abs(x - cx) < 10 ? "middle" : x > cx ? "start" : "end";
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={13}>
      <tspan x={x} dy={y < 100 ? -8 : 4} fill="#e5e9ee">{payload.value}</tspan>
      {item?.label && (
        <tspan x={x} dy={15} fill={GREEN} fontWeight={700}>{item.label}</tspan>
      )}
    </text>
  );
}

// data: [{ metric, value (0-100), label }]
function MusicDnaRadarChart({ data, height = 260 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="62%">
          <PolarGrid stroke="#3a4552" />
          <PolarAngleAxis dataKey="metric" tick={(props) => <AxisLabel {...props} data={data} />} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="value"
            stroke={GREEN}
            fill="rgba(30, 215, 96, 0.45)"
            strokeWidth={2.5}
            fillOpacity={1}
            dot={{ r: 4.5, fill: "#fff", stroke: GREEN, strokeWidth: 2 }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default MusicDnaRadarChart;
