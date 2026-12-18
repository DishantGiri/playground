export interface LabIngredient {
  id: string;
  name: string;
  color: string;
  symbol: string;
}

export interface LabDiscovery {
  id: string;
  name: string;
  pair: [string, string];
  color: string;
  rarity: "Common" | "Rare" | "Cosmic";
  description: string;
}

export const LAB_INGREDIENTS: LabIngredient[] = [
  { id: "stardust", name: "Stardust", color: "#FBBF24", symbol: "✦" },
  { id: "nebula", name: "Nebula Mist", color: "#A78BFA", symbol: "☁" },
  { id: "meteor", name: "Meteorite", color: "#94A3B8", symbol: "◆" },
  { id: "plasma", name: "Solar Plasma", color: "#FB7185", symbol: "☀" },
  { id: "cryo", name: "Cryo Crystal", color: "#38BDF8", symbol: "❄" },
  { id: "void", name: "Void Drop", color: "#6366F1", symbol: "◉" },
  { id: "berry", name: "Quantum Berry", color: "#BEF43E", symbol: "✿" },
  { id: "moon", name: "Moonlight", color: "#E2E8F0", symbol: "☽" },
];

export const LAB_RECIPES: LabDiscovery[] = [
  { id: "comet", name: "Frost Comet", pair: ["stardust", "cryo"], color: "#38BDF8", rarity: "Common", description: "Leaves shimmering icy tails across orbits." },
  { id: "nova", name: "Pocket Supernova", pair: ["stardust", "plasma"], color: "#FB7185", rarity: "Rare", description: "Hums softly like a miniature sun." },
  { id: "aurora", name: "Aurora Ribbon", pair: ["nebula", "cryo"], color: "#34D399", rarity: "Common", description: "Ripples emerald light around polar caps." },
  { id: "obsidian", name: "Dark Star Core", pair: ["meteor", "void"], color: "#6366F1", rarity: "Rare", description: "Bends nearby spoonhandles with micro-gravity." },
  { id: "juice", name: "Zero-G Fizz", pair: ["berry", "cryo"], color: "#BEF43E", rarity: "Common", description: "Alien astronauts drink this before launches." },
  { id: "eclipse", name: "Lunar Eclipse Orb", pair: ["moon", "void"], color: "#818CF8", rarity: "Rare", description: "Casts silver rings when spun." },
  { id: "lava", name: "Magma Asteroid", pair: ["meteor", "plasma"], color: "#F97316", rarity: "Common", description: "Warm stone forged inside asteroid belts." },
  { id: "glowshroom", name: "Galactic Glowspore", pair: ["berry", "moon"], color: "#4ADE80", rarity: "Common", description: "Pulses to sub-bass radio waves." },
  { id: "quasar", name: "Quasar Prism", pair: ["plasma", "void"], color: "#F43F5E", rarity: "Cosmic", description: "Projects seven invisible ultraviolet hues." },
  { id: "cloudstone", name: "Aerogel Boulder", pair: ["nebula", "meteor"], color: "#CBD5E1", rarity: "Common", description: "Weighs less than a marshmallow." },
  { id: "sunbeam", name: "Helios Spark", pair: ["stardust", "moon"], color: "#FDE047", rarity: "Common", description: "Nightlight built from twin moons." },
  { id: "elixir", name: "Hyperdrive Nectar", pair: ["berry", "plasma"], color: "#BEF43E", rarity: "Rare", description: "Adds 12% boost to alien jetpacks." },
  { id: "singularity", name: "Pocket Wormhole", pair: ["nebula", "void"], color: "#A78BFA", rarity: "Cosmic", description: "Teleports lost socks between galaxies." },
  { id: "crown", name: "Starchild Crown", pair: ["stardust", "stardust"], color: "#FBBF24", rarity: "Common", description: "Compacted constellation tiara." },
  { id: "moonstone", name: "Tidal Quartz", pair: ["meteor", "moon"], color: "#93C5FD", rarity: "Common", description: "Hums loudest at high tide." },
  { id: "slime", name: "Cosmic Slime", pair: ["nebula", "berry"], color: "#A3E635", rarity: "Common", description: "Bounces twice on alien flooring." },
  { id: "starcore", name: "Iron Core", pair: ["meteor", "meteor"], color: "#64748B", rarity: "Common", description: "Dense heart of a wandering dwarf planet." },
  { id: "prism", name: "Cryo Prism", pair: ["cryo", "cryo"], color: "#7DD3FC", rarity: "Common", description: "Freezes laser beams mid-air." },
  { id: "solarwind", name: "Solar Wind Sail", pair: ["nebula", "plasma"], color: "#FB923C", rarity: "Rare", description: "Catches light pressure for free cruise speed." },
  { id: "darkfruit", name: "Void Plum", pair: ["berry", "void"], color: "#C084FC", rarity: "Rare", description: "Tastes like blueberries and stardate midnight." },
  { id: "twilight", name: "Twilight Pearl", pair: ["nebula", "moon"], color: "#C4B5FD", rarity: "Common", description: "Iridescent dusk trapped in glass." },
  { id: "flare", name: "Corona Gem", pair: ["plasma", "moon"], color: "#F472B6", rarity: "Rare", description: "Forged when sunbeams cross lunar dust." },
  { id: "hyperice", name: "Diamond Hail", pair: ["cryo", "meteor"], color: "#67E8F9", rarity: "Rare", description: "Crystalline shards from Saturn rings." },
  { id: "nebulaSeed", name: "Genesis Sprout", pair: ["stardust", "berry"], color: "#BEF43E", rarity: "Cosmic", description: "Planted to seed fresh emerald worlds." },
];

export function recipeKey(a: string, b: string): string {
  return a < b ? `${a}+${b}` : `${b}+${a}`;
}

export function mixIngredients(a: string, b: string): LabDiscovery | null {
  const key = recipeKey(a, b);
  return LAB_RECIPES.find((r) => recipeKey(r.pair[0], r.pair[1]) === key) ?? null;
}
