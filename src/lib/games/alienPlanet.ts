export type PlanetTileType = "empty" | "atmo" | "ocean" | "flora" | "crystal" | "dome";

export interface PlanetTileSpec {
  type: PlanetTileType;
  label: string;
  color: string;
  cost: number;
  oxygen: number;
  energy: number;
  life: number;
  tech: number;
  summary: string;
}

export const PLANET_TILES: Record<PlanetTileType, PlanetTileSpec> = {
  empty: {
    type: "empty",
    label: "Crater Rock",
    color: "#1E293B",
    cost: 0,
    oxygen: 0,
    energy: 0,
    life: 0,
    tech: 0,
    summary: "Untamed basalt surface ready for terraforming.",
  },
  atmo: {
    type: "atmo",
    label: "Atmo Tower",
    color: "#38BDF8",
    cost: 20,
    oxygen: 24,
    energy: -8,
    life: 6,
    tech: 10,
    summary: "+24 Oxygen · Adjacent Oceans gain bonus Life",
  },
  ocean: {
    type: "ocean",
    label: "Liquid Basin",
    color: "#2563EB",
    cost: 15,
    oxygen: 14,
    energy: 4,
    life: 16,
    tech: 0,
    summary: "+14 Oxygen · +16 Life",
  },
  flora: {
    type: "flora",
    label: "Bio Forest",
    color: "#22C55E",
    cost: 15,
    oxygen: 16,
    energy: 0,
    life: 24,
    tech: 4,
    summary: "+24 Life · Thrives next to Liquid Basins",
  },
  crystal: {
    type: "crystal",
    label: "Solar Crystal",
    color: "#FBBF24",
    cost: 15,
    oxygen: 0,
    energy: 28,
    life: 0,
    tech: 14,
    summary: "+28 Energy · Powers domes & atmosphere towers",
  },
  dome: {
    type: "dome",
    label: "Colony Dome",
    color: "#A78BFA",
    cost: 30,
    oxygen: -6,
    energy: -12,
    life: 14,
    tech: 28,
    summary: "+28 Tech · Needs Oxygen & Energy support",
  },
};

export interface PlanetMetrics {
  oxygen: number;
  energy: number;
  life: number;
  tech: number;
  synergies: number;
  habitabilityScore: number;
  tierName: string;
}

export const PLANET_GRID_SIZE = 5;

export function evaluatePlanet(grid: PlanetTileType[]): PlanetMetrics {
  let oxygen = 10;
  let energy = 20;
  let life = 0;
  let tech = 0;
  let synergies = 0;

  for (let i = 0; i < grid.length; i++) {
    const t = PLANET_TILES[grid[i]];
    oxygen += t.oxygen;
    energy += t.energy;
    life += t.life;
    tech += t.tech;

    // Orthogonal adjacency bonuses
    const r = Math.floor(i / PLANET_GRID_SIZE);
    const c = i % PLANET_GRID_SIZE;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push((r - 1) * PLANET_GRID_SIZE + c);
    if (r < PLANET_GRID_SIZE - 1) neighbors.push((r + 1) * PLANET_GRID_SIZE + c);
    if (c > 0) neighbors.push(r * PLANET_GRID_SIZE + (c - 1));
    if (c < PLANET_GRID_SIZE - 1) neighbors.push(r * PLANET_GRID_SIZE + (c + 1));

    for (const ni of neighbors) {
      const nb = grid[ni];
      if (grid[i] === "flora" && nb === "ocean") {
        life += 6;
        synergies++;
      }
      if (grid[i] === "dome" && nb === "crystal") {
        tech += 6;
        energy += 4;
        synergies++;
      }
      if (grid[i] === "atmo" && nb === "ocean") {
        oxygen += 4;
        synergies++;
      }
    }
  }

  const clampedO2 = Math.max(0, Math.min(100, oxygen));
  const clampedEn = Math.max(0, Math.min(100, energy));
  const clampedLife = Math.max(0, Math.min(100, life));
  const clampedTech = Math.max(0, Math.min(100, tech));

  const habitabilityScore = Math.round(
    clampedO2 * 0.28 + clampedEn * 0.22 + clampedLife * 0.28 + clampedTech * 0.22 + synergies * 4
  );

  const tierName =
    habitabilityScore >= 110
      ? "Galactic Paradise"
      : habitabilityScore >= 85
        ? "Thriving Exoplanet"
        : habitabilityScore >= 55
          ? "Habitable Frontier"
          : "Barren Outpost";

  return {
    oxygen: clampedO2,
    energy: clampedEn,
    life: clampedLife,
    tech: clampedTech,
    synergies,
    habitabilityScore,
    tierName,
  };
}
