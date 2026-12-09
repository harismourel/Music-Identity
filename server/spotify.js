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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_FILE = path.join(__dirname, "spotify-token.json");
const PLAYS_FILE = path.join(__dirname, "data", "spotify-plays.json");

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
    album: track.album?.name || "",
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
    } else {
      const recent = await api("/me/player/recently-played?limit=1");
      const last = recent?.items?.[0];
      data = last
        ? { status: "idle", ...simplifyTrack(last.track), image: biggestImage(last.track.album?.images), playedAt: last.played_at }
        : { status: "idle", name: null };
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

  return { configured, connected, authUrl, finishLogin, logout, startRecorder, nowPlaying, live, loadPlays };
}
