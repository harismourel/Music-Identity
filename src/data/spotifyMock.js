// Dummy data για τη σελίδα Spotify Wrapped (όταν δεν τρέχει ο server ή λείπει κάτι).
// Οι χρονιές της λίστας έρχονται από τον server (useSpotifyYears)· εδώ μόνο τα δείγματα.
// Τα νούμερα είναι από το Spotify export, περασμένα με το χέρι.
// Αργότερα το backend θα επιστρέφει ακριβώς αυτό το σχήμα, ένα αντικείμενο ανά χρονιά.
// Το `image` σε tracks/artists/albums είναι προαιρετικό: όταν λείπει, εμφανίζεται placeholder.

export const spotifyByYear = {
  2026: {
    year: 2026,
    // live: τα δεδομένα θα τα δίνει ο server (Spotify API + καταγραφή). Προς το παρόν dummy.
    source: { type: "live", lastSync: "3 min ago", plays: "17,812", exportUntil: "Dec 4" },

    live: {
      nowPlaying: { name: "Machina (ft. Mariana Saldaña)", artist: "Boy Harsher", album: "Country Girl Uni", device: "iPhone", deviceType: "Smartphone", elapsed: "1:42", duration: "3:58", progress: 43, status: "playing" },
      recent: [
        { name: "Faulty", artist: "Boy Harsher", ago: "4 min ago" },
        { name: "Just A Western (Boy Harsher Remix)", artist: "Nilüfer Yanya", ago: "8 min ago" },
        { name: "Ta Paidia Tis Skonis", artist: "Ethismos", ago: "1 h ago" },
        { name: "NERAIDA", artist: "LEX", ago: "1 h ago" },
        { name: "peace u need", artist: "Fred again..", ago: "2 h ago" },
      ],
      onRepeat: [
        { name: "Ta Paidia Tis Skonis", artist: "Ethismos" },
        { name: "K.F.T.N", artist: "LEX" },
        { name: "NERAIDA", artist: "LEX" },
        { name: "Nicole Kidman", artist: "ADÉLA" },
        { name: "peace u need", artist: "Fred again.." },
      ],
    },

    kpis: {
      topTrack: { name: "It's Always The Sun", artist: "DarkMatters -GR", plays: 58 },
      topArtist: { name: "Feel In'", hours: 14.7, rank: 1, totalArtists: 1821 },
      minutes: { total: 15040, changePct: -8 },
      topGenre: { name: "Melodic House", sharePct: 24 },
    },

    monthly: [
      { month: "Jan", minutes: 1467 }, { month: "Feb", minutes: 1928 }, { month: "Mar", minutes: 1479 },
      { month: "Apr", minutes: 1172 }, { month: "May", minutes: 1439 }, { month: "Jun", minutes: 1217 },
      { month: "Jul", minutes: 750 }, { month: "Aug", minutes: 134 }, { month: "Sep", minutes: 990 },
      { month: "Oct", minutes: 2109 }, { month: "Nov", minutes: 1944 }, { month: "Dec", minutes: 410 },
    ],

    // Crate Digger λείπει: θέλει skips, που το API δεν δίνει
    dna: [
      { metric: "Commuter", value: 50, label: "50%" },
      { metric: "Night Owl", value: 45, label: "13%" },
      { metric: "Discovery", value: 45, label: "277 new" },
      { metric: "Loyalty", value: 85, label: "85%" },
    ],

    genres: [
      { name: "Melodic House", value: 24 },
      { name: "Greek Hip-Hop / Indie", value: 23 },
      { name: "Electronic / Techno", value: 17 },
      { name: "Alternative / Indie", value: 14 },
      { name: "Lo-fi / Chill", value: 8 },
      { name: "Other", value: 14 },
    ],
    totalGenres: 231,

    heatmap: [[6,0,0,0,0,0,0,1,789,322,6,37,22,18,3,11,6,57,84,150,76,130,54,10],[5,0,0,2,0,0,9,55,504,160,25,40,29,6,53,19,90,409,309,154,301,251,157,73],[143,62,59,60,25,0,18,0,365,174,24,6,11,20,4,12,11,358,341,144,426,201,23,117],[64,0,0,0,0,0,0,0,4,29,32,5,40,3,7,17,49,111,367,176,451,353,59,91],[204,6,0,0,0,0,0,0,2,18,59,8,16,23,35,27,58,272,341,361,310,63,99,100],[96,23,1,0,0,0,0,0,53,79,157,105,120,72,158,149,312,301,264,166,225,108,131,50],[38,12,0,18,0,0,0,0,3,36,120,34,30,52,64,142,71,116,67,171,132,69,38,111]],
    commuterPct: 50,

    obsessions: [
      { name: "Ta Paidia Tis Skonis", artist: "Ethismos", date: "Nov 21", plays: 31 },
      { name: "NERAIDA", artist: "LEX", date: "Nov 21", plays: 25 },
      { name: "K.F.T.N", artist: "LEX", date: "Nov 20", plays: 25 },
      { name: "It's Always The Sun", artist: "DarkMatters -GR", date: "Feb 15", plays: 17 },
      { name: "Nicole Kidman", artist: "ADÉLA", date: "Nov 13", plays: 15 },
    ],

    skipped: [
      { name: "Holding Out for a Hero", artist: "Bonnie Tyler", starts: 18, skipPct: 100 },
      { name: "Electricity", artist: "OMD", starts: 18, skipPct: 100 },
      { name: "Unchained Melody", artist: "The Righteous Brothers", starts: 17, skipPct: 100 },
      { name: "Eye of the Tiger", artist: "Survivor", starts: 16, skipPct: 100 },
      { name: "How We Do", artist: "The Game", starts: 15, skipPct: 100 },
    ],

    topTracks: [
      { id: "6zNVinW49ZoBdjTCXwowGU", name: "It's Always The Sun", artist: "DarkMatters -GR", plays: 58 },
      { id: "0JktQvQRsWSwzVPsIFNnBd", name: "Kinesphere", artist: "Solomun", plays: 47 },
      { id: "5casx9bgvIoxPJ4jN6cLfX", name: "You Are My High", artist: "MAXI MERAKI", plays: 43 },
      { id: "2TrY7JObDgtkXxsZbUuvHr", name: "Ta Paidia Tis Skonis", artist: "Ethismos", plays: 39 },
      { id: "62hqNk13CuFLOpCw1cPMAF", name: "Sexy Magic", artist: "CA7RIEL & Paco Amoroso", plays: 38 },
      { id: "0zEvGhcGPgVoor1MXFIkVS", name: "Baby", artist: "ATANA", plays: 37 },
      { id: "1mZnxNzp17JrPyzDzkoiiC", name: "Loco Loco", artist: "Gordo", plays: 36 },
      { id: "35bkJJqrUSW3Wb2GY3noGi", name: "K.F.T.N", artist: "LEX", plays: 32 },
      { id: "0cM52OXovo6ygzr4kLtUie", name: "Most Precious Love (Extended Mix)", artist: "Sam Divine", plays: 32 },
      { id: "0YEHvnnW62VOWRYhS3EXUm", name: "Apocalypse (Indie Version)", artist: "Pete Tong", plays: 31 },
    ],

    topArtists: [
      { name: "Feel In'", hours: 14.7 }, { name: "DarkMatters -GR", hours: 8.9 }, { name: "LEX", hours: 6.2 },
      { name: "BICEP", hours: 4.7 }, { name: "Lofi Fruits Music", hours: 4.6 }, { name: "Moby", hours: 3.6 },
      { name: "Scratch Massive", hours: 3.5 }, { name: "Paul Kalkbrenner", hours: 3.5 }, { name: "Imiskoubria", hours: 3.4 },
      { name: "Tame Impala", hours: 3.0 },
    ],

    topAlbums: [
      { name: "It's Always The Sun", artist: "DarkMatters -GR" }, { name: "MPASTARD0S", artist: "LEX" },
      { name: "Anoigei I Skini", artist: "Feel In'" }, { name: "Ef Tou X", artist: "Feel In'" },
      { name: "Kinesphere", artist: "Solomun" }, { name: "You Are My High", artist: "MAXI MERAKI" },
      { name: "Air / Lemonder / Viper", artist: "BICEP" }, { name: "Ta Paidia Tis Skonis", artist: "Ethismos" },
      { name: "Sexy Magic", artist: "CA7RIEL & Paco Amoroso" }, { name: "Baby", artist: "ATANA" },
    ],

    records: [
      { label: "Biggest day", value: "4.8 h", sub: "Oct 13" },
      { label: "Longest streak", value: "34 days", sub: "so far" },
      { label: "New artists", value: "277", sub: "and counting", highlight: true },
      { label: "Unique tracks", value: "4,638", sub: "1,821 artists" },
      { label: "Best month", value: "October", sub: "58.4 h" },
      { label: "Fastest obsession", value: "3 days", sub: "NERAIDA" },
    ],

    weekparts: {
      weekday: { top: [{ name: "LEX", hours: 19 }, { name: "DarkMatters -GR", hours: 14 }, { name: "Feel In'", hours: 11 }], genre: "Greek Hip Hop" },
      weekend: { top: [{ name: "Adriatique", hours: 9 }, { name: "CamelPhat", hours: 7 }, { name: "Ben Böhmer", hours: 6 }], genre: "Melodic House" },
      weekendPct: 31,
    },

    // το Wrapped 2026 θα έρθει με το επόμενο export (Wrapped2026.json)
    wrapped: null,

    inferences: {
      highlighted: ["Indie music fan", "International traveler"],
      other: ["Concert goer", "Food & Drink", "Business & Finance", "Action gamer", "Cat owner 🐈", "Mid-market car buyer", "Bottled water buyer 💧"],
    },
  },
  2025: {
    year: 2025,
    source: { type: "export", note: "From your Spotify export · Jan 1 – Dec 31, 2025 · final" },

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
      { label: "Best month", value: "May", sub: "61.2 h" },
      { label: "Fastest obsession", value: "2 days", sub: "Miracle" },
    ],

    // από το Wrapped2025.json του export (υπάρχει μόνο για ορισμένες χρονιές)
    wrapped: { listeningAge: 58, decade: "early 80s", club: "Full Charge Crew", role: "Scout", clubPct: 20, topFanPct: 11, topArtist: "your #1 artist",
      minutes: 14316, days: 278, streak: 35, discovered: 348, genres: 264, artists: 1230, nightPct: 35, partyPct: 65 },


    // από το Inferences.json του export
    inferences: {
      highlighted: ["Indie music fan", "International traveler"],
      other: ["Concert goer", "Food & Drink", "Business & Finance", "Action gamer", "Cat owner 🐈", "Mid-market car buyer", "Bottled water buyer 💧"],
    },
  },
};

// Το δείγμα μιας χρονιάς. live: η τρέχουσα χρονιά (Now Playing κ.λπ.), αλλιώς κλειστή χρονιά.
// Για χρονιές χωρίς δικό τους δείγμα χρησιμοποιούμε το 2026 (live) ή το 2025, χωρίς Wrapped.
export function sampleFor(year, live) {
  const own = spotifyByYear[year];
  if (live) {
    const base = own?.source?.type === "live" ? own : spotifyByYear[2026];
    return { ...base, year, wrapped: own === base ? base.wrapped : null };
  }
  const base = own || spotifyByYear[2025];
  return {
    ...base,
    year,
    live: undefined,
    wrapped: own ? own.wrapped : null,
    source: { type: "export", note: `From your Spotify export · ${year}`, exportUntil: base.source?.exportUntil },
  };
}
