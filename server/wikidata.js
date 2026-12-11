// Wikidata: δωρεάν, χωρίς κλειδί. Το χρησιμοποιούμε για το Born on this day:
// με ΜΙΑ κλήση παίρνουμε ημερομηνία γέννησης (ή σχηματισμού συγκροτήματος) για εκατοντάδες
// καλλιτέχνες, βρίσκοντάς τους από το Spotify id τους (ιδιότητα P1902), άρα χωρίς μπερδέματα ονομάτων.
// Μετράνε μόνο ημερομηνίες με ακριβή μέρα (precision 11).

const TIMEOUT_MS = 60000;
const CHUNK = 200; // Spotify ids ανά κλήση
const SPOTIFY_ID = /^[0-9A-Za-z]{22}$/;

export function begunQuery(ids) {
  return `SELECT ?sp ?date ?kind WHERE {
  VALUES ?sp { ${ids.map((id) => `"${id}"`).join(" ")} }
  ?item wdt:P1902 ?sp .
  { ?item p:P569 ?st . ?st psv:P569 ?v . BIND("person" AS ?kind) }
  UNION
  { ?item p:P571 ?st . ?st psv:P571 ?v . BIND("group" AS ?kind) }
  ?st wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank)
  ?v wikibase:timeValue ?date ; wikibase:timePrecision ?prec . FILTER(?prec = 11)
}`;
}

// Από τα αποτελέσματα του SPARQL → { spotifyId: { begin, type } }.
// Αν ένας καλλιτέχνης έχει δύο διαφορετικές ημερομηνίες, δεν τον κρατάμε (δεν ξέρουμε ποια ισχύει).
export function parseBegins(bindings) {
  const found = new Map();
  for (const b of bindings || []) {
    const id = b.sp?.value;
    const begin = b.date?.value?.slice(0, 10);
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(begin || "")) continue;
    const type = b.kind?.value === "person" ? "person" : "group";
    const list = found.get(id) || [];
    list.push({ begin, type });
    found.set(id, list);
  }
  const out = {};
  for (const [id, list] of found) {
    // ο άνθρωπος έχει προτεραιότητα από το "inception" (π.χ. καλλιτεχνικό project ενός ατόμου)
    const pick = list.filter((x) => x.type === "person").length ? list.filter((x) => x.type === "person") : list;
    if (new Set(pick.map((x) => x.begin)).size === 1) out[id] = pick[0];
  }
  return out;
}

export function createWikidata({
  apiUrl = "https://query.wikidata.org/sparql",
  userAgent = "my-music-dashboard/1.0 (personal listening dashboard)",
} = {}) {
  async function sparql(query) {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "User-Agent": userAgent,
        Accept: "application/sparql-results+json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ query }).toString(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw Object.assign(new Error(`Wikidata answered ${res.status}`), { status: 502 });
    return res.json();
  }

  return {
    // { spotifyId: { begin, type } } για όσους έχουν ακριβή ημερομηνία· οι υπόλοιποι λείπουν
    async begins(spotifyIds) {
      const ids = [...new Set(spotifyIds)].filter((id) => SPOTIFY_ID.test(id));
      const out = {};
      for (let i = 0; i < ids.length; i += CHUNK) {
        const body = await sparql(begunQuery(ids.slice(i, i + CHUNK)));
        Object.assign(out, parseBegins(body?.results?.bindings));
      }
      return out;
    },
  };
}
