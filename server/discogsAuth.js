// Σύνδεση με το Discogs. Υποστηρίζει δύο τρόπους:
//
// 1. OAuth (αυτό που ήδη έχεις): DISCOGS_CONSUMER_KEY / DISCOGS_CONSUMER_SECRET στο .env
//    και το access token στο server/discogs-token.json (δημιουργείται με login από το /auth/discogs).
// 2. Personal token: DISCOGS_TOKEN στο .env (discogs.com → Settings → Developers → Generate new token).
//
// Αν υπάρχει DISCOGS_TOKEN χρησιμοποιείται αυτό, αλλιώς το OAuth.

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import OAuth from "oauth-1.0a";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_FILE = path.join(__dirname, "discogs-token.json");
const USER_AGENT = "MyMusicDashboard/1.0";

export function createDiscogsAuth({ apiUrl, siteUrl, callbackUrl }) {
  const personalToken = process.env.DISCOGS_TOKEN;

  const oauth = new OAuth({
    consumer: { key: process.env.DISCOGS_CONSUMER_KEY, secret: process.env.DISCOGS_CONSUMER_SECRET },
    signature_method: "HMAC-SHA1",
    hash_function: (base, key) => crypto.createHmac("sha1", key).update(base).digest("base64"),
  });

  let accessToken = loadToken();

  // Τα request tokens ζουν μόνο ανάμεσα στο /auth/discogs και στο callback.
  // Τα κρατάμε εδώ, με κλειδί το oauth_token (ο παλιός κώδικας τα έβαζε στο req.session που δεν υπήρχε).
  const pendingSecrets = new Map();

  function loadToken() {
    try {
      if (!fs.existsSync(TOKEN_FILE)) return null;
      const token = JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8"));
      if (!token.key || !token.secret) {
        console.warn("server/discogs-token.json exists but key/secret are empty.");
        return null;
      }
      return token;
    } catch (error) {
      console.error("Could not read Discogs token file:", error.message);
      return null;
    }
  }

  const mode = () => (personalToken ? "personal-token" : accessToken ? "oauth" : null);

  // Headers για μία κλήση στο API
  function headersFor(url, method = "GET") {
    if (personalToken) return { Authorization: `Discogs token=${personalToken}`, "User-Agent": USER_AGENT };
    if (!accessToken) {
      const err = new Error("Discogs is not connected. Open http://localhost:3000/auth/discogs to log in.");
      err.status = 401;
      throw err;
    }
    return { ...oauth.toHeader(oauth.authorize({ url, method }, accessToken)), "User-Agent": USER_AGENT };
  }

  // ---------- OAuth login (μόνο για τον τρόπο 1) ----------

  async function startLogin() {
    const url = `${apiUrl}/oauth/request_token`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        ...oauth.toHeader(oauth.authorize({ url, method: "POST", data: { oauth_callback: callbackUrl } })),
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body: new URLSearchParams({ oauth_callback: callbackUrl }),
    });
    const text = await res.text();
    if (!res.ok) throw Object.assign(new Error(`Request token failed: ${text}`), { status: res.status });

    const params = new URLSearchParams(text);
    const token = params.get("oauth_token");
    pendingSecrets.set(token, params.get("oauth_token_secret"));
    return `${siteUrl}/oauth/authorize?oauth_token=${token}`;
  }

  async function finishLogin(oauthToken, verifier) {
    const secret = pendingSecrets.get(oauthToken);
    if (!secret) throw Object.assign(new Error("Login expired. Start again from /auth/discogs."), { status: 400 });

    const url = `${apiUrl}/oauth/access_token`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        ...oauth.toHeader(oauth.authorize({ url, method: "POST", data: { oauth_verifier: verifier } }, { key: oauthToken, secret })),
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body: new URLSearchParams({ oauth_verifier: verifier }),
    });
    const text = await res.text();
    if (!res.ok) throw Object.assign(new Error(`Access token failed: ${text}`), { status: res.status });

    const params = new URLSearchParams(text);
    accessToken = { key: params.get("oauth_token"), secret: params.get("oauth_token_secret") };
    pendingSecrets.delete(oauthToken);
    fs.writeFileSync(TOKEN_FILE, JSON.stringify(accessToken, null, 2), "utf8");
  }

  function logout() {
    if (fs.existsSync(TOKEN_FILE)) fs.unlinkSync(TOKEN_FILE);
    accessToken = null;
  }

  return { mode, headersFor, startLogin, finishLogin, logout };
}
