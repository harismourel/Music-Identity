import { athensYear } from "../data/years";
import { SpotifyIcon, VinylIcon, EvolutionIcon, RadarIcon, TimeMachineIcon, SpotifyLogoBig, VinylLogoBig, EvolutionLogoBig, RadarLogoBig, TimeMachineLogoBig } from "../components/ui/Icons";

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
    subtitle: () => `Your music journey 2013 → ${athensYear()}`,
    NavIcon: EvolutionIcon,
    Logo: EvolutionLogoBig,
    logoClass: "is-evolution",
    pill: "All time",
  },
  radar: {
    label: "Radar",
    title: "Music Radar",
    subtitle: () => "New releases picked from what you love this month",
    NavIcon: RadarIcon,
    Logo: RadarLogoBig,
    logoClass: "is-radar",
  },
  timeMachine: {
    label: "Time Machine",
    // badge: "New",
    title: "Time Machine",
    subtitle: () => "Memories from your listening",
    NavIcon: TimeMachineIcon,
    Logo: TimeMachineLogoBig,
    logoClass: "is-time",
  },
};
