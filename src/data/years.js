// Η τρέχουσα χρονιά σε ώρα Ελλάδας (στις 00:30 της 1/1 είναι ήδη η νέα χρονιά)
export function athensYear(now = new Date()) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", year: "numeric" }).format(now));
}

// Ο μήνας (1–12) σε ώρα Ελλάδας
export function athensMonth(now = new Date()) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", month: "numeric" }).format(now));
}

// Πόσες χρονιές δείχνει η λίστα (μαζί με το "soon" του Δεκεμβρίου)
export const MAX_YEARS = 3;

/**
 * Η λίστα της επιλογής χρονιάς: { years, soon }
 *  - years: οι χρονιές που πατιούνται, η νεότερη πρώτη (= η live)
 *  - soon:  τον Δεκέμβριο η επόμενη χρονιά (δεν πατιέται), αλλιώς null
 * Π.χ. Δεκ 2026 → soon 2027 + [2026, 2025] · Ιαν 2027 → [2027, 2026, 2025]
 */
export function yearMenu(allYears, now = new Date()) {
  const soon = athensMonth(now) === 12 ? athensYear(now) + 1 : null;
  return { years: allYears.slice(0, MAX_YEARS - (soon ? 1 : 0)), soon };
}
