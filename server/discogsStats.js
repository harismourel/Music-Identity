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

    // για τη σύγκριση με το Spotify στο frontend
    ownedArtists: [...new Set(infos.flatMap((i) => (i.artists || []).map((a) => cleanArtist(a.name))))],
    ownedReleases: infos.map((i) => ({ title: i.title, artist: artistOf(i), year: i.year || null })),
  };
}
