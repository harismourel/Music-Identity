// Dummy data για τη σελίδα Discogs.
// Τα totalRecords / totalWantlist αντικαθίστανται από το /api/discogs/stats όταν τρέχει ο server.
// Οι λίστες "Streamed vs Owned" και "Wishlist" χρησιμοποιούν καλλιτέχνες/albums από το Spotify ιστορικό.

export const discogsMock = {
  totalRecords: 186,
  addedThisYear: 24,
  recordsTrend: [60, 72, 80, 95, 110, 128, 150, 162, 186],

  value: { median: 4870, min: 2910, max: 7340, trend: [2.1, 2.4, 2.9, 3.1, 3.6, 3.9, 4.4, 4.6, 4.87] },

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

  wishlist: [
    { title: "Nox Anima", artist: "Scratch Massive", priceFrom: 24 },
    { title: "Υπεραστική Μουσική", artist: "Pan Pan", priceFrom: 22 },
    { title: "Disco Dystopia", artist: "The Noodles", priceFrom: 27 },
    { title: "Everyday", artist: "Celeste", priceFrom: 19 },
    { title: "Ayto to Ploio Poy Olo Ftanei", artist: "Pavlos Pavlidis", priceFrom: 46 },
  ],

  // Your Shelf In Time (sample)
  shelf: {
    sample: true,
    total: 186,
    birthdays: {
      count: 5,
      items: [
        { id: 12, title: "Second Toughest In The Infants", artist: "Underworld", format: "2xLP", year: 1996, age: 30 },
        { id: 13, title: "Discovery", artist: "Daft Punk", format: "2xLP", year: 2001, age: 25 },
        { id: 2, title: "Melody A.M.", artist: "Röyksopp", format: "2xLP", year: 2001, age: 25 },
        { id: 3, title: "Movements", artist: "Booka Shade", format: "2xLP", year: 2006, age: 20 },
        { id: 4, title: "Woman", artist: "Justice", format: "2xLP", year: 2016, age: 10 },
      ],
    },
    oldest: {
      oldestAge: 47,
      averageYear: 2009,
      items: [
        { id: 6, title: "Bad Girls", artist: "Donna Summer", format: "2xLP", year: 1979 },
        { id: 7, title: "Blue Monday", artist: "New Order", format: '12"', year: 1983 },
        { id: 8, title: "Tainted Love", artist: "Soft Cell", format: '7"', year: 1984 },
        { id: 9, title: "Violator", artist: "Depeche Mode", format: "LP", year: 1990 },
        { id: 1, title: "Homework", artist: "Daft Punk", format: "2xLP", year: 1997 },
      ],
    },
    popular: {
      counted: 186,
      status: { running: false, done: 0, total: 0, waiting: false },
      items: [
        { id: 1, title: "Homework", artist: "Daft Punk", format: "2xLP", year: 1997, have: 48200 },
        { id: 10, title: "Moon Safari", artist: "Air", format: "LP", year: 1998, have: 41700 },
        { id: 9, title: "Violator", artist: "Depeche Mode", format: "LP", year: 1990, have: 39900 },
        { id: 2, title: "Melody A.M.", artist: "Röyksopp", format: "2xLP", year: 2001, have: 18300 },
        { id: 11, title: "Black Sands", artist: "Bonobo", format: "2xLP", year: 2010, have: 15100 },
      ],
    },
  },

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

  // Value Added per Month (sample): δίσκοι που προστέθηκαν ανά μήνα και η σημερινή τους αξία
  valueAdded: {
    year: 2026,
    currency: "EUR",
    months: [
      { month: 0, records: 2, value: 38 },
      { month: 1, records: 1, value: 22 },
      { month: 2, records: 6, value: 140 },
      { month: 3, records: 3, value: 61 },
      { month: 4, records: 0, value: 0 },
      { month: 5, records: 2, value: 45 },
      { month: 6, records: 4, value: 92 },
      { month: 7, records: 1, value: 18 },
      { month: 8, records: 3, value: 70 },
      { month: 9, records: 2, value: 39 },
      { month: 10, records: 0, value: 0 },
      { month: 11, records: 1, value: 27 },
    ],
    total: 552,
    records: 25,
    unpriced: 0,
    pending: 0,
    suggested: true,
    top: [
      { title: "Melody A.M.", artist: "Röyksopp", format: "2xLP", year: 2001, condition: "VG+", price: 145 },
      { title: "Music Has the Right to Children", artist: "Boards of Canada", format: "2xLP", year: 1998, condition: "NM", price: 120 },
      { title: "Homework", artist: "Daft Punk", format: "2xLP", year: 1997, condition: "VG+", price: 95 },
      { title: "Selected Ambient Works 85-92", artist: "Aphex Twin", format: "2xLP", year: 1992, condition: "VG", price: 88 },
      { title: "Moon Safari", artist: "Air", format: "LP", year: 1998, condition: "NM", price: 72 },
    ],
  },
};
