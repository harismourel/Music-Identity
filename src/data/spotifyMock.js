// Dummy data για τη σελίδα Spotify Wrapped.
// Τα νούμερα είναι από το Spotify export, περασμένα με το χέρι.
// Αργότερα το backend θα επιστρέφει ακριβώς αυτό το σχήμα, ένα αντικείμενο ανά χρονιά.
// Το `image` σε tracks/artists/albums είναι προαιρετικό: όταν λείπει, εμφανίζεται placeholder.

export const spotifyYears = [2025];

export const spotifyByYear = {
  2025: {
    year: 2025,

    kpis: {
      topTrack: { name: "Everyday", artist: "Celeste", plays: 62 },
      topArtist: { name: "LEX", hours: 9.9, rank: 1, totalArtists: 2454 },
      minutes: { total: 17554, changePct: 2 },
      topGenre: { name: "Melodic House", sharePct: 26 },
    },

    // λεπτά ανά μήνα
    monthly: [
      { month: "Jan", minutes: 1388 },
      { month: "Feb", minutes: 1310 },
      { month: "Mar", minutes: 1015 },
      { month: "Apr", minutes: 1348 },
      { month: "May", minutes: 1969 },
      { month: "Jun", minutes: 1611 },
      { month: "Jul", minutes: 1287 },
      { month: "Aug", minutes: 843 },
      { month: "Sep", minutes: 1798 },
      { month: "Oct", minutes: 1638 },
      { month: "Nov", minutes: 1670 },
      { month: "Dec", minutes: 1678 },
    ],

    // value: 0–100 για το σχήμα του radar, label: τι γράφει κάτω από τον άξονα
    dna: [
      { metric: "Crate Digger", value: 77, label: "77%" },
      { metric: "Commuter", value: 58, label: "58%" },
      { metric: "Night Owl", value: 30, label: "8%" },
      { metric: "Discovery", value: 62, label: "408 new" },
      { metric: "Loyalty", value: 83, label: "83%" },
    ],

    genres: [
      { name: "Melodic House", value: 26 },
      { name: "Greek Hip-Hop / Indie", value: 22 },
      { name: "Alternative / Indie", value: 18 },
      { name: "Synth-Pop / 80s", value: 12 },
      { name: "Afro House", value: 9 },
      { name: "Other", value: 13 },
    ],
    totalGenres: 264,

    // λεπτά ανά [ημέρα][ώρα], ημέρα 0 = Δευτέρα
    heatmap: [
      [39, 3, 0, 0, 0, 0, 0, 0, 0, 4, 65, 14, 52, 30, 41, 10, 7, 338, 173, 227, 241, 146, 25, 30],
      [14, 0, 0, 0, 0, 0, 0, 62, 1556, 308, 13, 10, 6, 17, 3, 6, 6, 717, 337, 209, 198, 120, 105, 105],
      [18, 0, 0, 0, 0, 0, 0, 14, 1398, 267, 33, 18, 65, 17, 3, 7, 29, 666, 314, 373, 256, 196, 112, 63],
      [8, 4, 0, 0, 0, 0, 0, 0, 26, 9, 11, 10, 7, 53, 18, 20, 42, 345, 204, 336, 473, 41, 90, 123],
      [52, 1, 0, 0, 4, 0, 0, 0, 59, 66, 79, 45, 13, 4, 11, 14, 51, 165, 149, 278, 265, 162, 69, 78],
      [17, 4, 0, 0, 0, 0, 0, 0, 0, 128, 254, 322, 271, 93, 64, 88, 239, 292, 359, 276, 135, 255, 49, 76],
      [31, 6, 10, 0, 5, 0, 0, 0, 2, 19, 110, 48, 58, 118, 70, 144, 258, 132, 162, 253, 378, 99, 116, 139],
    ],
    commuterPct: 58,

    obsessions: [
      { name: "Lefki Kataigida", artist: "Pavlos Pavlidis", date: "May 20", plays: 25 },
      { name: "Fragile (Sting Cover)", artist: "Aaron May", date: "Mar 23", plays: 13 },
      { name: "Who Wants To Live Forever", artist: "Queen", date: "Nov 17", plays: 12 },
      { name: "Starburster", artist: "Fontaines D.C.", date: "Jun 19", plays: 11 },
      { name: "Είναι Η Αγάπη", artist: "Pan Pan", date: "May 15", plays: 10 },
    ],

    skipped: [
      { name: "Intro In A Minor", artist: "Beats Pliz", starts: 38, skipPct: 100 },
      { name: "Love Will Tear Us Apart", artist: "Joy Division", starts: 26, skipPct: 100 },
      { name: "Billie Jean", artist: "Michael Jackson", starts: 26, skipPct: 100 },
      { name: "Rhythm Is a Dancer", artist: "SNAP!", starts: 21, skipPct: 100 },
      { name: "You're The One That I Want", artist: "John Travolta", starts: 21, skipPct: 100 },
    ],

    // id = Spotify track id, χρησιμοποιείται από τον player
    topTracks: [
      { id: "6IBD81r5jQxyUD40RPzpQF", name: "Everyday", artist: "Celeste", plays: 62 },
      { id: "1lNOfwJbu8fAAYHRrzw9iD", name: "Lefki Kataigida", artist: "Pavlos Pavlidis", plays: 42 },
      { id: "7mTjTBibzUZHM4k5mPMtV8", name: "You can't hide", artist: "Scratch Massive", plays: 40 },
      { id: "0sTBOp1hdayTjw6UOyPyi6", name: "Open Hearts", artist: "The Weeknd", plays: 37 },
      { id: "5bF00VrMY3FwnQDgoP4Gnk", name: "Strong", artist: "Romy", plays: 32 },
      { id: "7MnVz2uBXiPo5RnLcNnMip", name: "Running To The Sea (True Electric)", artist: "Röyksopp", plays: 31 },
      { id: "3eaS4ny5qSJC2LzzVJT8V4", name: "JETLAGGED", artist: "JEWELS", plays: 28 },
      { id: "56PS9rUrkwa1TYG6l1Vb0v", name: "stay", artist: "Aden Lou", plays: 28 },
      { id: "5zHmPAoPdCkkcMIZ8GaoyS", name: "Lovely", artist: "Ikerfoxx", plays: 27 },
      { id: "09ttHg3ZNVgDlYBZa1ZBw0", name: "Starburster", artist: "Fontaines D.C.", plays: 26 },
    ],

    topArtists: [
      { name: "LEX", hours: 9.9 },
      { name: "Röyksopp", hours: 7.5 },
      { name: "Paul Kalkbrenner", hours: 6.8 },
      { name: "Scratch Massive", hours: 6.4 },
      { name: "The Weeknd", hours: 5.7 },
      { name: "Eminem", hours: 5.6 },
      { name: "Tame Impala", hours: 5.0 },
      { name: "Pan Pan", hours: 4.8 },
      { name: "Feel In'", hours: 4.5 },
      { name: "Elis M. Feeling", hours: 4.0 },
    ],

    topAlbums: [
      { name: "G.T.K.", artist: "LEX" },
      { name: "Hurry Up Tomorrow", artist: "The Weeknd" },
      { name: "THE ESSENCE", artist: "Paul Kalkbrenner" },
      { name: "Nox Anima", artist: "Scratch Massive" },
      { name: "Everyday", artist: "Celeste" },
      { name: "Υπεραστική Μουσική", artist: "Pan Pan" },
      { name: "Disco Dystopia", artist: "The Noodles" },
      { name: "Ayto to Ploio Poy Olo Ftanei", artist: "Pavlos Pavlidis" },
      { name: "STANS (The Official Soundtrack)", artist: "Eminem" },
      { name: "Metro", artist: "LEX" },
    ],

    records: [
      { label: "Biggest day", value: "3.2 h", sub: "Aug 30" },
      { label: "Longest streak", value: "75 days", sub: "Mar 23 → Jun 5" },
      { label: "New artists", value: "408", sub: "all-time record", highlight: true },
      { label: "Unique tracks", value: "6,299", sub: "2,454 artists" },
    ],

    // από το Wrapped2025.json του export (υπάρχει μόνο για ορισμένες χρονιές)
    wrapped: {
      listeningAge: 58,
      club: "Full Charge Crew",
      role: "Scout",
      genresExplored: 264,
      topFanPct: 11,
    },

    podcasts: {
      totalHoursAllTime: 67.5,
      shows: [
        { name: "Αυτά Είναι", hours: 21.3 },
        { name: "El Sombrero", hours: 19.0 },
        { name: "Σκληρές αλήθειες", hours: 13.0 },
        { name: "Μικροπράγματα", hours: 8.5 },
      ],
    },

    // από το Inferences.json του export
    inferences: {
      highlighted: ["Indie music fan", "International traveler"],
      other: ["Concert goer", "Food & Drink", "Business & Finance", "Action gamer", "Cat owner 🐈", "Mid-market car buyer", "Bottled water buyer 💧"],
    },
  },
};
