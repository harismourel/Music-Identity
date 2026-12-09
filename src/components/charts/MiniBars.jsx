import { useId } from "react";
import { BarChart, Bar, Cell } from "recharts";

// Μικρές μωβ μπάρες για τις κάρτες KPI. values: [number]
function MiniBars({ values, width = 80, height = 60 }) {
  const id = useId().replace(/:/g, "");
  const data = values.map((v, i) => ({ i, v }));
  return (
    <BarChart width={width} height={height} data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barCategoryGap="20%">
      <defs>
        <linearGradient id={`mini-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
      <Bar dataKey="v" radius={[2, 2, 0, 0]} isAnimationActive={false}>
        {data.map((d) => (
          <Cell key={d.i} fill={`url(#mini-${id})`} fillOpacity={0.55 + (0.45 * d.i) / data.length} />
        ))}
      </Bar>
    </BarChart>
  );
}

export default MiniBars;
