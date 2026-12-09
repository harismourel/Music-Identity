import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { PALETTE, axisTick } from "./chartTheme";

// Κύκλος με τη θέση μέσα, και το όνομα του καλλιτέχνη δίπλα στο τελευταίο σημείο
function RankDot({ cx, cy, value, index, color, name, lastIndex }) {
  if (cx == null || cy == null) return null;
  return (
    <g>
      <circle cx={cx} cy={cy} r={9} fill={color} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0b0f14">{value}</text>
      {index === lastIndex && (
        <text x={cx + 18} y={cy + 4} fontSize={13} fontWeight={600} fill={color}>{name}</text>
      )}
    </g>
  );
}

// years: ["2022", ...], artists: [{ name, ranks: [1, 4, ...] }]
function ArtistRaceChart({ years, artists, height = 360, maxRank = 10 }) {
  const data = years.map((year, i) => {
    const row = { year };
    artists.forEach((a) => (row[a.name] = a.ranks[i]));
    return row;
  });
  const lastIndex = years.length - 1;

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 140, bottom: 0, left: 12 }}>
          <CartesianGrid vertical horizontal={false} strokeDasharray="3 4" stroke="#2a3441" />
          <XAxis dataKey="year" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} padding={{ left: 10, right: 10 }} />
          <YAxis reversed domain={[1, maxRank]} hide />
          {artists.map((a, k) => {
            const color = PALETTE[k % PALETTE.length];
            return (
              <Line
                key={a.name}
                type="monotone"
                dataKey={a.name}
                stroke={color}
                strokeWidth={k < 2 ? 4 : 2.5}
                strokeOpacity={0.9}
                isAnimationActive={false}
                dot={(p) => <RankDot key={`${a.name}-${p.index}`} {...p} color={color} name={a.name} lastIndex={lastIndex} />}
                activeDot={false}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ArtistRaceChart;
