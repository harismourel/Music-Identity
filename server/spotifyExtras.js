// Οι "έξτρα" κάρτες από το Spotify export: logs και account data.
//
// Διαβάζουμε ΜΟΝΟ αυτά τα αρχεία, και από αυτά μόνο τα πεδία που δείχνει η σελίδα:
//   Technical Log Information: AudioRouteSegmentEnd, ExternalAccessoryRemoteInteraction
//   Account Data:              Marquee, Playlist*.json
// Ποτέ device ids, IP, στοιχεία λογαριασμού ή άλλους χρήστες.

import fs from "fs";
import path from "path";
import { findFile } from "./spotifyAccount.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const COUNTRY_NAMES = new Intl.DisplayNames(["en"], { type: "region" });

const round1 = (n) => Math.round(n * 10) / 10;
const pctOf = (part, total) => (total ? round1((part / total) * 100) : 0);
const countBy = (items, keyOf) => {
  const out = {};
  for (const it of items) {
    const key = keyOf(it);
    if (key != null) out[key] = (out[key] || 0) + 1;
  }
  return out;
};
const topEntries = (counts, n) => Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, n);

// "2026-10-04" → "Oct 4" · με year: "Oct 4, 2026"
const shortDate = (date, withYear = false) => {
  const [y, m, d] = String(date).slice(0, 10).split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
};
// "Aug – Dec 2026" από δύο ημερομηνίες
const monthRange = (from, to) => {
  if (!from || !to) return null;
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  const left = fy === ty ? MONTHS[fm - 1] : `${MONTHS[fm - 1]} ${fy}`;
  return fy === ty && fm === tm ? `${MONTHS[tm - 1]} ${ty}` : `${left} – ${MONTHS[tm - 1]} ${ty}`;
};
const countryName = (code) => {
  try {
    return COUNTRY_NAMES.of(code) || code;
  } catch {
    return code;
  }
};

function readJson(file) {
  try {
    return file ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  } catch {
    return null;
  }
}
// Ημερομηνία (YYYY-MM-DD) από τα διάφορα πεδία χρόνου των logs
const dayOf = (r) => String(r.timestamp_utc || r.message_timestamp || r.context_time || "").slice(0, 10);
function rangeOf(records) {
  const days = records.map(dayOf).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  return { from: days[0] || null, to: days.at(-1) || null };
}

// ---------- Μόνο για τη χρονιά του export (logs) ----------

// Όνομα και είδος συσκευής ήχου. Βγάζουμε το όνομα του κατόχου ("AirPods-Name" → "AirPods").
function gearOf(route) {
  const type = String(route.message_current_route_type || "");
  let name = String(route.message_current_route_name || "").trim();
  if (type === "Speaker") return { name: "Phone speaker", kind: "phone" };
  if (type === "Receiver") return { name: "Phone earpiece", kind: "phone" };
  name = name
    .replace(/^.+?['’]s\s+/i, "") // "Name's AirPods"
    .replace(/^(AirPods(?: Pro| Max)?|Galaxy Buds\S*|Beats \S+)[\s-].*$/i, "$1") // "AirPods-Name"
    .replace(/^(Ηχεία|Speakers)\s+/i, "")
    .trim();
  if (!name) return null;
  let kind = "speaker";
  if (/airpods|buds|headphone|earphone|beats|ακουστ/i.test(name)) kind = "headphones";
  else if (/\btv\b|television/i.test(name)) kind = "tv";
  else if (/macbook|imac|mac mini|laptop|pc/i.test(name) || type === "built_in-speakers") kind = "computer";
  else if (/car|carplay/i.test(name)) kind = "car";
  return { name, kind };
}

function gear(routes, remote) {
  if (!routes?.length) return null;
  const counts = {};
  const kinds = {};
  for (const r of routes) {
    const g = gearOf(r);
    if (!g) continue;
    counts[g.name] = (counts[g.name] || 0) + 1;
    kinds[g.name] = g.kind;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const actions = countBy(remote || [], (r) => r.message_action || null);
  const range = rangeOf(routes);
  return {
    range: monthRange(range.from, range.to),
    devices: topEntries(counts, 6).map(([name, n]) => ({ name, kind: kinds[name], pct: pctOf(n, total) })),
    controls: { skips: actions.skip_to_next || 0, pauses: actions.pause || 0, back: actions.skip_to_previous || 0 },
  };
}

// Marquee.json: σε ποια ομάδα ακροατών σε βάζει το Spotify για κάθε καλλιτέχνη
function superfan(marquee) {
  if (!Array.isArray(marquee) || !marquee.length) return null;
  const bySegment = (s) => marquee.filter((m) => String(m.segment).toLowerCase() === s);
  return {
    superArtists: bySegment("super listeners").map((m) => m.artistName),
    moderate: bySegment("moderate listeners").length,
    light: bySegment("light listeners").length,
    previous: bySegment("previously active listeners").length,
  };
}

// ---------- Όλα τα χρόνια (από το ιστορικό) ----------

function howYouPlay(h) {
  if (!h) return null;
  const pick = (counts, map) =>
    map.map(([key, label, reasons]) => ({ key, label, pct: Math.round(pctOf(reasons.reduce((s, r) => s + (counts[r] || 0), 0), h.total)) }));
  return {
    plays: h.total,
    start: pick(h.start, [["picked", "you picked it", ["clickrow"]], ["skipped", "skipped to it", ["fwdbtn"]], ["auto", "autoplay", ["trackdone"]]]),
    end: pick(h.end, [["stopped", "you stopped", ["endplay"]], ["skipped", "skipped", ["fwdbtn"]], ["done", "played to the end", ["trackdone"]]]),
    shufflePct: Math.round(pctOf(h.shuffle, h.total)),
    offlinePct: Math.round(pctOf(h.offline, h.total)),
    privatePlays: h.incognito,
  };
}

function devicesByYear(h) {
  if (!h) return null;
  return Object.keys(h.devices)
    .sort()
    .map((year) => {
      const ms = h.devices[year];
      const total = Object.values(ms).reduce((a, b) => a + b, 0);
      const row = { year: Number(year) };
      for (const [kind, v] of Object.entries(ms)) {
        const p = Math.round(pctOf(v, total));
        if (p > 0) row[kind] = p;
      }
      return row;
    });
}

function countries(h) {
  if (!h) return null;
  const list = Object.entries(h.countries).sort((a, b) => b[1].plays - a[1].plays);
  if (!list.length) return null;
  const total = list.reduce((s, [, c]) => s + c.plays, 0);
  return list.slice(0, 6).map(([code, c], i) => {
    const days = (Date.parse(c.last) - Date.parse(c.first)) / 86400000;
    if (i === 0) {
      return { code, name: countryName(code), sub: `home · ${c.first.slice(0, 4)} → today`, value: `${round1(pctOf(c.plays, total))}%` };
    }
    const span = c.first === c.last ? shortDate(c.first, true) : `${shortDate(c.first, c.first.slice(0, 4) !== c.last.slice(0, 4))} – ${shortDate(c.last, true)}`;
    return { code, name: countryName(code), sub: `${span} · ${c.plays} plays`, value: days <= 60 ? "trip" : `${c.plays} plays` };
  });
}

// Playlist1.json, Playlist2.json, ...: μόνο όνομα και πλήθος τραγουδιών
function playlists(dir) {
  const files = [];
  for (let i = 1; i < 50; i += 1) {
    const file = findFile(dir, `Playlist${i}.json`);
    if (!file) break;
    files.push(file);
  }
  const all = files.flatMap((f) => readJson(f)?.playlists || []);
  if (!all.length) return null;
  const sized = all.map((p) => ({ name: p.name, count: (p.items || []).length })).sort((a, b) => b.count - a.count);
  return { total: sized.length, songs: sized.reduce((s, p) => s + p.count, 0), top: sized.slice(0, 6) };
}

// ---------- Όλα μαζί ----------

const LOG_FILES = ["AudioRouteSegmentEnd", "ExternalAccessoryRemoteInteraction"];
const ACCOUNT_FILES = ["Marquee", "Playlist1"];

let cache = { key: null, data: null };

/**
 * habits: τα σύνολα από το ιστορικό (loadExport().habits)
 * Επιστρέφει { year, recent: {...κάρτες της χρονιάς του export}, allTime: {...κάρτες για το My Evolution} }
 */
export function loadExtras(dir, habits, exportEnd) {
  const paths = Object.fromEntries([...LOG_FILES, ...ACCOUNT_FILES].map((n) => [n, findFile(dir, `${n}.json`)]));
  const key = [
    exportEnd,
    habits?.total,
    ...Object.values(paths).map((f) => (f ? `${f}:${fs.statSync(f).mtimeMs}` : "-")),
  ].join("|");
  if (cache.key === key) return cache.data;

  const read = (name) => readJson(paths[name]);
  const recent = {
    gear: gear(read("AudioRouteSegmentEnd"), read("ExternalAccessoryRemoteInteraction")),
    superfan: superfan(read("Marquee")),
  };
  const allTime = {
    howYouPlay: howYouPlay(habits),
    devicesByYear: devicesByYear(habits),
    countries: countries(habits),
    playlists: playlists(paths.Playlist1 ? path.dirname(paths.Playlist1) : dir),
  };
  const data = { year: exportEnd ? Number(exportEnd.slice(0, 4)) : null, recent, allTime };
  cache = { key, data };
  return data;
}
