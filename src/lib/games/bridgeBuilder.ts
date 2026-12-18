export type BeamMaterial = "wood" | "steel";

export interface BridgeNode {
  id: string;
  x: number;
  y: number;
  anchor?: boolean;
}

export interface BridgeBeam {
  id: string;
  a: string;
  b: string;
  material: BeamMaterial;
  deck: boolean;
  stress: number; // 0..1+
  broken: boolean;
}

export interface BridgeLevel {
  id: string;
  title: string;
  budget: number;
  gapStartX: number;
  gapEndX: number;
  deckY: number;
  nodes: BridgeNode[];
  fixedDeckPairs: Array<[string, string]>;
}

export const BEAM_COST: Record<BeamMaterial, number> = {
  wood: 120,
  steel: 240,
};

export const BRIDGE_LEVELS: BridgeLevel[] = [
  {
    id: "creek",
    title: "Pine Creek Span",
    budget: 1400,
    gapStartX: 160,
    gapEndX: 440,
    deckY: 220,
    nodes: [
      { id: "L0", x: 160, y: 220, anchor: true },
      { id: "L1", x: 160, y: 140, anchor: true },
      { id: "M1", x: 255, y: 220 },
      { id: "M2", x: 345, y: 220 },
      { id: "T1", x: 255, y: 140 },
      { id: "T2", x: 345, y: 140 },
      { id: "R0", x: 440, y: 220, anchor: true },
      { id: "R1", x: 440, y: 140, anchor: true },
    ],
    fixedDeckPairs: [],
  },
  {
    id: "gorge",
    title: "Red Canyon Gorge",
    budget: 2200,
    gapStartX: 130,
    gapEndX: 470,
    deckY: 230,
    nodes: [
      { id: "L0", x: 130, y: 230, anchor: true },
      { id: "L1", x: 130, y: 145, anchor: true },
      { id: "M1", x: 215, y: 230 },
      { id: "M2", x: 300, y: 230 },
      { id: "M3", x: 385, y: 230 },
      { id: "T1", x: 215, y: 145 },
      { id: "T2", x: 300, y: 135 },
      { id: "T3", x: 385, y: 145 },
      { id: "R0", x: 470, y: 230, anchor: true },
      { id: "R1", x: 470, y: 145, anchor: true },
    ],
    fixedDeckPairs: [],
  },
  {
    id: "abyss",
    title: "Twin Spire Crossing",
    budget: 2800,
    gapStartX: 110,
    gapEndX: 490,
    deckY: 235,
    nodes: [
      { id: "L0", x: 110, y: 235, anchor: true },
      { id: "L1", x: 110, y: 140, anchor: true },
      { id: "M1", x: 205, y: 235 },
      { id: "M2", x: 300, y: 235 },
      { id: "M3", x: 395, y: 235 },
      { id: "T1", x: 205, y: 145 },
      { id: "T2", x: 300, y: 120 },
      { id: "T3", x: 395, y: 145 },
      { id: "P0", x: 300, y: 315, anchor: true },
      { id: "R0", x: 490, y: 235, anchor: true },
      { id: "R1", x: 490, y: 140, anchor: true },
    ],
    fixedDeckPairs: [],
  },
];

export function getBridgeLevel(index: number): BridgeLevel {
  if (index >= 0 && index < BRIDGE_LEVELS.length) {
    return BRIDGE_LEVELS[index];
  }
  const tier = index - BRIDGE_LEVELS.length + 1;
  const spanWidth = Math.min(410, 340 + tier * 10);
  const gapStartX = Math.round((600 - spanWidth) / 2);
  const gapEndX = gapStartX + spanWidth;
  const deckY = 230;
  const segments = Math.min(5, 4 + Math.floor(tier / 3));
  const nodes: BridgeNode[] = [
    { id: "L0", x: gapStartX, y: deckY, anchor: true },
    { id: "L1", x: gapStartX, y: 138, anchor: true },
  ];
  for (let i = 1; i < segments; i++) {
    const x = Math.round(gapStartX + (spanWidth * i) / segments);
    nodes.push({ id: `M${i}`, x, y: deckY });
    nodes.push({ id: `T${i}`, x, y: 132 - (i % 2) * 14 });
  }
  if (tier % 2 === 1) {
    nodes.push({ id: "P0", x: 300, y: 312, anchor: true });
  }
  nodes.push(
    { id: "R0", x: gapEndX, y: deckY, anchor: true },
    { id: "R1", x: gapEndX, y: 138, anchor: true }
  );

  return {
    id: `endless-${index + 1}`,
    title: `Sector Span #${index + 1}`,
    budget: 2400 + segments * 320,
    gapStartX,
    gapEndX,
    deckY,
    nodes,
    fixedDeckPairs: [],
  };
}

export function beamSpentCost(beams: BridgeBeam[]): number {
  return beams.reduce((acc, b) => acc + BEAM_COST[b.material], 0);
}

/** Check whether a continuous deck path connects L0 -> R0 and analyze structural support */
export function evaluateBridge(
  level: BridgeLevel,
  beams: BridgeBeam[]
): {
  passable: boolean;
  failX: number | null;
  reason: string;
  deckRoute: BridgeNode[];
  updatedBeams: BridgeBeam[];
} {
  const nodeMap = new Map(level.nodes.map((n) => [n.id, n]));
  const updated = beams.map((b) => ({ ...b, stress: 0, broken: false }));

  // Build adjacency graph along deckY nodes to trace the road surface L0 -> R0
  const adj = new Map<string, BridgeBeam[]>();
  for (const b of updated) {
    if (!adj.has(b.a)) adj.set(b.a, []);
    if (!adj.has(b.b)) adj.set(b.b, []);
    adj.get(b.a)!.push(b);
    adj.get(b.b)!.push(b);
  }

  // BFS on deck-level nodes (y === level.deckY)
  const queue: string[][] = [["L0"]];
  const visited = new Set<string>(["L0"]);
  let roadIds: string[] | null = null;

  while (queue.length > 0) {
    const path = queue.shift()!;
    const cur = path[path.length - 1];
    if (cur === "R0") {
      roadIds = path;
      break;
    }
    for (const edge of adj.get(cur) ?? []) {
      const next = edge.a === cur ? edge.b : edge.a;
      const node = nodeMap.get(next);
      if (node && Math.abs(node.y - level.deckY) <= 4 && !visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }

  if (!roadIds) {
    return {
      passable: false,
      failX: level.gapStartX + 30,
      reason: "Connect a complete horizontal road deck from left bank to right bank!",
      deckRoute: [],
      updatedBeams: updated,
    };
  }

  // For every non-anchor deck node along the road, check truss triangulation (>= 2 distinct connections incl. upper/lower bracing)
  const deckRoute = roadIds.map((id) => nodeMap.get(id)!);
  for (let i = 0; i < roadIds.length - 1; i++) {
    const u = roadIds[i];
    const v = roadIds[i + 1];
    const segBeam = updated.find(
      (b) => (b.a === u && b.b === v) || (b.a === v && b.b === u)
    )!;
    const nu = nodeMap.get(u)!;
    const nv = nodeMap.get(v)!;
    const spanLen = Math.hypot(nv.x - nu.x, nv.y - nu.y);

    // Count bracing struts attached to u or v going off-deck (y != deckY)
    const uBraces = (adj.get(u) ?? []).filter((e) => {
      const o = nodeMap.get(e.a === u ? e.b : e.a);
      return o && Math.abs(o.y - level.deckY) > 10;
    });
    const vBraces = (adj.get(v) ?? []).filter((e) => {
      const o = nodeMap.get(e.a === v ? e.b : e.a);
      return o && Math.abs(o.y - level.deckY) > 10;
    });

    const isUnbraced = !nu.anchor && uBraces.length === 0 ? true : !nv.anchor && vBraces.length === 0;
    const stress =
      (spanLen / (segBeam.material === "steel" ? 190 : 120)) *
      (isUnbraced ? 1.45 : 0.72);
    segBeam.stress = Math.round(stress * 100) / 100;

    if (stress > 1.0) {
      segBeam.broken = true;
      return {
        passable: false,
        failX: (nu.x + nv.x) / 2,
        reason: isUnbraced
          ? "Deck collapsed! Add diagonal truss beams to support center nodes."
          : "Wood deck snapped under cargo weight — upgrade to steel or add truss support!",
        deckRoute,
        updatedBeams: updated,
      };
    }
  }

  return {
    passable: true,
    failX: null,
    reason: "Bridge held strong! Cargo truck crossed safely.",
    deckRoute,
    updatedBeams: updated,
  };
}
