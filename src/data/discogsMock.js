// Dummy data για τη σελίδα Discogs.
// Τα totalRecords / totalWantlist αντικαθίστανται από το /api/discogs/stats όταν τρέχει ο server.
// Οι λίστες "Streamed vs Owned" και "Wishlist" χρησιμοποιούν καλλιτέχνες/albums από το Spotify ιστορικό.

export const discogsMock = {
  totalRecords: 186,
  addedThisYear: 24,
  recordsTrend: [60, 72, 80, 95, 110, 128, 150, 162, 186],

  value: { median: 4870, min: 2910, max: 7340, trend: [2.1, 2.4, 2.9, 3.1, 3.6, 3.9, 4.4, 4.6, 4.87] },

  mostValuable: { title: "Melody A.M.", artist: "Röyksopp", format: "2LP", year: 2001, price: 145 },

  totalWantlist: 78,

  growth: [
    { year: "2017", records: 4 },
    { year: "2018", records: 6 },
    { year: "2019", records: 3 },
    { year: "2020", records: 9 },
    { year: "2021", records: 14 },
    { year: "2022", records: 18 },
    { year: "2023", records: 31 },
    { year: "2024", records: 38 },
    { year: "2025", records: 39 },
    { year: "2026", records: 24 },
  ],

  styles: [
    { name: "Deep House", value: 24 },
    { name: "Progressive", value: 19 },
    { name: "Synth-pop", value: 16 },
    { name: "Indie Rock", value: 13 },
    { name: "Downtempo", value: 11 },
    { name: "Other", value: 17 },
  ],

  decades: [
    { decade: "70s", records: 9 },
    { decade: "80s", records: 22 },
    { decade: "90s", records: 18 },
    { decade: "00s", records: 31 },
    { decade: "10s", records: 47 },
    { decade: "20s", records: 59 },
  ],

  streamedVsOwned: [
    { artist: "LEX", owned: true },
    { artist: "Röyksopp", owned: true },
    { artist: "Paul Kalkbrenner", owned: true },
    { artist: "Scratch Massive", owned: false },
    { artist: "The Weeknd", owned: true },
    { artist: "Pan Pan", owned: false },
  ],
  ownedOfTop10: 6,

  wishlist: [
    { title: "Nox Anima", artist: "Scratch Massive", priceFrom: 24 },
    { title: "Υπεραστική Μουσική", artist: "Pan Pan", priceFrom: 22 },
    { title: "Disco Dystopia", artist: "The Noodles", priceFrom: 27 },
    { title: "Everyday", artist: "Celeste", priceFrom: 19 },
    { title: "Ayto to Ploio Poy Olo Ftanei", artist: "Pavlos Pavlidis", priceFrom: 46 },
  ],

  rediscover: [
    { title: "Bad Girls", artist: "Donna Summer", year: 1979, plays: 0 },
    { title: "Low", artist: "David Bowie", year: 1977, plays: 0 },
    { title: "Selected Ambient Works 85-92", artist: "Aphex Twin", year: 1992, plays: 2 },
    { title: "Moon Safari", artist: "Air", year: 1998, plays: 3 },
    { title: "Since I Left You", artist: "The Avalanches", year: 2000, plays: 4 },
  ],
  neverStreamed: 41,

  labels: [
    { name: "Anjunadeep", records: 21 },
    { name: "Ninja Tune", records: 14 },
    { name: "Warp", records: 11 },
    { name: "Dog Triumph", records: 9 },
    { name: "Innervisions", records: 8 },
    { name: "Wall of Sound", records: 6 },
  ],

  formats: [
    { name: "LP", records: 112 },
    { name: '12" Single', records: 41 },
    { name: '7" Single', records: 19 },
    { name: "2xLP", records: 14 },
  ],
  oldestPressing: { year: 1979, title: "Donna Summer – Bad Girls" },
  countries: { count: 14, sample: "UK · DE · US · GR …" },

  // από Beatport (μελλοντικά)
  bpm: [
    { bpm: "100", tracks: 4 },
    { bpm: "106", tracks: 9 },
    { bpm: "112", tracks: 18 },
    { bpm: "118", tracks: 37 },
    { bpm: "122", tracks: 52 },
    { bpm: "126", tracks: 41 },
    { bpm: "130", tracks: 22 },
    { bpm: "136", tracks: 11 },
    { bpm: "140+", tracks: 6 },
  ],
  bpmSweetSpot: "120–124 BPM",
  topKey: "8A (A minor)",
};
