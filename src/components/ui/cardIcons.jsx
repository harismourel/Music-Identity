const G = "#1ed760";
const P = "#8b5cf6";

// Μικρά εικονίδια για τίτλους καρτών
export const Icon = {
  note: (
    <svg width="24" height="24" viewBox="0 0 24 24">
      <path d="M9 18V5l12-2v13" stroke={G} strokeWidth="2" fill="none" />
      <circle cx="6" cy="18" r="3" fill={G} />
      <circle cx="18" cy="16" r="3" fill={G} />
    </svg>
  ),
  person: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={P}>
      <circle cx="12" cy="7" r="5" />
      <path d="M2 23c0-6 4.5-9 10-9s10 3 10 9z" />
    </svg>
  ),
  personGreen: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill={G}>
      <circle cx="12" cy="7" r="5" />
      <path d="M2 23c0-6 4.5-9 10-9s10 3 10 9z" />
    </svg>
  ),
  clock: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={G} strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
  star: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill={P}>
      <path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" />
    </svg>
  ),
  bars: (
    <svg width="30" height="24" viewBox="0 0 30 24" fill={G}>
      <rect x="0" y="10" width="3" height="10" rx="1.5" />
      <rect x="5" y="5" width="3" height="18" rx="1.5" />
      <rect x="10" y="0" width="3" height="24" rx="1.5" />
      <rect x="15" y="6" width="3" height="16" rx="1.5" />
      <rect x="20" y="2" width="3" height="20" rx="1.5" />
      <rect x="25" y="9" width="3" height="11" rx="1.5" />
    </svg>
  ),
  dna: (
    <svg width="22" height="28" viewBox="0 0 22 28" fill="none" stroke={G} strokeWidth="2.4" strokeLinecap="round">
      <path d="M3 2c0 8 16 8 16 12S3 20 3 26M19 2c0 8-16 8-16 12s16 6 16 12M5 6h12M5 22h12" />
    </svg>
  ),
  genre: (
    <svg width="28" height="26" viewBox="0 0 28 26" fill={G}>
      <circle cx="9" cy="7" r="5" />
      <circle cx="20" cy="7" r="5" opacity=".75" />
      <circle cx="14" cy="17" r="7" />
    </svg>
  ),
  heat: (
    <svg width="26" height="26" viewBox="0 0 26 26">
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect key={`${r}${c}`} x={c * 9} y={r * 9} width="7" height="7" rx="1.5" fill={G} opacity={0.3 + ((r + c) % 3) * 0.35} />
        ))
      )}
    </svg>
  ),
  fire: (
    <svg width="24" height="26" viewBox="0 0 24 26" fill="#f97316">
      <path d="M12 1s7 6 7 13a7 7 0 0 1-14 0c0-3 2-5 2-5s0 3 3 4c0-6 2-9 2-12z" />
    </svg>
  ),
  skip: (
    <svg width="26" height="24" viewBox="0 0 24 24" fill="#f87171">
      <path d="M4 4l11 8-11 8zM17 4h3v16h-3z" />
    </svg>
  ),
  list: (
    <svg width="26" height="22" viewBox="0 0 26 22" fill={G}>
      <rect width="4" height="4" rx="1" />
      <rect y="9" width="4" height="4" rx="1" />
      <rect y="18" width="4" height="4" rx="1" />
      <rect x="8" y="0.5" width="18" height="3" rx="1.5" />
      <rect x="8" y="9.5" width="18" height="3" rx="1.5" />
      <rect x="8" y="18.5" width="18" height="3" rx="1.5" />
    </svg>
  ),
  disc: (
    <svg width="26" height="26" viewBox="0 0 26 26">
      <circle cx="13" cy="13" r="12" fill={G} />
      <circle cx="13" cy="13" r="4" fill="#0b0f14" />
    </svg>
  ),
  trophy: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="#facc15">
      <path d="M6 2h12v3h3v3a5 5 0 0 1-5 5h-.3A5 5 0 0 1 13 15.9V19h4v3H7v-3h4v-3.1A5 5 0 0 1 8.3 13H8a5 5 0 0 1-5-5V5h3zm0 5H5v1a3 3 0 0 0 1 2.2zm12 0v3.2A3 3 0 0 0 19 8V7z" />
    </svg>
  ),
  eye: (
    <svg width="28" height="22" viewBox="0 0 28 22" fill="none" stroke={P} strokeWidth="2.4">
      <path d="M1 11s5-9 13-9 13 9 13 9-5 9-13 9S1 11 1 11z" />
      <circle cx="14" cy="11" r="4" fill={P} />
    </svg>
  ),
  mic: (
    <svg width="22" height="26" viewBox="0 0 22 26" fill={G}>
      <rect x="6" y="1" width="10" height="15" rx="5" />
      <path d="M2 12a9 9 0 0 0 18 0M11 21v4" stroke={G} strokeWidth="2.4" fill="none" />
    </svg>
  ),
  cart: (
    <svg width="26" height="24" viewBox="0 0 26 24" fill="none" stroke={G} strokeWidth="2.2" strokeLinecap="round">
      <path d="M1 2h4l3 13h13l3-9H7" />
      <circle cx="10" cy="20" r="2" fill={G} />
      <circle cx="19" cy="20" r="2" fill={G} />
    </svg>
  ),
  euro: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={G} strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M15.5 8.5a4.5 4.5 0 1 0 0 7M7 11h6M7 13.5h6" />
    </svg>
  ),
  link: (
    <svg width="26" height="24" viewBox="0 0 24 24" fill="none" stroke={G} strokeWidth="2.4" strokeLinecap="round">
      <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
    </svg>
  ),
  heart: (
    <svg width="24" height="22" viewBox="0 0 24 22" fill="#f472b6">
      <path d="M12 21S1 14 1 7a5.5 5.5 0 0 1 11-1 5.5 5.5 0 0 1 11 1c0 7-11 14-11 14z" />
    </svg>
  ),
  back: (
    <svg width="26" height="24" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h11a6 6 0 0 1 0 12h-3" />
    </svg>
  ),
  compass: (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={G} strokeWidth="2.2">
      <circle cx="12" cy="12" r="10" />
      <path d="m16 8-2 6-6 2 2-6z" fill={G} />
    </svg>
  ),
  device: (
    <svg width="22" height="26" viewBox="0 0 22 26" fill="none" stroke={G} strokeWidth="2.2">
      <rect x="3" y="1" width="16" height="24" rx="3" />
      <path d="M9 21h4" />
    </svg>
  ),
  play: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={G}>
      <path d="M6 4l14 8-14 8z" />
    </svg>
  ),
  calendar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  ),
  arrowRight: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  playSmall: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="#fff">
      <path d="M6 4l14 8-14 8z" />
    </svg>
  ),
};
