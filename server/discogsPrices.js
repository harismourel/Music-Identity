// Τιμές αγοράς για κάθε δίσκο της συλλογής (για το "Value Added per Month").
// Το Discogs δεν δίνει τιμή μέσα στη συλλογή, οπότε ρωτάμε το marketplace μία φορά ανά δίσκο,
// αργά στο παρασκήνιο (όριο Discogs: 60 κλήσεις/λεπτό), και κρατάμε τις τιμές στο server/data/discogs-prices.json.
//
// Ποια τιμή:
//  1. suggested price για την κατάσταση του δίσκου σου (Media Condition), αν έχεις seller settings στο Discogs
//  2. αλλιώς η φθηνότερη αγγελία που πωλείται τώρα
//  3. αλλιώς καμία (ο δίσκος δεν πωλείται πουθενά)

import fs from "fs";
import path from "path";

const PAUSE_MS = 1100; // ~55 κλήσεις/λεπτό, λίγο κάτω από το όριο
const STALE_MS = 14 * 24 * 60 * 60 * 1000; // ξαναρωτάμε κάθε δίσκο κάθε 2 εβδομάδες
const RETRY_SUGGESTIONS_MS = 24 * 60 * 60 * 1000; // αν δεν έχεις seller settings, ξαναδοκιμάζουμε μετά από μια μέρα
const DEFAULT_CONDITION = "Very Good Plus (VG+)"; // όταν δεν έχεις δηλώσει κατάσταση

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function readJson(file, fallback) {
  try {
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(data));
  fs.renameSync(`${file}.tmp`, file);
}

export function createPrices({ discogs, file }) {
  const store = readJson(file, { entries: {}, suggestions: null, suggestionsAt: 0 });
  let running = false;
  let progress = { done: 0, total: 0 };

  const keyOf = (id, condition) => `${id}|${condition || ""}`;

  // Χωρίς seller settings το price_suggestions απαντάει με σφάλμα: τότε πάμε κατευθείαν στη φθηνότερη αγγελία
  const trySuggestions = () => store.suggestions !== false || Date.now() - store.suggestionsAt > RETRY_SUGGESTIONS_MS;

  async function fetchPrice(id, condition) {
    if (trySuggestions()) {
      try {
        const s = await discogs(`/marketplace/price_suggestions/${id}`);
        store.suggestions = true;
        const c = s[condition] || s[DEFAULT_CONDITION];
        if (c?.value) return { price: Math.round(c.value), currency: c.currency, source: "suggested" };
      } catch (error) {
        if (error.status === 429) throw error;
        if (error.status !== 404) {
          store.suggestions = false;
          store.suggestionsAt = Date.now();
        }
      }
      await sleep(PAUSE_MS);
    }
    const stats = await discogs(`/marketplace/stats/${id}?curr_abbr=EUR`);
    const low = stats.lowest_price;
    return low?.value ? { price: Math.round(low.value), currency: low.currency, source: "lowest" } : { price: null, source: "none" };
  }

  // items: [{ id, condition }]. Ξεκινάει στο παρασκήνιο· αν τρέχει ήδη, δεν κάνει τίποτα.
  function refresh(items) {
    if (running) return;
    const now = Date.now();
    const queue = items.filter((it) => {
      const e = store.entries[keyOf(it.id, it.condition)];
      return !e || now - e.at > STALE_MS;
    });
    if (!queue.length) return;

    running = true;
    progress = { done: 0, total: queue.length };
    console.log(`Discogs prices: fetching ${queue.length} records in the background (~${Math.ceil((queue.length * PAUSE_MS * 1.5) / 60000)} min)`);
    (async () => {
      for (const it of queue) {
        try {
          const price = await fetchPrice(it.id, it.condition);
          store.entries[keyOf(it.id, it.condition)] = { ...price, at: Date.now() };
        } catch (error) {
          if (error.status === 429) {
            await sleep(60 * 1000); // πιάσαμε το όριο: περιμένουμε ένα λεπτό και συνεχίζουμε με τον επόμενο
          } else {
            console.warn(`Discogs price for ${it.id}:`, error.message);
          }
        }
        progress.done += 1;
        if (progress.done % 10 === 0) writeJson(file, store);
        await sleep(PAUSE_MS);
      }
      writeJson(file, store);
      running = false;
      console.log("Discogs prices: done");
    })();
  }

  return {
    refresh,
    priceOf: (id, condition) => store.entries[keyOf(id, condition)] || null,
    status: () => ({ running, ...progress }),
  };
}
