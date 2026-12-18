export const INITIAL_BILLION = 1_000_000_000;

export type BillionCategory = "Tech" | "Space" | "Luxury" | "Real Estate" | "Impact";

export interface BillionCatalogItem {
  id: string;
  name: string;
  price: number;
  category: BillionCategory;
  note: string;
}

export const BILLION_CATALOG: BillionCatalogItem[] = [
  { id: "coffee", name: "Specialty Espresso", price: 6, category: "Luxury", note: "Fuel for coding marathons" },
  { id: "console", name: "Next-Gen Gaming Setup", price: 3_500, category: "Tech", note: "Dual OLED + RTX workstation" },
  { id: "ev", name: "Electric Hyper-Sedan", price: 125_000, category: "Luxury", note: "Zero emissions, 0–60 in 2.1s" },
  { id: "indie", name: "Fund an Indie Game Studio", price: 1_500_000, category: "Tech", note: "3-year runaway hit budget" },
  { id: "penthouse", name: "Skyline Penthouse", price: 14_000_000, category: "Real Estate", note: "Panoramic rooftop terrace" },
  { id: "film", name: "Sci-Fi Feature Film", price: 45_000_000, category: "Luxury", note: "Full IMAX production crew" },
  { id: "island", name: "Private Eco-Island", price: 68_000_000, category: "Real Estate", note: "Solar microgrid & harbor" },
  { id: "rocket", name: "Orbital Rocket Launch", price: 95_000_000, category: "Space", note: "Low-Earth orbit payload mission" },
  { id: "library", name: "Public Tech Libraries (50x)", price: 75_000_000, category: "Impact", note: "Free learning hubs nationwide" },
  { id: "club", name: "Pro Esports & Sports Franchise", price: 240_000_000, category: "Luxury", note: "Arena, roster & training facility" },
  { id: "cleanwater", name: "Clean Water Megaproject", price: 180_000_000, category: "Impact", note: "Safe drinking water for 1M+ people" },
  { id: "telescope", name: "Deep-Space Telescope", price: 310_000_000, category: "Space", note: "Infrared exoplanet imager" },
  { id: "reforest", name: "Rainforest Sanctuary", price: 150_000_000, category: "Impact", note: "500,000 acres protected permanently" },
  { id: "city", name: "Modular Green District", price: 420_000_000, category: "Real Estate", note: "Net-zero transit & housing" },
];

export interface BillionBudgetState {
  counts: Record<string, number>;
  spent: number;
  remaining: number;
}

export function computeBillionBudget(counts: Record<string, number>): BillionBudgetState {
  let spent = 0;
  for (const item of BILLION_CATALOG) {
    const qty = Math.max(0, Math.floor(counts[item.id] ?? 0));
    spent += qty * item.price;
  }
  return {
    counts,
    spent,
    remaining: INITIAL_BILLION - spent,
  };
}

export function adjustBillionItem(
  counts: Record<string, number>,
  itemId: string,
  delta: number
): BillionBudgetState {
  const item = BILLION_CATALOG.find((x) => x.id === itemId);
  if (!item) return computeBillionBudget(counts);

  const current = computeBillionBudget(counts);
  const existingQty = Math.max(0, Math.floor(counts[itemId] ?? 0));

  if (delta > 0) {
    const maxAffordable = Math.floor(current.remaining / item.price);
    const added = Math.min(delta, maxAffordable);
    if (added <= 0) return current;
    return computeBillionBudget({ ...counts, [itemId]: existingQty + added });
  }

  const nextQty = Math.max(0, existingQty + delta);
  return computeBillionBudget({ ...counts, [itemId]: nextQty });
}

export function formatUsd(amount: number): string {
  return "$" + amount.toLocaleString("en-US");
}
