import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { PALETTE, tooltipProps } from "./chartTheme";
import "./charts.scss";

// Donut με κείμενο στο κέντρο και legend δεξιά. data: [{ name, value }] (value σε %)
function DonutChart({ data, centerTitle, centerSub, size = 170 }) {
  return (
    <div className="donut">
      <div className="donut__chart" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={1.5}
              stroke="none"
              startAngle={90}
              endAngle={-270}
            >
              {data.map((d, i) => (
                <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip {...tooltipProps} formatter={(v, n) => [`${v}%`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut__center">
          <strong>{centerTitle}</strong>
          {centerSub && <span>{centerSub}</span>}
        </div>
      </div>

      <ul className="donut__legend">
        {data.map((d, i) => (
          <li key={d.name}>
            <span className="donut__dot" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="donut__name">{d.name}</span>
            <span className="donut__pct">{d.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DonutChart;
