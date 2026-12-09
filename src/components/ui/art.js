// Placeholder "εξώφυλλα" όταν δεν υπάρχει εικόνα από το API.
const PALETTE = [
  ["#7c3aed", "#1e1b4b"], ["#f59e0b", "#7c2d12"], ["#64748b", "#1e293b"], ["#fda4af", "#9f1239"],
  ["#facc15", "#b45309"], ["#22d3ee", "#164e63"], ["#34d399", "#064e3b"], ["#f472b6", "#701a75"],
  ["#60a5fa", "#1e3a8a"], ["#e5e7eb", "#374151"],
];

// Ίδιο όνομα δίνει πάντα το ίδιο χρώμα
export function placeholderArt(seed = "") {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = PALETTE[h % PALETTE.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

export function artStyle(image, seed) {
  return image
    ? { backgroundImage: `url("${String(image).replace(/"/g, "%22")}")`, backgroundSize: "cover", backgroundPosition: "center" }
    : { background: placeholderArt(seed) };
}
