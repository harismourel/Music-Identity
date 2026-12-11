// Όλα τα εικονίδια του dashboard ως inline SVG components.
const G = "#1ed760";
const P = "#8b5cf6";

export const SpotifyIcon = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36">
    <circle cx="18" cy="18" r="18" fill={G} />
    <g fill="none" stroke="#0b0f14" strokeLinecap="round">
      <path d="M9 14.5c6-2 12.5-1.4 18 1.5" strokeWidth="2.6" />
      <path d="M10 19c5-1.5 10.5-1 15 1.3" strokeWidth="2.2" />
      <path d="M11 23.2c4-1.1 8.2-.7 11.8 1" strokeWidth="1.8" />
    </g>
  </svg>
);

export const VinylIcon = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 34 34">
    <circle cx="17" cy="17" r="16" fill="#e5e9ee" />
    <circle cx="17" cy="17" r="12" fill="none" stroke="#9aa5b1" strokeWidth=".8" />
    <circle cx="17" cy="17" r="8.5" fill="none" stroke="#9aa5b1" strokeWidth=".8" />
    <circle cx="17" cy="17" r="5" fill="#2a323c" />
    <circle cx="17" cy="17" r="1.6" fill="#e5e9ee" />
  </svg>
);

export const EvolutionIcon = ({ size = 32, color = "#e5e9ee" }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 24 12 14l6 6L29 8" />
    <path d="M21 8h8v8" />
  </svg>
);

export const RadarIcon = ({ size = 32, color = "#e5e9ee" }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 23a10 10 0 0 1 0-14" />
    <path d="M23 9a10 10 0 0 1 0 14" />
    <path d="M13 19a4.5 4.5 0 0 1 0-6" />
    <path d="M19 13a4.5 4.5 0 0 1 0 6" />
    <circle cx="16" cy="16" r="1.2" fill={color} />
  </svg>
);

export const TimeMachineIcon = ({ size = 32, color = "#e5e9ee" }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 16a11 11 0 1 0 3.2-7.8" />
    <path d="M5 5v5h5" />
    <path d="M16 10v6l4 3" />
  </svg>
);

// Μεγάλα λογότυπα για το header
export const SpotifyLogoBig = () => (
  <svg width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="#0b0f14" strokeLinecap="round">
    <path d="M8 20c13-4.5 27-3.2 40 3.4" strokeWidth="6" />
    <path d="M11 30c11-3.4 23-2.3 33 2.8" strokeWidth="5" />
    <path d="M14 39c8.5-2.4 17.5-1.6 25 2" strokeWidth="4" />
  </svg>
);

export const VinylLogoBig = () => (
  <svg width="88" height="88" viewBox="0 0 88 88">
    <circle cx="44" cy="44" r="44" fill="#14181d" />
    {[38, 32, 26].map((r) => (
      <circle key={r} cx="44" cy="44" r={r} fill="none" stroke="#2f3843" strokeWidth="1.2" />
    ))}
    <circle cx="44" cy="44" r="16" fill={G} />
    <circle cx="44" cy="44" r="3" fill="#14181d" />
  </svg>
);

export const EvolutionLogoBig = () => <EvolutionIcon size={50} color="#0b0f14" />;
export const RadarLogoBig = () => <RadarIcon size={50} color="#0b0f14" />;
export const TimeMachineLogoBig = () => <TimeMachineIcon size={50} color="#0b0f14" />;
