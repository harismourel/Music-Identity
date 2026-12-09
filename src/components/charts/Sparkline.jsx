import { useId } from "react";
import { AreaChart, Area } from "recharts";
import { GREEN } from "./chartTheme";

// Μικρή γραμμή τάσης για τις κάρτες KPI. values: [number]
function Sparkline({ values, width = 150, height = 56, area = true }) {
  const id = useId().replace(/:/g, "");
  const data = values.map((v, i) => ({ i, v }));
  return (
    <AreaChart width={width} height={height} data={data} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN} stopOpacity={area ? 0.35 : 0} />
          <stop offset="1" stopColor={GREEN} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Area
        type="monotone"
        dataKey="v"
        stroke={GREEN}
        strokeWidth={2.2}
        fill={`url(#spark-${id})`}
        isAnimationActive={false}
        dot={false}
        style={{ filter: `drop-shadow(0 0 4px ${GREEN})` }}
      />
    </AreaChart>
  );
}

export default Sparkline;
