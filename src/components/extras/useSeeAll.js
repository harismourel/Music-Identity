import { useState } from "react";

// Κλειστή/ανοιχτή κάρτα με "See all" (όπως τα Top 10)
export function useSeeAll() {
  const [open, setOpen] = useState(false);
  return { open, toggle: () => setOpen((o) => !o) };
}
