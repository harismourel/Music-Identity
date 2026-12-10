// Αρχεία του φακέλου "Spotify Account Data" του export.
// Διαβάζουμε ΜΟΝΟ ό,τι ζητάει το dashboard (Inferences.json, WrappedXXXX.json). Τα υπόλοιπα
// αρχεία του φακέλου (πληρωμές, στοιχεία λογαριασμού κ.λπ.) δεν τα ανοίγουμε ποτέ.

import fs from "fs";
import path from "path";

// Βρίσκει ένα αρχείο με αυτό το όνομα οπουδήποτε μέσα στο dir
export function findFile(dir, name) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && entry.name === name) return full;
    if (entry.isDirectory()) {
      const found = findFile(full, name);
      if (found) return found;
    }
  }
  return null;
}

const HASH = /\s[0-9a-f]{6}$/; // π.χ. "ArtistAffinity 94aa0c"
const NOISE = /Contextual Offers|Device Listeners|Subgenre Targeting|\[|Custom Audience/;

let cache = { signature: null, data: null };

/**
 * Οι "ετικέτες" που σου έχει βάλει το Spotify για τις διαφημίσεις, καθαρισμένες:
 *  - music: μουσικά ενδιαφέροντα ("Interest | Music | Indie | ...")
 *  - interests: άλλα ενδιαφέροντα / προθέσεις αγοράς του Spotify
 *  - events: events που σε συνδέουν (Grammys κ.λπ.)
 *  - advertisers: κοινά τρίτων διαφημιστών, χωρίς διπλά ανά χώρα,
 *    με τα πιο "διαδεδομένα" (σε περισσότερες χώρες) πρώτα
 */
export function loadInferences(dir) {
  const file = findFile(dir, "Inferences.json");
  if (!file) return null;
  const stat = fs.statSync(file);
  const signature = `${file}:${stat.size}:${stat.mtimeMs}`;
  if (cache.signature === signature) return cache.data;

  const raw = JSON.parse(fs.readFileSync(file, "utf8")).inferences || [];
  const music = new Set();
  const interests = new Set();
  const events = new Set();
  const advertisers = new Map();
  let artistAffinities = 0;

  for (const label of raw) {
    const spotifyInterest = label.match(/^(Interest|Purchase Intent\*) \| ([^|]+) \| ([^|]+) \|/);
    if (spotifyInterest) {
      const [, , category, sub] = spotifyInterest.map((s) => s.trim());
      if (category === "Music") {
        if (sub !== "Music") music.add(sub);
      } else {
        interests.add(sub);
      }
      continue;
    }

    if (label.startsWith("1P_")) {
      const name = label.replace(/^1P_(Custom_)?/, "").replace(/_/g, " ").trim();
      if (name.startsWith("ArtistAffinity")) artistAffinities += 1;
      else if (name.startsWith("EventAffinity")) events.add(name.replace(/^EventAffinity\s*/, "").replace(HASH, "").replace(/\s*targeting$/i, ""));
      else if (!HASH.test(name) && !NOISE.test(name)) interests.add(name);
      continue;
    }

    if (/^3P_/i.test(label)) {
      const name = label
        .replace(/^3P_(Custom_)?/i, "")
        .replace(/\s*\[.*?\]/g, "")
        .replace(/_[A-Z]{2}$/, "") // χώρα: _UK, _IT, ...
        .replace(/_/g, " ")
        .replace(/\s+\d{1,2}-?([A-Za-z]{3,9}|\d{2})-?\d{4}$/, "") // ημερομηνία: 19-Feb-2021, 22Oct2019
        .trim();
      if (name && !name.includes(">")) advertisers.set(name, (advertisers.get(name) || 0) + 1);
    }
    // ό,τι άλλο (κωδικοί, "demographic_driver" κ.λπ.) δεν λέει κάτι: το αγνοούμε
  }

  const data = {
    total: raw.length,
    music: [...music],
    interests: [...interests],
    events: [...events],
    artistAffinities,
    advertisers: [...advertisers.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name),
  };
  cache = { signature, data };
  return data;
}

const titleCase = (text) =>
  String(text || "")
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
const idOf = (uri) => (typeof uri === "string" ? uri.split(":")[2] || null : null);
const percent = (n) => (typeof n === "number" ? Math.round(n) : null);

/**
 * Το επίσημο Wrapped μιας χρονιάς (WrappedXXXX.json), στο σχήμα της κάρτας WrappedSlider.
 * topArtistId: για να βρεθεί το όνομα από το Spotify API (το αρχείο έχει μόνο το id).
 */
export function loadWrapped(dir, year) {
  const file = findFile(dir, `Wrapped${year}.json`);
  if (!file) return null;
  const w = JSON.parse(fs.readFileSync(file, "utf8"));
  const party = w.party || {};
  const age = w.listeningAge || {};
  const club = w.clubs || {};
  return {
    listeningAge: age.listeningAge ?? null,
    decade: age.windowStartYear ? `${age.decadePhase || ""} ${String(age.windowStartYear).slice(2)}s`.trim() : null,
    club: titleCase(club.userClub),
    role: titleCase(club.role),
    clubPct: percent((club.percentInClub ?? 0) * 100),
    topFanPct: percent((w.topArtists?.topNPercentileFan ?? 0) * 100),
    topArtist: "your #1 artist",
    topArtistId: idOf(party.topArtistUri || w.topArtists?.topArtistUris?.[0]),
    minutes: party.totalNumListeningMinutes ?? Math.round((w.yearlyMetrics?.totalMsListened || 0) / 60000),
    days: party.totalNumListeningDays ?? null,
    streak: party.streakNumListeningDays ?? null,
    discovered: party.numArtistsDiscovered ?? null,
    genres: w.topGenres?.totalNumGenres ?? null,
    artists: w.topArtists?.numUniqueArtists ?? null,
    nightPct: percent(party.percentListenedNight),
    partyPct: percent(party.percentPartyTracks),
  };
}
