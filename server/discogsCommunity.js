// Πόσοι συλλέκτες στο Discogs έχουν κάθε δίσκο της συλλογής σου (το "have" του δίσκου),
// για την καρτέλα "Popular" του Your Shelf In Time.
// Το Discogs το δίνει μόνο ανά δίσκο (/releases/{id}), οπότε ρωτάμε μία φορά τον καθένα,
// αργά στο παρασκήνιο, και κρατάμε τα νούμερα στο server/data/discogs-community.json.

import fs from "fs";
import path from "path";

const PAUSE_MS = 1100; // ~55 κλήσεις/λεπτό, λίγο κάτω από το όριο του Discogs
const STALE_MS = 60 * 24 * 60 * 60 * 1000; // τα νούμερα αλλάζουν αργά: ξαναρωτάμε κάθε 2 μήνες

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

export function createCommunity({ discogs, file }) {
  const store = readJson(file, { entries: {} });
  let running = false;
  let progress = { done: 0, total: 0 };

  // ids: τα release ids της συλλογής. Ξεκινάει στο παρασκήνιο· αν τρέχει ήδη, δεν κάνει τίποτα.
  function refresh(ids) {
    if (running) return;
    const now = Date.now();
    const queue = [...new Set(ids)].filter((id) => {
      const e = store.entries[id];
      return !e || now - e.at > STALE_MS;
    });
    if (!queue.length) return;

    running = true;
    progress = { done: 0, total: queue.length };
    console.log(`Discogs collectors: counting ${queue.length} records in the background (~${Math.ceil((queue.length * PAUSE_MS) / 60000)} min)`);
    (async () => {
      for (const id of queue) {
        try {
          const release = await discogs(`/releases/${id}`);
          store.entries[id] = { have: release.community?.have ?? 0, at: Date.now() };
        } catch (error) {
          if (error.status === 429) await sleep(60 * 1000); // πιάσαμε το όριο: περιμένουμε ένα λεπτό
          else console.warn(`Discogs collectors for ${id}:`, error.message);
        }
        progress.done += 1;
        if (progress.done % 10 === 0) writeJson(file, store);
        await sleep(PAUSE_MS);
      }
      writeJson(file, store);
      running = false;
      console.log("Discogs collectors: done");
    })();
  }

  return {
    refresh,
    haveOf: (id) => store.entries[id]?.have ?? null,
    status: () => ({ running, ...progress }),
  };
}
