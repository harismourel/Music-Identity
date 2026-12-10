// Dummy data για τη σελίδα My Evolution (όλα τα χρόνια μαζί).
// Τα νούμερα είναι από το Spotify export, περασμένα με το χέρι.

export const evolutionMock = {
  hero: [
    { label: "years on Spotify", value: "13" },
    { label: "of music", value: "1,060 h" },
    { label: "plays", value: "78,095" },
    { label: "artists discovered", value: "3,447", highlight: true },
  ],
  growthNote: { factor: 140, from: { year: 2021, hours: 5.7 }, to: { year: 2025, hours: 292.6 } },

  firstTrack: { name: "Wake Me Up", artist: "Avicii", date: "Oct 7, 2013 · 16:05" },

  hoursPerYear: [
    { year: "'13", hours: 1.1 }, { year: "'14", hours: 2.1 }, { year: "'15", hours: 2.2 },
    { year: "'16", hours: 0.2 }, { year: "'17", hours: 0.2 }, { year: "'18", hours: 0.6 },
    { year: "'19", hours: 7.4 }, { year: "'20", hours: 3.1 }, { year: "'21", hours: 5.7 },
    { year: "'22", hours: 58.5 }, { year: "'23", hours: 151.9 }, { year: "'24", hours: 287.7 },
    { year: "'25", hours: 292.6 }, { year: "'26", hours: 246.4 },
  ],
  peakYearIndex: 12,

  newArtistsPerYear: [
    { year: "13", artists: 33 }, { year: "14", artists: 34 }, { year: "15", artists: 25 },
    { year: "16", artists: 6 }, { year: "17", artists: 3 }, { year: "18", artists: 10 },
    { year: "19", artists: 99 }, { year: "20", artists: 37 }, { year: "21", artists: 54 },
    { year: "22", artists: 268 }, { year: "23", artists: 285 }, { year: "24", artists: 368 },
    { year: "25", artists: 408 }, { year: "26", artists: 277 },
  ],
  discoveryRecord: { year: 2025, artists: 408 },

  // Ο καλλιτέχνης που ανακάλυψες κάθε χρονιά (dummy): αυτός που άκουσες περισσότερο από τότε
  discoveryLine: [
    { year: 2013, artist: "Dash Berlin", firstDate: "Oct 7", firstSong: "Man on the Run", hours: 9.4 },
    { year: 2014, artist: "Markus Schulz", firstDate: "Feb 2", firstSong: "Destiny", hours: 6.1 },
    { year: 2015, artist: "Chicane", firstDate: "Mar 14", firstSong: "Saltwater", hours: 7.8 },
    { year: 2016, artist: "Claptone", firstDate: "May 9", firstSong: "Heartbeat", hours: 12.5 },
    { year: 2017, artist: "Paul Kalkbrenner", firstDate: "Aug 11", firstSong: "Sky and Sand", hours: 38.2, topAllTime: true },
    { year: 2018, artist: "Ólafur Arnalds", firstDate: "May 28", firstSong: "saman", hours: 14.6 },
    { year: 2019, artist: "DarkMatters", firstDate: "Mar 3", firstSong: "A Maze", hours: 27.3, topAllTime: true },
    { year: 2020, artist: "Christian Löffler", firstDate: "Aug 2", firstSong: "Mare", hours: 11.9 },
    { year: 2021, artist: "Black Coffee", firstDate: "Jan 19", firstSong: "Drive", hours: 10.4 },
    { year: 2022, artist: "LEX", firstDate: "Jun 28", firstSong: "Mpastardos", hours: 62.0, topAllTime: true },
    { year: 2023, artist: "Pan Pan", firstDate: "Oct 21", firstSong: "Ανισόπεδη Ντίσκο", hours: 31.5, topAllTime: true },
    { year: 2024, artist: "Feel In'", firstDate: "Jul 1", firstSong: "Anasa", hours: 25.3, topAllTime: true },
    { year: 2025, artist: "Röyksopp", firstDate: "Feb 9", firstSong: "Eple", hours: 18.7 },
    { year: 2026, artist: "Scratch Massive", firstDate: "Jan 12", firstSong: "Nox Anima", hours: 6.2 },
  ],

  eras: [
    { years: "2013 – 2014", title: "The Trance Years", color: "#3b9eff", artists: ["Dash Berlin", "Markus Schulz", "Chicane"], track: "Silver Sun — Dimitri Vangelis & Wyman" },
    { years: "2015 – 2019", title: "Deep & Melodic", color: "#8b5cf6", artists: ["Claptone", "Paul Kalkbrenner", "Ólafur Arnalds"], track: "Heartbeat — Claptone" },
    { years: "2020 – 2021", title: "Dark Electronica", color: "#f5d547", artists: ["DarkMatters", "Christian Löffler", "Black Coffee"], track: "A Maze — DarkMatters" },
    { years: "2022 – today", title: "The Greek Wave 🇬🇷", color: "#1ed760", artists: ["LEX", "Pan Pan", "Feel In'", "Röyksopp"], track: "Ανισόπεδη Ντίσκο — Pan Pan" },
  ],

  // θέση (rank) κάθε καλλιτέχνη ανά χρονιά
  artistRace: {
    years: ["2022", "2023", "2024", "2025", "2026"],
    artists: [
      { name: "LEX", ranks: [1, 4, 1, 1, 3] },
      { name: "Pan Pan", ranks: [6, 1, 5, 8, 7] },
      { name: "DarkMatters -GR", ranks: [5, 3, 6, 9, 2] },
      { name: "Feel In'", ranks: [9, 7, 4, 9, 1] },
      { name: "Elis M. Feeling", ranks: [8, 6, 2, 10, 5] },
      { name: "Paul Kalkbrenner", ranks: [7, 8, 7, 3, 8] },
      { name: "Röyksopp", ranks: [10, 9, 8, 2, 6] },
    ],
  },

  numberOneByYear: [
    { year: 2026, artist: "Feel In'", track: "It's Always The Sun" },
    { year: 2025, artist: "LEX", track: "Everyday — Celeste" },
    { year: 2024, artist: "LEX", track: "You & Me — Disclosure" },
    { year: 2023, artist: "Pan Pan", track: "Ανισόπεδη Ντίσκο" },
    { year: 2022, artist: "LEX", track: "To Parathiro Mou" },
    { year: 2021, artist: "DarkMatters -GR", track: "A Maze" },
    { year: 2014, artist: "Simmonds & Jones", track: "Memory Of A Dream" },
    { year: 2013, artist: "Dash Berlin", track: "Silver Sun" },
  ],

  loyalty: [
    { artist: "Paul Kalkbrenner", years: 8 },
    { artist: "Ólafur Arnalds", years: 8 },
    { artist: "Elis M. Feeling", years: 8 },
    { artist: "Armin van Buuren", years: 8 },
    { artist: "Andrey Exx", years: 8 },
  ],

  comebacks: [
    { artist: "Calvin Harris", span: "2014 → 2024", gapYears: 10.1 },
    { artist: "Coldplay", span: "2014 → 2024", gapYears: 10.0 },
    { artist: "Chicane", span: "2014 → 2024", gapYears: 9.8 },
    { artist: "Disclosure", span: "2015 → 2023", gapYears: 8.7 },
    { artist: "Röyksopp", span: "2014 → 2022", gapYears: 8.0 },
  ],

  devices: [
    { name: "iPhone (iOS)", plays: 67256, pct: 86 },
    { name: "Android", plays: 4662, pct: 6 },
    { name: "Mac", plays: 4152, pct: 5 },
    { name: "Web Player", plays: 507, pct: 1 },
  ],

  records: [
    { label: "Longest streak", value: "75 days", sub: "spring 2025" },
    { label: "Biggest day ever", value: "4.8 h", sub: "Oct 13, 2026" },
    { label: "Most played ever", value: "You & Me (Rivo Remix)", sub: "Disclosure · 80 plays", small: true },
    { label: "Countries", value: "🇬🇷 🇫🇮 🇹🇷", small: true },
  ],
};
