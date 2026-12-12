import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { createDiscogsAuth } from "./discogsAuth.js";
import { buildSummary, streamedVsOwned, buildValueAdded, buildShelfInTime, conditionOf } from "./discogsStats.js";
import { createPrices } from "./discogsPrices.js";
import { createCommunity } from "./discogsCommunity.js";
import { createSpotify } from "./spotify.js";

// Το .env διαβάζεται από τον φάκελο του project, από όπου κι αν τρέξει ο server
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const PORT = process.env.PORT || 3000;
const API = process.env.DISCOGS_API_URL || "https://api.discogs.com";
const SITE = process.env.DISCOGS_SITE_URL || "https://www.discogs.com";

const auth = createDiscogsAuth({
  apiUrl: API,
  siteUrl: SITE,
  callbackUrl: `http://localhost:${PORT}/auth/discogs/callback`,
});

// Το Spotify δέχεται μόνο 127.0.0.1 (όχι localhost) ως redirect σε http
const spotify = createSpotify({
  apiUrl: process.env.SPOTIFY_API_URL || "https://api.spotify.com/v1",
  accountsUrl: process.env.SPOTIFY_ACCOUNTS_URL || "https://accounts.spotify.com",
  redirectUri: process.env.SPOTIFY_REDIRECT_URI || `http://127.0.0.1:${PORT}/auth/spotify/callback`,
});

const app = express();
app.use(cors());

// ---------- Κλήσεις στο Discogs ----------

async function discogs(urlPath) {
  const url = `${API}${urlPath}`;
  const res = await fetch(url, { headers: auth.headersFor(url) });
  if (!res.ok) {
    const body = await res.text();
    throw Object.assign(new Error(`Discogs ${res.status} on ${urlPath}: ${body.slice(0, 200)}`), { status: res.status });
  }
  return res.json();
}

const withPage = (urlPath, page) => `${urlPath}${urlPath.includes("?") ? "&" : "?"}per_page=100&page=${page}`;

// Κατεβάζει τις υπόλοιπες σελίδες, όταν η πρώτη έχει ήδη έρθει
async function restOfPages(urlPath, key, firstPage) {
  const items = [...(firstPage[key] || [])];
  const pages = firstPage.pagination?.pages || 1;
  for (let page = 2; page <= pages; page += 1) {
    const data = await discogs(withPage(urlPath, page));
    items.push(...(data[key] || []));
  }
  return items;
}

let username = process.env.DISCOGS_USERNAME || null;
async function getUsername() {
  if (!username) username = (await discogs("/oauth/identity")).username;
  return username;
}

// ---------- Cache ----------
// Σε κάθε φόρτωση ζητάμε μόνο την 1η σελίδα συλλογής + wantlist (2 κλήσεις).
// Αν το πλήθος και ο πιο πρόσφατος δίσκος είναι ίδια με πριν, απαντάμε από την cache·
// αλλιώς ξανακατεβάζουμε τα πάντα. Έτσι μια αλλαγή στο Discogs φαίνεται αμέσως.
let cache = { fingerprint: null, data: null, releases: [], mediaFieldId: 1 };

// Τιμές marketplace ανά δίσκο (μαζεύονται αργά στο παρασκήνιο)
const prices = createPrices({ discogs, file: path.join(__dirname, "data", "discogs-prices.json") });

// Πόσοι συλλέκτες έχουν κάθε δίσκο (για το "Popular" του Your Shelf In Time)
const community = createCommunity({ discogs, file: path.join(__dirname, "data", "discogs-community.json") });

// Your Shelf In Time από την cache. Η μέτρηση συλλεκτών ξεκινάει όταν τελειώσουν οι τιμές,
// για να μην ξεπεράσουμε μαζί το όριο των 60 κλήσεων το λεπτό του Discogs.
function shelfInTime() {
  const { releases } = cache;
  const pricesBusy = prices.status().running;
  if (!pricesBusy) community.refresh(releases.map((r) => r.id));
  const status = community.status();
  return buildShelfInTime({ releases, haveOf: community.haveOf, status: { ...status, waiting: pricesBusy && !status.running } });
}

// Ποιο πεδίο της συλλογής είναι το "Media Condition" (συνήθως το 1)
async function mediaField(user) {
  const res = await discogs(`/users/${user}/collection/fields`).catch(() => null);
  return res?.fields?.find((f) => f.name === "Media Condition")?.id || 1;
}
let valueCache = { at: 0, value: null };
const VALUE_CACHE_MS = 30 * 60 * 1000; // η αξία συλλογής αλλάζει αργά

const fingerprintOf = (col, wants) =>
  [col.pagination?.items, col.releases?.[0]?.instance_id, wants.pagination?.items, wants.wants?.[0]?.id].join("|");

async function collectionValue(user) {
  if (Date.now() - valueCache.at < VALUE_CACHE_MS) return valueCache.value;
  const value = await discogs(`/users/${user}/collection/value`).catch((e) => {
    console.warn("Collection value unavailable:", e.message);
    return null;
  });
  valueCache = { at: Date.now(), value };
  return value;
}

async function loadSummary(force) {
  const user = encodeURIComponent(await getUsername());
  const colPath = `/users/${user}/collection/folders/0/releases?sort=added&sort_order=desc`;
  const wantsPath = `/users/${user}/wants?sort=added&sort_order=desc`;

  const [colFirst, wantsFirst] = await Promise.all([discogs(withPage(colPath, 1)), discogs(withPage(wantsPath, 1))]);
  const fingerprint = fingerprintOf(colFirst, wantsFirst);

  if (!force && cache.data && cache.fingerprint === fingerprint) return cache.data;

  const [releases, wants, value, mediaFieldId] = await Promise.all([
    restOfPages(colPath, "releases", colFirst),
    restOfPages(wantsPath, "wants", wantsFirst),
    collectionValue(user),
    mediaField(user),
  ]);
  const data = buildSummary({ username: decodeURIComponent(user), releases, wants, value });
  cache = { fingerprint, data, releases, mediaFieldId };
  console.log(`Discogs: loaded ${data.totalRecords} records, ${data.totalWantlist} wants`);
  return data;
}

// ---------- Routes ----------

// Η σελίδα που βλέπεις μετά από ένα επιτυχημένο login
const connectedPage = (name) => `<html><body style="background:#0b0f14;color:#fff;font-family:Arial;display:flex;align-items:center;justify-content:center;height:100vh">
  <div style="text-align:center"><h1>${name} Connected</h1><p>You can close this window and go back to the dashboard.</p></div></body></html>`;


app.get("/", (req, res) => {
  res.json({
    message: "Music Dashboard API is running.",
    discogs: auth.mode() || "not connected",
    spotify: spotify.connected() ? "connected" : "not connected",
  });
});

// Όλα τα δεδομένα της σελίδας Discogs. ?refresh=1 για πλήρη επαναφόρτωση.
app.get("/api/discogs/summary", async (req, res) => {
  try {
    const { ownedCounts, ...data } = await loadSummary(Boolean(req.query.refresh));
    const top = await spotify.topArtists().catch(() => null);
    const compare = (list) => (list ? streamedVsOwned(list, ownedCounts) : null);
    data.streamedVsOwned = top && { year: top.year, thisYear: compare(top.thisYear), allTime: compare(top.allTime) };
    // τιμές: ό,τι λείπει μαζεύεται στο παρασκήνιο· η κάρτα δείχνει όσα έχουν έρθει μέχρι τώρα
    const { releases, mediaFieldId } = cache;
    prices.refresh(releases.map((r) => ({ id: r.id, condition: conditionOf(r, mediaFieldId) })));
    data.valueAdded = buildValueAdded({ releases, priceOf: prices.priceOf, mediaFieldId, status: prices.status() });
    data.shelf = shelfInTime();
    res.json(data);
  } catch (error) {
    console.error(error.message);
    res.status(error.status === 401 ? 401 : 502).json({ error: error.message });
  }
});

// Μόνο το Value Added per Month, από την cache (χωρίς κλήσεις στο Discogs): η σελίδα το ξαναζητάει όσο μαζεύονται τιμές
app.get("/api/discogs/value", (req, res) => {
  const { releases, mediaFieldId } = cache;
  if (!releases.length) return res.status(404).json({ error: "Collection not loaded yet" });
  res.json(buildValueAdded({ releases, priceOf: prices.priceOf, mediaFieldId, status: prices.status() }));
});

// Μόνο το Your Shelf In Time, από την cache: η σελίδα το ξαναζητάει όσο μετράμε συλλέκτες
app.get("/api/discogs/shelf", (req, res) => {
  if (!cache.releases.length) return res.status(404).json({ error: "Collection not loaded yet" });
  res.json(shelfInTime());
});

// Συμβατότητα με τον παλιό κώδικα: μόνο τα δύο νούμερα
app.get("/api/discogs/stats", async (req, res) => {
  try {
    const d = await loadSummary(false);
    res.json({ username: d.username, totalRecords: d.totalRecords, totalWantlist: d.totalWantlist });
  } catch (error) {
    res.status(error.status === 401 ? 401 : 502).json({ error: error.message });
  }
});

// OAuth login: ανοίγεις αυτό το URL στον browser μία φορά
app.get("/auth/discogs", async (req, res) => {
  try {
    res.redirect(await auth.startLogin());
  } catch (error) {
    console.error(error.message);
    res.status(error.status || 500).json({ error: error.message });
  }
});

app.get("/auth/discogs/callback", async (req, res) => {
  try {
    await auth.finishLogin(req.query.oauth_token, req.query.oauth_verifier);
    username = null;
    cache = { fingerprint: null, data: null };
    res.send(connectedPage("Discogs"));
  } catch (error) {
    console.error(error.message);
    res.status(error.status || 500).json({ error: error.message });
  }
});

app.get("/auth/discogs/logout", (req, res) => {
  auth.logout();
  username = null;
  cache = { fingerprint: null, data: null };
  res.json({ message: "Discogs disconnected successfully." });
});

// ---------- Spotify ----------

function sendSpotifyError(res, error) {
  if (error.status !== 401) console.error(error.message);
  res.status(error.status === 401 ? 401 : 502).json({ error: error.message, connected: spotify.connected() });
}

// Τι παίζει τώρα (το dashboard το ρωτάει κάθε λίγα δευτερόλεπτα)
app.get("/api/spotify/now", async (req, res) => {
  try {
    res.json(await spotify.nowPlaying());
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

// Recently Played + On Repeat. ?refresh=1 αγνοεί την cache.
app.get("/api/spotify/live", async (req, res) => {
  if (!spotify.connected()) return res.json({ connected: false, configured: spotify.configured });
  try {
    res.json(await spotify.live(Boolean(req.query.refresh)));
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

// Όνομα + φωτογραφία προφίλ για το avatar
app.get("/api/spotify/me", async (req, res) => {
  if (!spotify.connected()) return res.json({ connected: false });
  try {
    res.json({ connected: true, ...(await spotify.profile()) });
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

// "What Spotify Thinks You Are": από το Inferences.json του export
app.get("/api/spotify/inferences", (req, res) => {
  try {
    const data = spotify.inferences();
    if (!data) return res.status(404).json({ error: "No Inferences.json. Put the 'Spotify Account Data' folder in data/spotify-export/" });
    res.json(data);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: error.message });
  }
});

// Όλα τα νούμερα μιας χρονιάς (export + ό,τι έχει καταγραφεί). Δεν χρειάζεται login,
// αλλά με login έρχονται και εξώφυλλα / φωτογραφίες / genres.
// Έξτρα κάρτες από το export (logs, account data, συνήθειες όλων των χρόνων)
app.get("/api/spotify/extras", (req, res) => {
  try {
    res.json(spotify.extras());
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: error.message });
  }
});

// My Evolution: όλα τα χρόνια μαζί (export + live)
app.get("/api/spotify/evolution", async (req, res) => {
  try {
    const data = await spotify.evolution();
    if (!data) return res.status(404).json({ error: "No Spotify history yet. Put your export in data/spotify-export/" });
    res.json(data);
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

// On This Day: ένα γεγονός για τη σημερινή μέρα από προηγούμενες χρονιές
// Music Radar: νέες κυκλοφορίες από τους καλλιτέχνες σου και από παρόμοιους. ?refresh=1 για ξανά από την αρχή.
app.get("/api/spotify/radar", async (req, res) => {
  try {
    const data = await spotify.radar(req.query.refresh === "1");
    if (!data) return res.status(404).json({ error: "No listening history yet" });
    res.json(data);
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

// Time Machine: Released / Born on this day, Time travel, Longest love
app.get("/api/spotify/time-machine", async (req, res) => {
  try {
    const data = await spotify.timeMachine();
    if (!data) return res.status(404).json({ error: "No listening history yet" });
    res.json(data);
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

// Your daily playlist: 10 κομμάτια σου κάθε μέρα (στο Radar)
app.get("/api/spotify/daily", async (req, res) => {
  try {
    const data = await spotify.daily();
    if (!data) return res.status(404).json({ error: "No listening history yet" });
    res.json(data);
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

// 👎 σε πρόταση του Radar: { artist }
app.post("/api/spotify/radar/dislike", express.json(), (req, res) => {
  try {
    res.json(spotify.dislike(req.body?.artist) || {});
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

app.get("/api/spotify/on-this-day", async (req, res) => {
  try {
    const data = await spotify.onThisDay();
    if (!data) return res.status(404).json({ error: "Nothing played on this day in past years" });
    res.json(data);
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

app.get("/api/spotify/years", (req, res) => {
  try {
    res.json(spotify.years());
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

app.get("/api/spotify/year/:year", async (req, res) => {
  try {
    const data = await spotify.yearStats(Number(req.params.year));
    if (!data) return res.status(404).json({ error: `No Spotify data for ${req.params.year}. Put your export in data/spotify-export/` });
    res.json(data);
  } catch (error) {
    sendSpotifyError(res, error);
  }
});

app.get("/auth/spotify", (req, res) => {
  try {
    res.redirect(spotify.authUrl());
  } catch (error) {
    console.error(error.message);
    res.status(error.status || 500).json({ error: error.message });
  }
});

app.get("/auth/spotify/callback", async (req, res) => {
  if (req.query.error) return res.status(400).json({ error: `Spotify login cancelled: ${req.query.error}` });
  try {
    await spotify.finishLogin(req.query.code, req.query.state);
    res.send(connectedPage("Spotify"));
  } catch (error) {
    console.error(error.message);
    res.status(error.status || 500).json({ error: error.message });
  }
});

app.get("/auth/spotify/logout", (req, res) => {
  spotify.logout();
  res.json({ message: "Spotify disconnected successfully." });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Discogs: ${auth.mode() || "not connected, open http://localhost:" + PORT + "/auth/discogs"}`);
  if (!spotify.configured) console.log("Spotify: add SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET to .env");
  else if (!spotify.connected()) console.log(`Spotify: not connected, open http://127.0.0.1:${PORT}/auth/spotify`);
  else console.log("Spotify: connected");
  spotify.startRecorder();
  spotify.startRadar();
  spotify.startTimeMachine();
  spotify.startDaily();
});
