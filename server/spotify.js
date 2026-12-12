// Σύνδεση με το Spotify Web API.
//
// 1. Φτιάχνεις app στο developer.spotify.com → Dashboard → Create app,
//    με Redirect URI: http://127.0.0.1:3000/auth/spotify/callback
// 2. Βάζεις SPOTIFY_CLIENT_ID και SPOTIFY_CLIENT_SECRET στο .env
// 3. Ανοίγεις μία φορά το http://127.0.0.1:3000/auth/spotify για login.
//    Το token σώζεται στο server/spotify-token.json και ανανεώνεται μόνο του.
//
// Ο server καταγράφει ό,τι ακούς (recently-played) στο server/data/spotify-plays.json,
// γιατί το Spotify κρατάει μόνο τα τελευταία 50 τραγούδια.

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { loadExport, recordedAfter, buildYear, buildGenres, buildOnThisDay, finishWeekparts } from "./spotifyStats.js";
import { buildEvolution } from "./spotifyEvolution.js";
import { loadInferences, loadWrapped } from "./spotifyAccount.js";
import { loadExtras } from "./spotifyExtras.js";
import { buildRadar, norm, artistGenre, athensDate } from "./radar.js";
import { createMusicBrainz } from "./musicbrainz.js";
import { TIME_MACHINE, library, releasedToday, forgottenGem, lookupOrder, monthlyTop, longestLove } from "./timeMachine.js";
import { createDeezer } from "./deezer.js";
import { DAILY, broadGenre, buildDailyPlaylist, recentKeys, trackStats } from "./dailyPlaylist.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_FILE = path.join(__dirname, "spotify-token.json");
const PLAYS_FILE = path.join(__dirname, "data", "spotify-plays.json");
const LAST_SEEN_FILE = path.join(__dirname, "data", "spotify-last-seen.json");
const META_FILE = path.join(__dirname, "data", "spotify-meta.json"); // εξώφυλλα, φωτογραφίες, genres ανά id
const DEEZER_IDS_FILE = path.join(__dirname, "data", "deezer-artists.json"); // όνομα καλλιτέχνη → Deezer id
const RADAR_FILE = path.join(__dirname, "data", "radar.json"); // η τελευταία σάρωση, για να μη ξαναγίνεται σε restart
const MUSICBRAINZ_FILE = path.join(__dirname, "data", "musicbrainz.json"); // ημερομηνίες κυκλοφορίας / γέννησης
const DEEZER_GENRES_FILE = path.join(__dirname, "data", "deezer-genres.json"); // είδος ανά καλλιτέχνη (για να κόβουμε το Rap)
const RADAR_DISLIKES_FILE = path.join(__dirname, "data", "radar-dislikes.json"); // όσους πάτησες 👎
const DAILY_FILE = path.join(__dirname, "data", "daily-playlist.json"); // η playlist κάθε μέρας (για να μην ξαναβγαίνουν τα ίδια)
const EXPORT_DIR = process.env.SPOTIFY_EXPORT_DIR || path.join(__dirname, "..", "data", "spotify-export");

const SCOPES = [
  "user-read-currently-playing",
  "user-read-playback-state",
  "user-read-recently-played",
  "user-top-read",
].join(" ");

const RECORD_EVERY_MS = 30 * 60 * 1000; // κάθε 30 λεπτά: 50 τραγούδια φτάνουν για ~2,5 ώρες ακρόασης
const NOW_CACHE_MS = 3000;
const LIVE_CACHE_MS = 60 * 1000;

// ---------- Μικρά βοηθητικά ----------

function readJson(file, fallback) {
  try {
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
  } catch (error) {
    console.warn(`Could not read ${path.basename(file)}:`, error.message);
    return fallback;
  }
}

// Γράφει πρώτα σε προσωρινό αρχείο, ώστε ένα κρασάρισμα να μη χαλάσει το υπάρχον
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

const smallestImage = (images = []) => [...images].sort((a, b) => (a.width || 0) - (b.width || 0))[0]?.url || null;
const biggestImage = (images = []) => [...images].sort((a, b) => (b.width || 0) - (a.width || 0))[0]?.url || null;
const artistsOf = (track) => (track.artists || []).map((a) => a.name).join(", ");

// Ένα τραγούδι όπως το χρειάζεται το dashboard
function simplifyTrack(track) {
  return {
    id: track.id,
    name: track.name,
    artist: artistsOf(track),
    mainArtist: track.artists?.[0]?.name || "",
    artistId: track.artists?.[0]?.id || null,
    album: track.album?.name || "",
    albumId: track.album?.id || null,
    image: smallestImage(track.album?.images),
    durationMs: track.duration_ms,
  };
}

// ---------- Spotify ----------

export function createSpotify({ apiUrl, accountsUrl, redirectUri }) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const configured = Boolean(clientId && clientSecret);

  let token = readJson(TOKEN_FILE, null);
  const pendingStates = new Set();
  let nowCache = { at: 0, data: null };
  let liveCache = { at: 0, data: null };
  let lastSync = null;
  // Το τελευταίο τραγούδι που είδαμε να παίζει. Το recently-played του Spotify
  // βάζει ένα τραγούδι μόνο μετά από ~30" ακρόασης και με καθυστέρηση, οπότε
  // όταν κλείσεις το Spotify δείχνουμε αυτό στο "Last played".
  let lastSeen = readJson(LAST_SEEN_FILE, null);
  let lastSeenWrittenAt = 0;

  const connected = () => Boolean(configured && token?.refresh_token);

  // ----- OAuth (Authorization Code) -----

  function authUrl() {
    if (!configured) {
      throw Object.assign(new Error("Missing SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET in .env"), { status: 500 });
    }
    const state = crypto.randomBytes(12).toString("hex");
    pendingStates.add(state);
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      scope: SCOPES,
      redirect_uri: redirectUri,
      state,
    });
    return `${accountsUrl}/authorize?${params}`;
  }

  async function tokenRequest(params) {
    const res = await fetch(`${accountsUrl}/api/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      },
      body: new URLSearchParams(params),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw Object.assign(new Error(`Spotify token error: ${body.error_description || body.error || res.status}`), {
        status: res.status === 400 ? 401 : 502,
      });
    }
    return body;
  }

  function saveToken(body) {
    token = {
      access_token: body.access_token,
      // Το Spotify δεν στέλνει πάντα νέο refresh_token: τότε κρατάμε το παλιό
      refresh_token: body.refresh_token || token?.refresh_token,
      expires_at: Date.now() + (body.expires_in || 3600) * 1000,
    };
    writeJson(TOKEN_FILE, token);
  }

  async function finishLogin(code, state) {
    if (!code || !pendingStates.has(state)) {
      throw Object.assign(new Error("Invalid or expired login. Open /auth/spotify again."), { status: 400 });
    }
    pendingStates.delete(state);
    saveToken(await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri }));
    nowCache = { at: 0, data: null };
    liveCache = { at: 0, data: null };
    profileCache = { at: 0, data: null };
    record().catch((e) => console.warn("Spotify recorder:", e.message));
  }

  function logout() {
    token = null;
    if (fs.existsSync(TOKEN_FILE)) fs.unlinkSync(TOKEN_FILE);
    nowCache = { at: 0, data: null };
    liveCache = { at: 0, data: null };
  }

  async function accessToken() {
    if (!connected()) throw Object.assign(new Error("Spotify not connected"), { status: 401 });
    if (!token.access_token || Date.now() > token.expires_at - 60 * 1000) {
      saveToken(await tokenRequest({ grant_type: "refresh_token", refresh_token: token.refresh_token }));
    }
    return token.access_token;
  }

  // GET στο Web API. Επιστρέφει null για 204 (π.χ. δεν παίζει τίποτα).
  async function api(urlPath, retried = false) {
    const res = await fetch(`${apiUrl}${urlPath}`, { headers: { Authorization: `Bearer ${await accessToken()}` } });
    if (res.status === 204) return null;
    if (res.status === 401 && !retried) {
      token.expires_at = 0; // το token έληξε νωρίτερα: ανανέωση και ξανά
      return api(urlPath, true);
    }
    if (!res.ok) {
      const body = await res.text();
      const wait = res.headers.get("retry-after");
      const note = wait ? ` (rate limited, retry after ${wait}s)` : "";
      throw Object.assign(new Error(`Spotify ${res.status} on ${urlPath}${note}: ${body.slice(0, 200)}`), {
        status: res.status,
      });
    }
    return res.json();
  }

  // ----- Καταγραφή ακροάσεων -----

  function loadPlays() {
    return readJson(PLAYS_FILE, []);
  }

  // Προσθέτει τα νέα από το recently-played, χωρίς διπλά (κλειδί: playedAt)
  function mergePlays(items) {
    const plays = loadPlays();
    const seen = new Set(plays.map((p) => p.playedAt));
    const fresh = items
      .filter((it) => it.track && !seen.has(it.played_at))
      .map((it) => ({ playedAt: it.played_at, ...simplifyTrack(it.track) }));
    if (fresh.length) {
      plays.push(...fresh);
      plays.sort((a, b) => a.playedAt.localeCompare(b.playedAt));
      writeJson(PLAYS_FILE, plays);
    }
    lastSync = new Date().toISOString();
    return { added: fresh.length, total: plays.length };
  }

  async function record() {
    if (!connected()) return null;
    const data = await api("/me/player/recently-played?limit=50");
    const result = mergePlays(data?.items || []);
    if (result.added) console.log(`Spotify: recorded ${result.added} new plays (${result.total} total)`);
    return result;
  }

  function startRecorder() {
    const run = () => record().catch((e) => console.warn("Spotify recorder:", e.message));
    run();
    setInterval(run, RECORD_EVERY_MS);
  }

  // ----- Δεδομένα για το dashboard -----

  // Κρατάει το τραγούδι που παίζει, με την ώρα που το είδαμε τελευταία φορά.
  // Γράφει στο αρχείο μόνο όταν αλλάζει τραγούδι ή κάθε 1 λεπτό.
  function rememberLastSeen(current) {
    const { name, artist, album, image, durationMs, device, deviceType } = current;
    const same = lastSeen?.name === name && lastSeen?.artist === artist;
    lastSeen = { name, artist, album, image, durationMs, device, deviceType, playedAt: new Date().toISOString() };
    if (!same || Date.now() - lastSeenWrittenAt > 60 * 1000) {
      writeJson(LAST_SEEN_FILE, lastSeen);
      lastSeenWrittenAt = Date.now();
    }
  }

  // Τι παίζει τώρα. status: playing | paused | idle (idle → το τελευταίο τραγούδι)
  async function nowPlaying() {
    if (Date.now() - nowCache.at < NOW_CACHE_MS) return nowCache.data;

    const player = await api("/me/player?additional_types=episode");
    let data;
    if (player?.item) {
      const it = player.item;
      const isEpisode = it.type === "episode";
      data = {
        status: player.is_playing ? "playing" : "paused",
        name: it.name,
        artist: isEpisode ? it.show?.name || "" : artistsOf(it),
        album: isEpisode ? "Podcast" : it.album?.name || "",
        image: biggestImage(isEpisode ? it.images : it.album?.images),
        progressMs: player.progress_ms || 0,
        durationMs: it.duration_ms || 0,
        device: player.device?.name || null,
        deviceType: player.device?.type || null,
      };
      rememberLastSeen(data);
    } else {
      const recent = await api("/me/player/recently-played?limit=1");
      const last = recent?.items?.[0];
      const fromHistory = last
        ? { ...simplifyTrack(last.track), image: biggestImage(last.track.album?.images), playedAt: last.played_at }
        : null;
      // ό,τι είναι πιο πρόσφατο: το ιστορικό του Spotify ή αυτό που είδαμε εμείς να παίζει
      const newest = [fromHistory, lastSeen].filter(Boolean).sort((a, b) => b.playedAt.localeCompare(a.playedAt))[0];
      data = newest ? { status: "idle", ...newest } : { status: "idle", name: null };
    }
    data.fetchedAt = Date.now();
    nowCache = { at: Date.now(), data };
    return data;
  }

  // Recently Played + On Repeat (top tracks τελευταίων 4 εβδομάδων). Ενημερώνει και την καταγραφή.
  async function live(force) {
    if (!force && Date.now() - liveCache.at < LIVE_CACHE_MS) return liveCache.data;

    const [recent, top] = await Promise.all([
      api("/me/player/recently-played?limit=50"),
      api("/me/top/tracks?time_range=short_term&limit=10"),
    ]);
    const { total } = mergePlays(recent?.items || []);

    const data = {
      connected: true,
      lastSync,
      recordedPlays: total,
      recent: (recent?.items || []).slice(0, 10).map((it) => ({ playedAt: it.played_at, ...simplifyTrack(it.track) })),
      onRepeat: (top?.items || []).map(simplifyTrack),
    };
    liveCache = { at: Date.now(), data };
    return data;
  }

  // ----- Προφίλ (όνομα + φωτογραφία για το avatar) -----

  let profileCache = { at: 0, data: null };
  async function profile() {
    if (Date.now() - profileCache.at < 60 * 60 * 1000) return profileCache.data;
    const me = await api("/me");
    const data = { name: me?.display_name || me?.id || "", image: smallestImage(me?.images) };
    profileCache = { at: Date.now(), data };
    return data;
  }

  // ----- Στατιστικά χρονιάς (export + καταγραφή) -----

  let meta = readJson(META_FILE, { tracks: {}, artists: {} });
  let enrichWarned = false;
  let yearCache = new Map();

  const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

  // Φέρνει από το API ό,τι δεν έχουμε ήδη στο server/data/spotify-meta.json
  async function fetchMeta(trackIds) {
    // released: ημερομηνία του άλμπουμ στο Spotify (χρειάζεται για τη σειρά αναζήτησης του Time Machine)
    const missingTracks = [...new Set(trackIds.filter((id) => id && (!meta.tracks[id] || meta.tracks[id].released === undefined)))];
    for (const ids of chunks(missingTracks, 50)) {
      const data = await api(`/tracks?ids=${ids.join(",")}`);
      for (const t of data?.tracks || []) {
        if (t) meta.tracks[t.id] = { image: smallestImage(t.album?.images), artistId: t.artists?.[0]?.id || null, released: t.album?.release_date || null };
      }
    }
    const artistIds = trackIds.map((id) => meta.tracks[id]?.artistId);
    const missingArtists = [...new Set(artistIds.filter((id) => id && !meta.artists[id]))];
    for (const ids of chunks(missingArtists, 50)) {
      const data = await api(`/artists?ids=${ids.join(",")}`);
      for (const a of data?.artists || []) {
        if (a) meta.artists[a.id] = { name: a.name, image: smallestImage(a.images), genres: a.genres || [] };
      }
    }
    if (missingTracks.length || missingArtists.length) writeJson(META_FILE, meta);
  }

  // Εικόνες και genres. Αν το API δεν απαντήσει, τα στατιστικά μένουν χωρίς αυτά.
  async function enrich(stats) {
    if (!connected()) return stats;
    const ids = [
      ...stats.topTracks.map((t) => t.id),
      ...stats.topAlbums.map((a) => a.trackId),
      ...stats.artistWeights.map((a) => a.trackId),
      ...(stats.weekparts ? [...stats.weekparts.weekday.weights, ...stats.weekparts.weekend.weights].map((a) => a.trackId) : []),
    ];
    try {
      await fetchMeta(ids);
    } catch (error) {
      if (!enrichWarned) console.warn("Spotify: no images/genres for stats:", error.message);
      enrichWarned = true;
      return stats;
    }
    const trackImage = (id) => meta.tracks[id]?.image || null;
    const artistOf = (trackId) => meta.artists[meta.tracks[trackId]?.artistId];

    const topTracks = stats.topTracks.map((t) => ({ ...t, image: trackImage(t.id) }));
    const topAlbums = stats.topAlbums.map((a) => ({ ...a, image: trackImage(a.trackId) }));
    const topArtists = stats.topArtists.map((a) => ({ ...a, image: artistOf(a.trackId)?.image || null }));
    const genres = buildGenres(stats.artistWeights, (a) => artistOf(a.trackId)?.genres);
    const weekparts = finishWeekparts(
      stats.weekparts,
      (weights) => buildGenres(weights, (a) => artistOf(a.trackId)?.genres)?.topGenre.name || null,
      (trackId) => artistOf(trackId)?.image || null,
    );
    return {
      ...stats,
      weekparts,
      topTracks,
      topAlbums,
      topArtists,
      kpis: {
        ...stats.kpis,
        topTrack: stats.kpis.topTrack && { ...stats.kpis.topTrack, image: topTracks[0]?.image },
        topArtist: stats.kpis.topArtist && { ...stats.kpis.topArtist, image: topArtists[0]?.image },
        ...(genres && { topGenre: genres.topGenre }),
      },
      ...(genres && { genres: genres.genres, totalGenres: genres.totalGenres }),
    };
  }

  // Τα νούμερα μιας χρονιάς. Ξαναϋπολογίζονται μόνο όταν αλλάξει το export ή η καταγραφή.
  async function yearStats(year) {
    const exp = loadExport(EXPORT_DIR);
    const recorded = recordedAfter(loadPlays(), exp.end, exp.plays);
    const key = `${exp.signature}|${recorded.length}|${recorded.at(-1)?.ts}|${new Date().toDateString()}|${connected()}`;
    const cached = yearCache.get(year);
    if (cached?.key === key) return { ...cached.data, wrapped: await wrappedFor(year) };

    const all = [...exp.plays, ...recorded];
    const stats = buildYear(all, year, { exportEnd: exp.end });
    if (!stats) return null;
    const data = await enrich(stats);
    delete data.artistWeights; // χρειάζεται μόνο για τα genres
    data.weekparts = finishWeekparts(data.weekparts); // χωρίς σύνδεση: χωρίς genres και φωτογραφίες
    yearCache.set(year, { key, data });
    return { ...data, wrapped: await wrappedFor(year) };
  }

  // Οι χρονιές με ακροάσεις (export + καταγραφή) και η τρέχουσα (ώρα Ελλάδας), η νεότερη πρώτη.
  // Η τρέχουσα είναι πάντα η live· κάθε 1η Ιανουαρίου προστίθεται μόνη της.
  function years() {
    const exp = loadExport(EXPORT_DIR);
    const recorded = recordedAfter(loadPlays(), exp.end, exp.plays);
    const current = Number(athensDate().slice(0, 4));
    const list = new Set([current]);
    for (const p of exp.plays) list.add(p.year);
    for (const p of recorded) list.add(p.year);
    return { current, years: [...list].filter((y) => y <= current).sort((a, b) => b - a) };
  }

  // Οι top καλλιτέχνες σου για τη σύγκριση με τη συλλογή Discogs: φέτος (με φωτογραφίες) και όλων των εποχών.
  // null αν δεν υπάρχει ούτε export ούτε καταγραφή.
  async function topArtists(n = 10) {
    const exp = loadExport(EXPORT_DIR);
    const all = [...exp.plays, ...recordedAfter(loadPlays(), exp.end, exp.plays)];
    if (!all.length) return null;
    const ms = new Map();
    for (const p of all) ms.set(p.artist, (ms.get(p.artist) || 0) + p.ms);
    const allTime = [...ms.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([name, total]) => ({ name, hours: Math.round(total / 3.6e5) / 10 }));
    // φωτογραφίες όσων καλλιτεχνών έχουμε ήδη στο spotify-meta.json (χωρίς νέες κλήσεις)
    const imageOf = new Map(Object.values(meta.artists).filter((a) => a.name && a.image).map((a) => [a.name, a.image]));
    allTime.forEach((a) => (a.image = imageOf.get(a.name) || null));
    const year = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", year: "numeric" }).format(new Date()));
    const stats = await yearStats(year).catch(() => null);
    const thisYear = stats?.topArtists?.slice(0, n).map((a) => ({ name: a.name, hours: a.hours, image: a.image || null })) || null;
    return { year, thisYear, allTime };
  }

  // On This Day: ένα γεγονός για τη σημερινή μέρα από προηγούμενες χρονιές, με εξώφυλλο αν είσαι συνδεδεμένος
  let onThisDayCache = { key: null, data: null };
  async function onThisDay() {
    const exp = loadExport(EXPORT_DIR);
    const recorded = recordedAfter(loadPlays(), exp.end, exp.plays);
    const key = `${exp.signature}|${recorded.length}|${recorded.at(-1)?.ts}|${new Date().toDateString()}|${connected()}`;
    if (onThisDayCache.key === key) return onThisDayCache.data;

    const fact = buildOnThisDay([...exp.plays, ...recorded]);
    if (fact?.trackId && connected()) {
      try {
        await fetchMeta([fact.trackId]);
      } catch (error) {
        if (!enrichWarned) console.warn("Spotify: no image for On This Day:", error.message);
        enrichWarned = true;
      }
    }
    const data = fact && { ...fact, image: meta.tracks[fact.trackId]?.image || null };
    onThisDayCache = { key, data };
    return data;
  }

  // My Evolution: όλα τα χρόνια μαζί. Ξαναϋπολογίζεται μόνο όταν αλλάξουν οι ακροάσεις ή η μέρα.
  let evolutionCache = { key: null, data: null };
  async function evolution() {
    const exp = loadExport(EXPORT_DIR);
    const recorded = recordedAfter(loadPlays(), exp.end, exp.plays);
    const key = `${exp.signature}|${recorded.length}|${recorded.at(-1)?.ts}|${new Date().toDateString()}|${connected()}`;
    if (evolutionCache.key === key) return evolutionCache.data;

    const all = [...exp.plays, ...recorded];
    if (!all.length) return null;
    const genresByName = () => new Map(Object.values(meta.artists).filter((a) => a.name && a.genres?.length).map((a) => [a.name, a.genres]));
    let genres = genresByName();
    let stats = buildEvolution(all, { genresOf: (name) => genres.get(name) });
    if (!stats) return null;

    // εικόνες (και genres για τις εποχές) για όσους καλλιτέχνες εμφανίζονται, αν είσαι συνδεδεμένος
    const trackIds = [
      stats.firstTrack.trackId,
      ...stats.discoveryLine.map((x) => x.trackId),
      ...stats.numberOneByYear.map((x) => x.trackId),
      ...stats.loyalty.map((x) => x.trackId),
      ...stats.comebacks.map((x) => x.trackId),
    ];
    if (connected()) {
      try {
        const before = genres.size;
        await fetchMeta(trackIds);
        genres = genresByName();
        if (genres.size !== before) stats = buildEvolution(all, { genresOf: (name) => genres.get(name) });
      } catch (error) {
        if (!enrichWarned) console.warn("Spotify: no images for My Evolution:", error.message);
        enrichWarned = true;
      }
    }
    const imageByName = new Map(Object.values(meta.artists).filter((a) => a.name && a.image).map((a) => [a.name, a.image]));
    const artistImage = (name, trackId) => imageByName.get(name) || meta.artists[meta.tracks[trackId]?.artistId]?.image || null;
    const withImage = (list) => list.map(({ trackId, ...x }) => ({ ...x, image: artistImage(x.artist, trackId) }));

    const { trackId: firstId, ...firstTrack } = stats.firstTrack;
    const data = {
      ...stats,
      firstTrack: { ...firstTrack, image: meta.tracks[firstId]?.image || null },
      discoveryLine: withImage(stats.discoveryLine),
      numberOneByYear: withImage(stats.numberOneByYear),
      loyalty: withImage(stats.loyalty),
      comebacks: withImage(stats.comebacks),
      exportUntil: exp.end,
      livePlays: recorded.length,
    };
    evolutionCache = { key, data };
    return data;
  }

  // ----- Music Radar (νέες κυκλοφορίες, με Deezer για τους παρόμοιους καλλιτέχνες) -----

  const deezer = createDeezer({ apiUrl: process.env.DEEZER_API_URL || "https://api.deezer.com" });
  // μόνο όσοι βρέθηκαν: τα παλιά "δεν βρέθηκε" (0) ξαναψάχνονται
  const deezerIds = new Map(Object.entries(readJson(DEEZER_IDS_FILE, {})).filter(([, id]) => id));
  const dislikes = new Set(readJson(RADAR_DISLIKES_FILE, []));
  let radarCache = { ...readJson(RADAR_FILE, { key: null, data: null }), pending: null };

  // Το ίδιο κομμάτι στο Spotify: πρώτα με το ISRC, αλλιώς με τίτλο + καλλιτέχνη
  let spotifySearchOff = false; // αν το search αποτύχει μία φορά, δεν ξαναδοκιμάζουμε μέχρι την επόμενη σάρωση
  async function findOnSpotify({ isrc, title, artist }) {
    if (!connected() || spotifySearchOff) return null;
    const search = async (query) => (await api(`/search?type=track&limit=1&q=${encodeURIComponent(query)}`))?.tracks?.items?.[0] || null;
    try {
      const byIsrc = isrc ? await search(`isrc:${isrc}`) : null;
      if (byIsrc) return byIsrc.id;
      const byName = await search(`track:${title} artist:${artist}`);
      const same = byName && byName.name.toLowerCase().startsWith(title.toLowerCase().slice(0, 12));
      return same ? byName.id : null;
    } catch (error) {
      console.warn("Radar: Spotify search failed, using Deezer previews:", error.message);
      spotifySearchOff = true;
      return null;
    }
  }

  // Χωρίς όσους πάτησες 👎 (και μετά τη σάρωση)
  const withoutDislikes = (data) => data && { ...data, similar: data.similar.filter((r) => !dislikes.has(norm(r.artist))) };

  // Μία φορά τη μέρα (ή με refresh). Αν τρέχει ήδη, περιμένει το ίδιο αποτέλεσμα.
  async function radar(force = false) {
    const exp = loadExport(EXPORT_DIR);
    const key = `${exp.signature}|${new Date().toDateString()}|${connected()}|${dislikes.size}`;
    if (radarCache.pending) return radarCache.pending.then(withoutDislikes);
    if (!force && radarCache.key === key) return withoutDislikes(radarCache.data);
    spotifySearchOff = false;

    const recorded = recordedAfter(loadPlays(), exp.end, exp.plays);
    const started = Date.now();
    const pending = buildRadar({
      plays: [...exp.plays, ...recorded],
      deezer,
      findOnSpotify,
      artistIds: deezerIds,
      disliked: dislikes,
      similarPicks: false, // το "Picked for your taste" δεν εμφανίζεται πια
      log: (message) => console.warn("Radar:", message),
    })
      .then((data) => {
        if (data) console.log(`Radar: ${data.fromYourArtists.length} new releases, ${data.calls} Deezer calls in ${((Date.now() - started) / 1000).toFixed(1)}s`);
        writeJson(DEEZER_IDS_FILE, Object.fromEntries(deezerIds));
        radarCache = { key, data: data && { ...data, connected: connected() }, pending: null };
        writeJson(RADAR_FILE, { key: radarCache.key, data: radarCache.data });
        return radarCache.data;
      })
      .catch((error) => {
        radarCache = { ...radarCache, pending: null };
        throw error;
      });
    radarCache.pending = pending;
    return pending.then(withoutDislikes);
  }

  // 👎: δεν ξαναπροτείνεται. Η θέση του γεμίζει από τις έξτρα προτάσεις της σάρωσης.
  function dislike(artist) {
    if (!artist) throw Object.assign(new Error("Missing artist"), { status: 400 });
    dislikes.add(norm(artist));
    writeJson(RADAR_DISLIKES_FILE, [...dislikes]);
    if (radarCache.key) {
      radarCache.key = radarCache.key.replace(/\|\d+$/, `|${dislikes.size}`); // όχι νέα σάρωση
      writeJson(RADAR_FILE, { key: radarCache.key, data: radarCache.data });
    }
    return withoutDislikes(radarCache.data);
  }

  // Σάρωση στο παρασκήνιο: λίγο μετά την εκκίνηση και κάθε ώρα (ξανατρέχει μόνο όταν αλλάξει η μέρα),
  // ώστε όταν ανοίγεις το Radar να είναι ήδη έτοιμο
  function startRadar() {
    const run = () => radar().catch((e) => console.warn("Radar:", e.message));
    setTimeout(run, 5000);
    setInterval(run, 60 * 60 * 1000);
  }

  // ----- Time Machine -----

  const musicbrainz = createMusicBrainz({
    apiUrl: process.env.MUSICBRAINZ_API_URL || "https://musicbrainz.org/ws/2",
    ...(process.env.MUSICBRAINZ_USER_AGENT && { userAgent: process.env.MUSICBRAINZ_USER_AGENT }),
  });
  // { tracks: { "artist|name": { d: {date, release} | null, at } } }
  // (κρατάμε μόνο τα κομμάτια· παλιά δεδομένα γενεθλίων από προηγούμενη έκδοση πετιούνται)
  const mb = { tracks: readJson(MUSICBRAINZ_FILE, {}).tracks || {} };
  const deezerGenres = new Map(Object.entries(readJson(DEEZER_GENRES_FILE, {})));
  const RECHECK_MS = 60 * 24 * 60 * 60 * 1000; // όσα δεν βρέθηκαν ξαναψάχνονται μετά από 2 μήνες
  // started: έχει ξεκινήσει έστω μία φορά· paused: η τελευταία προσπάθεια σταμάτησε σε σφάλμα
  // error: γιατί σταμάτησε η τελευταία προσπάθεια (για να φαίνεται στη σελίδα)
  let lookup = { started: false, running: false, paused: false, error: null, tracksDone: 0, tracksTotal: 0, version: 0 };
  const LOOKUP_MAX_FAILS = 5; // τόσα λάθη στη σειρά = το MusicBrainz δεν απαντάει, ξαναδοκιμάζουμε αργότερα
  const LOOKUP_RETRY_MS = 10 * 60 * 1000;

  const allPlays = () => {
    const exp = loadExport(EXPORT_DIR);
    return { exp, plays: [...exp.plays, ...recordedAfter(loadPlays(), exp.end, exp.plays)] };
  };
  const needsLookup = (entry) => !entry || (entry.d === null && Date.now() - Date.parse(entry.at) > RECHECK_MS);

  // Βρίσκει στο MusicBrainz τις ημερομηνίες που λείπουν (~1 κλήση/δευτερόλεπτο).
  // Την πρώτη φορά, για ~1.600 κομμάτια, θέλει γύρω στα 35 λεπτά· μετά μόνο τα καινούρια.
  // Ψάχνει με προτεραιότητα (lookupOrder), οπότε οι κάρτες του σήμερα γεμίζουν από τα πρώτα λεπτά.
  async function runLookups() {
    if (lookup.running) return;
    const { plays } = allPlays();
    const tracks = library(plays).filter((t) => t.plays >= TIME_MACHINE.libraryMinPlays).slice(0, TIME_MACHINE.libraryMax);
    const todoTracks = tracks.filter((t) => needsLookup(mb.tracks[t.key]));
    lookup = {
      ...lookup,
      started: true,
      running: true,
      tracksTotal: tracks.length,
      tracksDone: tracks.length - todoTracks.length,
    };
    if (!todoTracks.length) return void (lookup.running = false);
    console.log(`Time Machine: looking up ${todoTracks.length} release dates on MusicBrainz`);

    // ημερομηνίες του Spotify (50 κομμάτια ανά κλήση, λίγα δευτερόλεπτα) για να ξέρουμε τι να ψάξουμε πρώτο
    if (connected()) {
      try {
        await fetchMeta(todoTracks.map((t) => t.trackId).filter(Boolean));
      } catch (error) {
        console.warn("Time Machine: no Spotify release dates, looking up by plays:", error.message);
      }
    }
    const { first, rest } = lookupOrder({ tracks: todoTracks, spotifyDate: (t) => meta.tracks[t.trackId]?.released, today: athensDate() });
    const jobs = [...first, ...rest];

    const save = () => {
      writeJson(MUSICBRAINZ_FILE, mb);
      lookup.version += 1;
    };
    let sinceSave = 0;
    let fails = 0;
    let failed = 0;
    // Ένα λάθος σε ένα όνομα δεν σταματάει όλη την αναζήτηση: το αφήνουμε για την επόμενη φορά
    const attempt = async (find) => {
      try {
        const d = await find();
        fails = 0;
        return { d, at: new Date().toISOString() };
      } catch (error) {
        fails += 1;
        failed += 1;
        // π.χ. "timeout", "ENOTFOUND" (δεν υπάρχει δίκτυο/DNS), "MusicBrainz answered 503"
        lookup.error = error.name === "TimeoutError" ? "timeout" : error.cause?.code || error.message;
        return undefined;
      }
    };
    try {
      for (const [i, t] of jobs.entries()) {
        if (fails >= LOOKUP_MAX_FAILS) break;
        // μόλις τελειώσουν τα κομμάτια του σήμερα, η σελίδα τα δείχνει αμέσως
        if (i === first.length) sinceSave = 20;
        if (sinceSave >= 20) {
          save();
          sinceSave = 0;
        }
        const found = await attempt(() => musicbrainz.releaseDate(t.name, t.artist));
        if (found) mb.tracks[t.key] = found;
        lookup.tracksDone += 1;
        sinceSave += 1;
      }
      lookup.paused = fails >= LOOKUP_MAX_FAILS;
      if (lookup.paused) {
        console.warn(`Time Machine: MusicBrainz is not answering (${lookup.error}), trying again in 10 minutes`);
        setTimeout(() => runLookups().catch(() => {}), LOOKUP_RETRY_MS);
      } else {
        lookup.error = null;
        console.log(`Time Machine: release dates are up to date${failed ? ` (${failed} to retry later)` : ""}`);
      }
    } finally {
      save();
      lookup.running = false;
    }
  }

  // Ξεκινάει λίγο μετά την εκκίνηση και ξαναελέγχει κάθε ώρα για νέα κομμάτια
  function startTimeMachine() {
    const run = () => runLookups().catch((e) => console.warn("Time Machine:", e.message));
    setTimeout(run, 15000);
    setInterval(run, 60 * 60 * 1000);
  }

  // Rap/Hip Hop; πρώτα από τα genres του Spotify (αν τα έχουμε), αλλιώς από το Deezer
  async function isRap(artist) {
    const spotifyGenres = Object.values(meta.artists).find((a) => a.name === artist)?.genres || [];
    if (spotifyGenres.some((g) => /\b(rap|hip hop|trap|drill)\b/i.test(g))) return true;
    if (spotifyGenres.length) return false;
    try {
      return (await deezerGenre(artist)) === 116; // Rap/Hip Hop στο Deezer
    } catch {
      return false; // δεν ξέρουμε: δεν το κόβουμε
    }
  }

  // Το είδος ενός καλλιτέχνη στο Deezer (genre_id ή null), μία φορά για πάντα (deezer-genres.json).
  // Πετάει σφάλμα αν το Deezer δεν απαντήσει, για να ξαναδοκιμαστεί αργότερα.
  async function deezerGenre(artist) {
    if (!deezerGenres.has(artist)) {
      const found = await deezer.searchArtist(artist);
      const match = found.find((a) => norm(a.name) === norm(artist));
      deezerGenres.set(artist, match ? artistGenre(await deezer.albums(match.id)) : null);
      writeJson(DEEZER_GENRES_FILE, Object.fromEntries(deezerGenres));
    }
    return deezerGenres.get(artist);
  }

  let timeMachineCache = { key: null, data: null };
  async function timeMachine() {
    const { exp, plays } = allPlays();
    if (!plays.length) return null;
    const today = athensDate();
    const key = `${exp.signature}|${plays.length}|${today}|${connected()}|${lookup.version}`;
    if (timeMachineCache.key === key) return { ...timeMachineCache.data, lookup: lookupStatus() };

    const lib = library(plays);
    const tracks = lib.filter((t) => t.plays >= TIME_MACHINE.libraryMinPlays);
    const released = await releasedToday({ tracks, releaseOf: (k) => mb.tracks[k]?.d, today, isRap });
    const gem = forgottenGem(lib, today);
    const months = monthlyTop(plays);
    const love = longestLove(lib);

    // εξώφυλλα και φωτογραφίες, αν είσαι συνδεδεμένος
    const ids = [released?.trackId, gem?.trackId, ...love.map((t) => t.trackId), ...months.flatMap((m) => m.top.map((t) => t.trackId))];
    if (connected()) {
      try {
        await fetchMeta(ids.filter(Boolean));
      } catch (error) {
        if (!enrichWarned) console.warn("Spotify: no images for Time Machine:", error.message);
        enrichWarned = true;
      }
    }
    const image = (id) => meta.tracks[id]?.image || null;

    const data = {
      today,
      released: released && { ...released, image: image(released.trackId) },
      gem: gem && { ...gem, image: image(gem.trackId) },
      months: months.map((m) => ({ ...m, top: m.top.map((t) => ({ ...t, image: image(t.trackId) })) })),
      love: love.map((t) => ({ ...t, image: image(t.trackId) })),
    };
    timeMachineCache = { key, data };
    return { ...data, lookup: lookupStatus() };
  }

  // ----- Your daily playlist (στο Radar) -----

  // { days: { "2026-12-11": { genre, weekGenre, tracks: [{ criterion, name, artist, trackId, key } | { criterion, pending }] } } }
  const dailySaved = readJson(DAILY_FILE, { days: {} });
  let genreJob = { started: false, running: false, error: null };

  // Τα genres του Spotify για τους καλλιτέχνες των αγαπημένων σου κομματιών (5+ ακροάσεις).
  // 50 τη φορά, οπότε λίγα δευτερόλεπτα· όσα έχουμε ήδη (spotify-meta.json) δεν ξαναζητιούνται.
  async function runGenreLookups() {
    if (genreJob.running || !connected()) return;
    const { plays } = allPlays();
    const ids = [...trackStats(plays).values()].filter((t) => t.plays >= DAILY.genreMinPlays && t.trackId).map((t) => t.trackId);
    genreJob = { started: true, running: true, error: null };
    try {
      await fetchMeta(ids);
    } catch (error) {
      genreJob.error = error.message;
      console.warn("Daily playlist: no genres from Spotify:", error.message);
    } finally {
      genreJob.running = false;
    }
  }

  // Περιμένουμε τα genres μόνο αν είσαι συνδεδεμένος και η αναζήτηση δεν έχει τελειώσει
  const genresPending = () => connected() && (!genreJob.started || genreJob.running);

  // Το μεγάλο είδος κάθε καλλιτέχνη (όπως τον γράφει το ιστορικό σου), από τα κομμάτια του
  function genresByArtist(plays) {
    const byArtist = new Map();
    for (const t of trackStats(plays).values()) {
      if (byArtist.get(t.artist)) continue;
      const genres = meta.artists[meta.tracks[t.trackId]?.artistId]?.genres;
      if (genres?.length) byArtist.set(t.artist, broadGenre(genres));
    }
    return byArtist;
  }

  function saveDay(today, day) {
    const keep = Object.keys(dailySaved.days).filter((d) => d !== today).sort().slice(-29); // οι τελευταίες 30 μέρες
    dailySaved.days = Object.fromEntries(keep.map((d) => [d, dailySaved.days[d]]));
    dailySaved.days[today] = day;
    writeJson(DAILY_FILE, dailySaved);
  }

  // Η λίστα κλειδώνει με την πρώτη φορά που βγαίνει. Μόνο οι θέσεις 🎸/🔀 περιμένουν τα είδη
  // και γεμίζουν μετά, στη θέση τους, χωρίς να αλλάξει κανένα άλλο κομμάτι.
  async function daily() {
    const { plays } = allPlays();
    if (!plays.length) return null;
    const today = athensDate();
    const history = () => Object.fromEntries(Object.entries(dailySaved.days).map(([d, v]) => [d, v.tracks]));
    const genres = genresByArtist(plays);
    const genreOf = (artist) => genres.get(artist) || null;

    let day = dailySaved.days[today];
    if (!day) {
      const built = buildDailyPlaylist({ plays, today, genreOf, recent: recentKeys(history(), today), genresReady: !genresPending() });
      if (!built) return null;
      day = { genre: built.genre, weekGenre: built.weekGenre, tracks: built.tracks };
      saveDay(today, day);
    } else if (day.tracks.some((t) => t.pending) && !genresPending()) {
      const built = buildDailyPlaylist({ plays, today, genreOf, recent: recentKeys(history(), today), keep: day.tracks });
      day = { genre: built.genre, weekGenre: built.weekGenre, tracks: built.tracks };
      saveDay(today, day);
    }
    const waiting = day.tracks.some((t) => t.pending);

    // εξώφυλλα, αν είσαι συνδεδεμένος
    if (connected()) {
      try {
        await fetchMeta(day.tracks.map((t) => t.trackId).filter(Boolean));
      } catch (error) {
        if (!enrichWarned) console.warn("Spotify: no images for the daily playlist:", error.message);
        enrichWarned = true;
      }
    }
    return {
      date: today,
      genre: day.genre,
      weekGenre: day.weekGenre,
      tracks: day.tracks.map(({ criterion, name, artist, trackId, pending }) =>
        pending ? { criterion, pending: true } : { criterion, name, artist, trackId, image: meta.tracks[trackId]?.image || null },
      ),
      genres: { pending: waiting, connected: connected() },
    };
  }

  // Τα genres λίγο μετά την εκκίνηση και ξαναέλεγχος κάθε ώρα για νέους καλλιτέχνες
  function startDaily() {
    const run = () => runGenreLookups().catch((e) => console.warn("Daily playlist:", e.message));
    setTimeout(run, 3000);
    setInterval(run, 60 * 60 * 1000);
  }

  const lookupStatus = () => {
    const { started, running, paused, error, tracksDone, tracksTotal } = lookup;
    // πριν την πρώτη αναζήτηση (15" μετά την εκκίνηση) τη δείχνουμε ήδη ως "σε εξέλιξη"
    return { running: running || !started, paused, error: paused ? error : null, tracksDone, tracksTotal };
  };

  // Όνομα καλλιτέχνη από το id (cache στο spotify-meta.json)
  async function artistName(id) {
    if (!id || !connected()) return null;
    if (!meta.artists[id]?.name) {
      try {
        const a = await api(`/artists/${id}`);
        meta.artists[id] = { ...meta.artists[id], name: a.name, image: smallestImage(a.images), genres: a.genres || [] };
        writeJson(META_FILE, meta);
      } catch {
        return null;
      }
    }
    return meta.artists[id].name;
  }

  // Το επίσημο Wrapped της χρονιάς, αν υπάρχει WrappedXXXX.json στο export
  async function wrappedFor(year) {
    const w = loadWrapped(EXPORT_DIR, year);
    if (!w) return null;
    const { topArtistId, ...wrapped } = w;
    return { ...wrapped, topArtist: (await artistName(topArtistId)) || wrapped.topArtist };
  }

  // Έξτρα κάρτες από logs / account data του export (Gear, My Evolution κ.λπ.)
  function extras() {
    const exp = loadExport(EXPORT_DIR);
    return loadExtras(EXPORT_DIR, exp.habits, exp.end);
  }

  // Inferences.json του export (δεν είναι ανά χρονιά: μια "φωτογραφία" τη μέρα του export)
  function inferences() {
    const data = loadInferences(EXPORT_DIR);
    return data && { ...data, asOf: loadExport(EXPORT_DIR).end };
  }

  return { configured, connected, authUrl, years, yearStats, topArtists, evolution, onThisDay, radar, dislike, startRadar, timeMachine, startTimeMachine, daily, startDaily, profile, inferences, extras, finishLogin, logout, startRecorder, nowPlaying, live, loadPlays };
}
