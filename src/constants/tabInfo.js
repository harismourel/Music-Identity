import { SpotifyIcon, VinylIcon, EvolutionIcon, RadarIcon, SpotifyLogoBig, VinylLogoBig, EvolutionLogoBig, RadarLogoBig } from "../components/ui/Icons";

// Ρυθμίσεις κάθε tab: τι δείχνει το sidebar και το header
export const tabInfo = {
  spotify: {
    label: "Spotify Wrapped",
    title: "My Wrapped",
    subtitle: (year) => `Your personal music story of ${year}`,
    NavIcon: SpotifyIcon,
    Logo: SpotifyLogoBig,
    logoClass: "is-spotify",
    hasYearSelect: true,
  },
  discogs: {
    label: "Discogs",
    title: "My Collection",
    subtitle: () => "Your record shelf on Discogs",
    NavIcon: VinylIcon,
    Logo: VinylLogoBig,
    logoClass: "is-vinyl",
  },
  evolution: {
    label: "My Evolution",
    title: "My Evolution",
    subtitle: () => "Your music journey 2013 → 2026",
    NavIcon: EvolutionIcon,
    Logo: EvolutionLogoBig,
    logoClass: "is-evolution",
    pill: "All time",
  },
  radar: {
    label: "Radar",
    badge: "New",
    title: "Music Radar",
    subtitle: () => "New releases picked from what you love this month",
    NavIcon: RadarIcon,
    Logo: RadarLogoBig,
    logoClass: "is-radar",
  },
};
