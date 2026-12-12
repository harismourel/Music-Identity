// Υπολογίζει τα στατιστικά του dashboard από τις απαντήσεις του Discogs API.
// Δεν κάνει καμία κλήση δικτύου, οπότε δοκιμάζεται εύκολα με ψεύτικα δεδομένα.

// Το Discogs βάζει αριθμό σε καλλιτέχνες με ίδιο όνομα: "Röyksopp (2)" → "Röyksopp"
export const cleanArtist = (name = "") => name.replace(/\s*\(\d+\)$/, "").trim();

const artistOf = (info) => (info.artists || []).map((a) => cleanArtist(a.name)).join(", ");

// "LP", "2xLP", '12"', '7"', "CD", "Cassette" ...
export function formatOf(info) {
  const f = (info.formats || [])[0];
  if (!f) return "Other";
  const desc = f.descriptions || [];
  const qty = Number(f.qty) || 1;
  if (f.name === "Vinyl") {
    const size = ["LP", '12"', '10"', '7"'].find((d) => desc.includes(d)) || "Vinyl";
    return qty > 1 ? `${qty}x${size}` : size;
  }
  return f.name || "Other";
}

// Μετράει και επιστρέφει τα top N ως [{ name, count }]
function topCounts(values, n) {
  const counts = new Map();
  for (const v of values) if (v) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, count]) => ({ name, count }));
}

// Top N + "Other", σε ποσοστά που αθροίζουν 100
function shareWithOther(values, n) {
  const total = values.length;
  if (!total) return [];
  const top = topCounts(values, n);
  const rows = top.map((t) => ({ name: t.name, value: Math.round((t.count / total) * 100) }));
  const other = 100 - rows.reduce((s, r) => s + r.value, 0);
  if (other > 0) rows.push({ name: "Other", value: other });
  return rows;
}

// Για να ταιριάζουν τα ονόματα Spotify ↔ Discogs: χωρίς τόνους, κεφαλαία, "The" και σημεία στίξης
// Το Spotify (και καμιά φορά το Discogs) βάζει χώρα στο τέλος: "DarkMatters -GR", "Nikki (GR)", "X [UK]".
// Θέλει κενό πριν από την παύλα, για να μην κόβει ονόματα όπως "Run-DMC".
const countryTag = /(\s+-\s*[A-Z]{2,3}|\s*[([][A-Z]{2,3}[)\]])$/;

// Ελληνικά → λατινικά (greeklish), για να ταιριάζει π.χ. "ΛΕΞ" με "LEX"
const GREEK_PAIRS = [["αυ", "av"], ["ευ", "ev"], ["ου", "ou"]];
const GREEK = {
  α: "a", β: "v", γ: "g", δ: "d", ε: "e", ζ: "z", η: "i", θ: "th", ι: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x",
  ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "y", φ: "f", χ: "ch", ψ: "ps", ω: "o",
};
// Διαφορές γραφής που αγνοούμε (ίδιες και στις δύο πλευρές): Imiskoubria = Ημισκούμπρια, Pavlidis = Pavlides κ.λπ.
const FOLDS = [[/mp/g, "b"], [/nt/g, "d"], [/gk/g, "g"], [/ks/g, "x"], [/ph/g, "f"], [/h/g, ""], [/[eo]i/g, "i"], [/ou/g, "u"], [/y/g, "i"], [/w/g, "o"], [/(.)\1+/g, "$1"]];

export const artistKey = (name = "") => {
  let key = cleanArtist(name)
    .replace(countryTag, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/^the\s+|,\s*the$/g, "");
  for (const [gr, lat] of GREEK_PAIRS) key = key.replaceAll(gr, lat);
  key = [...key].map((c) => GREEK[c] ?? c).join("").replace(/[^\p{L}\p{N}]/gu, "");
  for (const [from, to] of FOLDS) key = key.replace(from, to);
  return key;
};

// Οι top καλλιτέχνες του Spotify, με το πόσους δίσκους τους έχεις (0 = λείπει από τη συλλογή)
export function streamedVsOwned(top, ownedCounts) {
  return top.map((a) => ({ ...a, owned: ownedCounts[artistKey(a.name)] || 0 }));
}

// "€4,870.00" → 4870
export const parseMoney = (s) => (s ? Math.round(Number(String(s).replace(/[^0-9.]/g, ""))) : null);

/**
 * @param {object[]} releases  τα στοιχεία `releases` της συλλογής (όλες οι σελίδες)
 * @param {object[]} wants     τα στοιχεία `wants` της wantlist (όλες οι σελίδες)
 * @param {object|null} value  η απάντηση του /collection/value
 * @param {number} now         για δοκιμές
 */
export function buildSummary({ username, releases, wants, value, now = Date.now() }) {
  const infos = releases.map((r) => r.basic_information || {});
  const thisYear = new Date(now).getFullYear();

  // Πόσοι δίσκοι προστέθηκαν κάθε χρονιά
  const perYear = new Map();
  for (const r of releases) {
    const y = r.date_added ? new Date(r.date_added).getFullYear() : null;
    if (y) perYear.set(y, (perYear.get(y) || 0) + 1);
  }
  const years = [...perYear.keys()].sort();
  const growth = years.map((y) => ({ year: String(y), records: perYear.get(y) }));
  let running = 0;
  const recordsTrend = growth.map((g) => (running += g.records));

  // Δεκαετίες κυκλοφορίας (year = 0 σημαίνει άγνωστο)
  const decadeCounts = new Map();
  for (const i of infos) {
    if (!i.year) continue;
    const d = Math.floor(i.year / 10) * 10;
    decadeCounts.set(d, (decadeCounts.get(d) || 0) + 1);
  }
  const decades = [...decadeCounts.keys()]
    .sort()
    .map((d) => ({ decade: `${String(d).slice(2)}s`, records: decadeCounts.get(d) }));

  // Styles (ή genres αν ο δίσκος δεν έχει styles)
  const styleValues = infos.flatMap((i) => (i.styles?.length ? i.styles : i.genres || []));

  const dated = infos.filter((i) => i.year);
  const oldest = dated.sort((a, b) => a.year - b.year)[0];

  return {
    live: true,
    username,
    totalRecords: releases.length,
    addedThisYear: perYear.get(thisYear) || 0,
    recordsTrend,
    growth,

    value: value
      ? { median: parseMoney(value.median), min: parseMoney(value.minimum), max: parseMoney(value.maximum) }
      : null,

    totalWantlist: wants.length,
    wantlist: wants.map((w) => {
      const i = w.basic_information || {};
      return { id: w.id, title: i.title, artist: artistOf(i), year: i.year || null, format: formatOf(i), image: i.thumb || null };
    }),

    styles: shareWithOther(styleValues, 5),
    decades,
    labels: topCounts(infos.map((i) => i.labels?.[0]?.name), 6).map((l) => ({ name: l.name, records: l.count })),
    formats: topCounts(infos.map(formatOf), 4).map((f) => ({ name: f.name, records: f.count })),
    oldestPressing: oldest ? { year: oldest.year, title: `${artistOf(oldest)} – ${oldest.title}` } : null,
    totalArtists: new Set(infos.flatMap((i) => (i.artists || []).map((a) => cleanArtist(a.name)))).size,

    // για τη σύγκριση με το Spotify: πόσοι δίσκοι ανά καλλιτέχνη
    ownedCounts: infos.reduce((counts, i) => {
      // και το όνομα όπως γράφεται στον δίσκο (anv), αν διαφέρει
      const keys = (i.artists || []).flatMap((a) => [artistKey(a.name), a.anv && artistKey(a.anv)]).filter(Boolean);
      for (const key of new Set(keys)) counts[key] = (counts[key] || 0) + 1;
      return counts;
    }, {}),
    ownedReleases: infos.map((i) => ({ title: i.title, artist: artistOf(i), year: i.year || null })),
  };
}

// "Near Mint (NM or M-)" → "NM", "Very Good Plus (VG+)" → "VG+"
const shortCondition = (c) => c?.match(/\(([^)\s]+)/)?.[1] || null;

// Η κατάσταση του δίσκου (Media Condition) από τα notes της συλλογής
export const conditionOf = (release, mediaFieldId) => release.notes?.find((n) => n.field_id === mediaFieldId)?.value || null;

/**
 * Value Added per Month: πόσους δίσκους πρόσθεσες κάθε μήνα και πόσο αξίζουν σήμερα,
 * και οι 5 πιο ακριβοί δίσκοι της συλλογής.
 * @param {(id, condition) => {price, currency, source}|null} priceOf  από το discogsPrices
 */
export function buildValueAdded({ releases, priceOf, mediaFieldId, status, now = Date.now() }) {
  // Όσο δεν έχει μπει δίσκος στη νέα χρονιά (π.χ. αρχές Ιανουαρίου), δείχνουμε την προηγούμενη
  const addedIn = (y) => releases.some((r) => r.date_added && new Date(r.date_added).getFullYear() === y);
  const current = new Date(now).getFullYear();
  const year = addedIn(current) || !addedIn(current - 1) ? current : current - 1;
  const rows = releases.map((r) => {
    const i = r.basic_information || {};
    const condition = conditionOf(r, mediaFieldId);
    const p = priceOf(r.id, condition);
    return {
      added: r.date_added ? new Date(r.date_added) : null,
      price: p?.price ?? null,
      currency: p?.currency || null,
      source: p?.source || null,
      checked: Boolean(p),
      title: i.title,
      artist: artistOf(i),
      format: formatOf(i),
      year: i.year || null,
      condition: shortCondition(condition),
      image: i.thumb || null,
    };
  });

  const months = Array.from({ length: 12 }, (_, m) => ({ month: m, records: 0, value: 0 }));
  const thisYear = rows.filter((r) => r.added?.getFullYear() === year);
  for (const r of thisYear) {
    months[r.added.getMonth()].records += 1;
    months[r.added.getMonth()].value += r.price || 0;
  }

  // το νόμισμα που εμφανίζεται πιο συχνά (συνήθως EUR)
  const currencies = rows.map((r) => r.currency).filter(Boolean);
  const currency = currencies.sort((a, b) => currencies.filter((c) => c === b).length - currencies.filter((c) => c === a).length)[0] || "EUR";

  return {
    year,
    currency,
    months,
    total: thisYear.reduce((s, r) => s + (r.price || 0), 0),
    records: thisYear.length,
    unpriced: thisYear.filter((r) => r.checked && r.price == null).length,
    pending: thisYear.filter((r) => !r.checked).length,
    suggested: rows.some((r) => r.source === "suggested"),
    top: rows
      .filter((r) => r.price != null)
      .sort((a, b) => b.price - a.price)
      .slice(0, 5)
      .map(({ title, artist, format, year: y, condition, image, price }) => ({ title, artist, format, year: y, condition, image, price })),
    collectionTotal: rows.reduce((s, r) => s + (r.price || 0), 0),
    status,
  };
}


const ROUND_AGES = [10, 20, 25, 30, 40, 50, 60, 70];

/**
 * Your Shelf In Time: οι δίσκοι της συλλογής σου σε σχέση με τον χρόνο.
 *  - birthdays: όσοι κλείνουν στρογγυλά χρόνια φέτος (10, 20, 25, 30…), ο πιο παλιός πρώτος
 *  - oldest:    οι πιο παλιοί δίσκοι (χρονιά κυκλοφορίας)
 *  - popular:   όσοι έχουν οι περισσότεροι συλλέκτες στο Discogs (το "have" κάθε δίσκου)
 * @param {(id: number) => number|null} haveOf  πόσοι συλλέκτες έχουν τον δίσκο (από την cache)
 * @param {object} status                       η πρόοδος της μέτρησης συλλεκτών
 */
export function buildShelfInTime({ releases, haveOf = () => null, status = null, now = Date.now(), top = 5 }) {
  const year = new Date(now).getFullYear();
  const seen = new Set();
  const records = [];
  for (const r of releases) {
    const i = r.basic_information || {};
    if (seen.has(r.id)) continue; // ίδιος δίσκος δύο φορές στη συλλογή
    seen.add(r.id);
    records.push({
      id: r.id,
      title: i.title,
      artist: artistOf(i),
      format: formatOf(i),
      year: i.year || null,
      image: i.cover_image || i.thumb || null,
      have: haveOf(r.id),
    });
  }

  const dated = records.filter((r) => r.year && r.year <= year);
  const byAge = (a, b) => a.year - b.year || a.title.localeCompare(b.title);
  const roundBirthdays = dated
    .map((r) => ({ ...r, age: year - r.year }))
    .filter((r) => ROUND_AGES.includes(r.age))
    .sort(byAge);
  const oldest = [...dated].sort(byAge);
  const counted = records.filter((r) => r.have != null);
  // eslint-disable-next-line no-unused-vars
  const strip = ({ have, ...r }) => r; // το have χρειάζεται μόνο στο popular

  return {
    year,
    total: records.length,
    birthdays: { count: roundBirthdays.length, items: roundBirthdays.slice(0, top).map(strip) },
    oldest: {
      items: oldest.slice(0, top).map(strip),
      oldestAge: oldest.length ? year - oldest[0].year : null,
      averageYear: dated.length ? Math.round(dated.reduce((s, r) => s + r.year, 0) / dated.length) : null,
    },
    popular: {
      items: counted.sort((a, b) => b.have - a.have).slice(0, top),
      counted: counted.length,
      status,
    },
  };
}
