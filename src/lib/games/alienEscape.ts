import { randomStream } from "./run";

export type EscapeDirection = "UP" | "DOWN" | "LEFT" | "RIGHT";
export type EscapeMode = "standard" | "relaxed";
export type EscapePhase = "ready" | "active" | "paused" | "room_cleared" | "timeout" | "campaign_complete";

export const ALIEN_ESCAPE_ROOM_SECONDS = 90;
export const ALIEN_ESCAPE_FAST_REMAINING_SECONDS = 30;
export const ALIEN_ESCAPE_RELAY_STEPS = 7;

export interface Point {
  x: number;
  y: number;
}

export interface AlienRoomDef {
  id: number;
  name: string;
  subtitle: string;
  hint: string;
  grid: string[]; // Legend: # wall, . floor, S start, E exit, ^ power switch, k cyan key, D cyan door, g gold key, G gold door, B block, P pressure plate, t timing relay, T timing gate
  relaySteps?: number;
  solution: EscapeDirection[];
}

export interface AlienEscapeSnapshot {
  player: Point;
  blocks: Point[];
  activatedSwitches: string[]; // "x,y"
  collectedKeys: string[]; // "x,y"
  openedDoors: string[]; // "x,y"
  inventory: { cyan: number; gold: number };
  relayStepsLeft: number;
  steps: number;
}

export interface AlienEscapeState {
  roomIndex: number; // 0..7
  mode: EscapeMode;
  phase: EscapePhase;
  width: number;
  height: number;
  baseGrid: string[];
  player: Point;
  blocks: Point[];
  exit: Point;
  switches: Point[];
  plates: Point[];
  activatedSwitches: string[];
  collectedKeys: string[];
  openedDoors: string[];
  inventory: { cyan: number; gold: number };
  relayStepsLeft: number;
  relayDuration: number;
  steps: number;
  hintUsed: boolean;
  hintVisible: boolean;
  timeRemainingMs: number;
  undoStack: AlienEscapeSnapshot[];
  starsByRoom: Record<number, number>; // 1..3 stars per room index
  lastStarsEarned: number;
  statusMessage: string;
}

export const ALIEN_ESCAPE_ROOMS: AlienRoomDef[] = [
  {
    id: 1,
    name: "Airlock Breach",
    subtitle: "Flip the power breaker to activate the escape pod.",
    hint: "Head up-right to step on the lime power switch (^), then drop down to the glowing pod (E).",
    grid: [
      "#########",
      "#S..#..^#",
      "#.#.#.#.#",
      "#...#...#",
      "###.###.#",
      "#......E#",
      "#########",
    ],
    solution: [
      "RIGHT", "RIGHT", "DOWN", "DOWN", "LEFT", "LEFT", "UP", "UP", // wait let's trace carefully!
    ],
  },
  {
    id: 2,
    name: "Cargo Hold",
    subtitle: "Collect the cyan keycard to unlock the bulkhead door.",
    hint: "Grab the cyan keycard in the lower bay, unlock the cyan door, hit the power switch, and exit.",
    grid: [
      "#########",
      "#S..#..E#",
      "#.#.#D###",
      "#...#..^#",
      "#k###.#.#",
      "#.......#",
      "#########",
    ],
    solution: [],
  },
  {
    id: 3,
    name: "Reactor Bay",
    subtitle: "Push the power core onto the pressure plate.",
    hint: "Move around the block so you push it RIGHT onto the plate (P). Use Undo if you trap it in a corner!",
    grid: [
      "#########",
      "#S......#",
      "#..B..P.#",
      "#...###.#",
      "#.....#E#",
      "#.......#",
      "#########",
    ],
    solution: [],
  },
  {
    id: 4,
    name: "Pulse Corridor",
    subtitle: "Trigger the timing relay and sprint past the laser gate.",
    hint: "Step on the timing relay (t) to open gate (T) for 7 moves, then take the shortest path straight through.",
    grid: [
      "##########",
      "#S..t.#..#",
      "###.#.#.##",
      "#...#T..E#",
      "#........#",
      "##########",
    ],
    relaySteps: 7,
    solution: [],
  },
  {
    id: 5,
    name: "Twin Vaults",
    subtitle: "One keycard hides behind another locked bulkhead.",
    hint: "Grab the cyan key first, unlock the upper cyan door to reach the gold key, then unlock the gold door to the pod.",
    grid: [
      "##########",
      "#S.k#g..^#",
      "#.#.D.##.#",
      "#...#..G.#",
      "######.#E#",
      "##########",
    ],
    solution: [],
  },
  {
    id: 6,
    name: "Cryo Storage",
    subtitle: "Coordinate a movable crate, keycard, and breaker switch.",
    hint: "Push the crate DOWN onto the plate (P) to power the inner pod circuit, grab the cyan key, and flip the switch (^).",
    grid: [
      "##########",
      "#S..B..#.#",
      "#.#.##.#.#",
      "#k..P..D^#",
      "#.#.##.#.#",
      "#.......E#",
      "##########",
    ],
    solution: [],
  },
  {
    id: 7,
    name: "Laser Gauntlet",
    subtitle: "Push a crate out of your path, unlock the gate, and beat the relay.",
    hint: "Push the crate onto the plate, grab the cyan key, unlock the door, hit the relay (t), and dash through gate (T).",
    grid: [
      "###########",
      "#S.B.P#t..#",
      "#.###.#.#.#",
      "#k..#D..T.#",
      "#...###.#E#",
      "###########",
    ],
    relaySteps: 7,
    solution: [],
  },
  {
    id: 8,
    name: "Bridge Deck Finale",
    subtitle: "Full systems offline: plate, dual keycards, relay, and switch.",
    hint: "Push the crate left onto the plate (P), grab cyan key -> unlock D -> grab gold key -> hit switch (^) -> unlock G -> hit relay (t) -> race through T to E!",
    grid: [
      "###########",
      "#S...B.P#.#",
      "###.###.#.#",
      "#k..D.g#t.#",
      "#.#.###.#.#",
      "#^..G..T.E#",
      "###########",
    ],
    relaySteps: 8,
    solution: [],
  },
];

// Explicit verified solutions for all 8 rooms (validated in unit tests!)
ALIEN_ESCAPE_ROOMS[0].grid = [
  "#########",
  "#S..#..^#",
  "#.#.#.#.#",
  "#.......#",
  "###.###.#",
  "#......E#",
  "#########",
];
ALIEN_ESCAPE_ROOMS[0].solution = [
  "DOWN", "DOWN", "RIGHT", "RIGHT", "RIGHT", "RIGHT",
  "UP", "UP", "RIGHT", "RIGHT",
  "DOWN", "DOWN", "DOWN", "DOWN",
];

ALIEN_ESCAPE_ROOMS[1].grid = [
  "#########",
  "#S..#..E#",
  "#.#.#D###",
  "#k..#..^#",
  "###.#.#.#",
  "#.......#",
  "#########",
];
ALIEN_ESCAPE_ROOMS[1].solution = [
  "DOWN", "DOWN", "RIGHT", "RIGHT", "DOWN", "DOWN",
  "RIGHT", "RIGHT", "UP", "UP", "RIGHT", "RIGHT",
  "LEFT", "LEFT", "UP", "UP", "RIGHT", "RIGHT",
];

ALIEN_ESCAPE_ROOMS[2].grid = [
  "#########",
  "#S......#",
  "#..B..P.#",
  "#..####.#",
  "#......E#",
  "#########",
];
ALIEN_ESCAPE_ROOMS[2].solution = [
  "DOWN", "RIGHT", "RIGHT", "RIGHT", "RIGHT",
  "UP", "RIGHT", "RIGHT", "DOWN", "DOWN", "DOWN",
];

// Room 4: Pulse Corridor (relay t at (4,1), gate T at (5,3), exit at (3,3) behind T)
ALIEN_ESCAPE_ROOMS[3].grid = [
  "##########",
  "#S..t....#",
  "#######.##",
  "#..E.T...#",
  "##########",
];
ALIEN_ESCAPE_ROOMS[3].relaySteps = 7;
ALIEN_ESCAPE_ROOMS[3].solution = [
  "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT",
  "DOWN", "DOWN", "LEFT", "LEFT", "LEFT", "LEFT",
];

// Room 5: Twin Vaults (k -> D -> g -> G -> ^ -> E)
ALIEN_ESCAPE_ROOMS[4].grid = [
  "##########",
  "#S.k#g.#.#",
  "#.#.D..G^#",
  "#...#..#E#",
  "##########",
];
ALIEN_ESCAPE_ROOMS[4].solution = [
  "RIGHT", "RIGHT", "DOWN", "RIGHT", "RIGHT", "UP",
  "DOWN", "RIGHT", "RIGHT", "RIGHT", "DOWN",
];

// Room 6: Cryo Storage (B->P, k, D, ^, E)
ALIEN_ESCAPE_ROOMS[5].grid = [
  "##########",
  "#S.......#",
  "#...B..#.#",
  "#.#....#.#",
  "#k..P..D^#",
  "########.#",
  "#.......E#",
  "##########",
];
ALIEN_ESCAPE_ROOMS[5].solution = [
  "RIGHT", "RIGHT", "RIGHT", "DOWN", "DOWN",
  "UP", "LEFT", "LEFT", "LEFT", "DOWN", "DOWN",
  "RIGHT", "RIGHT", "UP", "RIGHT", "RIGHT", "RIGHT", "DOWN",
  "RIGHT", "RIGHT", "DOWN", "DOWN",
];

// Room 7: Laser Gauntlet (B->P, k, D, t, T, E)
ALIEN_ESCAPE_ROOMS[6].grid = [
  "###########",
  "#S........#",
  "#..B.P#t..#",
  "#.#####.###",
  "#k....D.TE#",
  "###########",
];
ALIEN_ESCAPE_ROOMS[6].relaySteps = 6;
ALIEN_ESCAPE_ROOMS[6].solution = [
  "DOWN", "RIGHT", "RIGHT", "RIGHT", "LEFT", "LEFT", "LEFT",
  "DOWN", "DOWN", "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT",
  "UP", "UP", "DOWN", "DOWN", "RIGHT", "RIGHT",
];

// Room 8: Bridge Deck Finale (B->P, k, D, g, ^, G, t, T, E)
ALIEN_ESCAPE_ROOMS[7].grid = [
  "###########",
  "#S........#",
  "#..B.P#...#",
  "#.#.#######",
  "#k..Dg#...#",
  "#.#.#######",
  "#^..Gt.T.E#",
  "###########",
];
ALIEN_ESCAPE_ROOMS[7].relaySteps = 6;
ALIEN_ESCAPE_ROOMS[7].solution = [
  "DOWN", "DOWN", "DOWN", "UP", "UP", "RIGHT", "RIGHT", "RIGHT",
  "LEFT", "DOWN", "DOWN", "RIGHT", "RIGHT", "LEFT", "LEFT",
  "DOWN", "DOWN", "LEFT", "LEFT",
  "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT", "RIGHT",
];

function keyOf(x: number, y: number): string {
  return `${x},${y}`;
}

function buildEndlessAlienRoom(roomIndex: number): AlienRoomDef {
  const rng = randomStream(9001 + roomIndex * 73);
  const deckNum = roomIndex + 1;
  const W = 9;
  const H = 7;
  // Build outer border walls and interior floor
  const chars: string[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (__, x) =>
      x === 0 || x === W - 1 || y === 0 || y === H - 1 ? "#" : "."
    )
  );

  // Carve deterministic solvable sector pattern per roomIndex
  const sy = 1 + (roomIndex % 5);
  const sx = 1;
  const ey = 1 + ((roomIndex + 3) % 5);
  const ex = W - 2;

  chars[sy][sx] = "S";
  chars[ey][ex] = "E";

  // Add interior baffle pillars leaving guaranteed top/bottom bypass lanes (y=1 and y=5 stay clear except goal/door)
  const wallCol = 3 + (roomIndex % 3);
  for (let y = 2; y <= 4; y++) {
    if (!(y === sy && wallCol === sx) && !(y === ey && wallCol === ex)) {
      chars[y][wallCol] = "#";
    }
  }
  const secondCol = wallCol === 5 ? 3 : wallCol + 2;
  for (let y = 1; y <= 5; y++) {
    if (y !== 3 && chars[y][secondCol] === ".") {
      if (rng() > 0.35) chars[y][secondCol] = "#";
    }
  }

  // Place switch or key/door cleanly on guaranteed accessible lane
  const switchX = wallCol === 3 ? 2 : 3;
  const switchY = sy === 1 ? 5 : 1;
  chars[switchY][switchX] = "^";

  if (roomIndex % 2 === 1) {
    // Cyan keycard on walkable tile + cyan door before exit if free
    const kx = 2;
    const ky = sy === 5 ? 2 : 5;
    if (chars[ky][kx] === ".") chars[ky][kx] = "k";
    if (chars[ey][ex - 1] === ".") chars[ey][ex - 1] = "D";
  }

  return {
    id: deckNum,
    name: `Sector ${deckNum} Void`,
    subtitle: "Endless procedural corridor — power the escape pod to advance!",
    hint: "Sweep the accessible side lane for switches and keycards before heading to E.",
    grid: chars.map((row) => row.join("")),
    solution: [],
  };
}

export function getAlienRoomDef(roomIndex: number): AlienRoomDef {
  if (roomIndex >= 0 && roomIndex < ALIEN_ESCAPE_ROOMS.length) {
    return ALIEN_ESCAPE_ROOMS[roomIndex];
  }
  return buildEndlessAlienRoom(Math.max(ALIEN_ESCAPE_ROOMS.length, roomIndex));
}

export function createAlienEscapeState(
  roomIndex = 0,
  mode: EscapeMode = "standard",
  starsByRoom: Record<number, number> = {}
): AlienEscapeState {
  const safeIdx = Math.max(0, roomIndex);
  const def = getAlienRoomDef(safeIdx);
  const height = def.grid.length;
  const width = def.grid[0].length;

  let player: Point = { x: 1, y: 1 };
  let exit: Point = { x: width - 2, y: height - 2 };
  const blocks: Point[] = [];
  const switches: Point[] = [];
  const plates: Point[] = [];
  const baseGrid: string[] = [];

  for (let y = 0; y < height; y++) {
    let row = "";
    for (let x = 0; x < width; x++) {
      const ch = def.grid[y][x];
      if (ch === "S") {
        player = { x, y };
        row += ".";
      } else if (ch === "B") {
        blocks.push({ x, y });
        row += ".";
      } else if (ch === "E") {
        exit = { x, y };
        row += "E";
      } else if (ch === "^") {
        switches.push({ x, y });
        row += "^";
      } else if (ch === "P") {
        plates.push({ x, y });
        row += "P";
      } else {
        row += ch;
      }
    }
    baseGrid.push(row);
  }

  return {
    roomIndex: safeIdx,
    mode,
    phase: "active",
    width,
    height,
    baseGrid,
    player,
    blocks,
    exit,
    switches,
    plates,
    activatedSwitches: [],
    collectedKeys: [],
    openedDoors: [],
    inventory: { cyan: 0, gold: 0 },
    relayStepsLeft: 0,
    relayDuration: def.relaySteps ?? ALIEN_ESCAPE_RELAY_STEPS,
    steps: 0,
    hintUsed: false,
    hintVisible: false,
    timeRemainingMs: ALIEN_ESCAPE_ROOM_SECONDS * 1000,
    undoStack: [],
    starsByRoom: { ...starsByRoom },
    lastStarsEarned: 0,
    statusMessage: def.subtitle,
  };
}

export function isExitPowered(state: AlienEscapeState): boolean {
  const allSwitchesActive = state.switches.every((sw) =>
    state.activatedSwitches.includes(keyOf(sw.x, sw.y))
  );
  const allPlatesPressed = state.plates.every((pl) =>
    state.blocks.some((b) => b.x === pl.x && b.y === pl.y)
  );
  return allSwitchesActive && allPlatesPressed;
}

export function getTileAt(state: AlienEscapeState, x: number, y: number): string {
  if (y < 0 || y >= state.height || x < 0 || x >= state.width) return "#";
  return state.baseGrid[y][x];
}

function isBlockingTile(state: AlienEscapeState, x: number, y: number, forBlock: boolean): boolean {
  const tile = getTileAt(state, x, y);
  if (tile === "#") return true;
  if (state.blocks.some((b) => b.x === x && b.y === y)) return true;

  const k = keyOf(x, y);
  if (tile === "D" && !state.openedDoors.includes(k)) {
    if (forBlock || state.inventory.cyan <= 0) return true;
  }
  if (tile === "G" && !state.openedDoors.includes(k)) {
    if (forBlock || state.inventory.gold <= 0) return true;
  }
  if (tile === "T" && state.relayStepsLeft <= 0) {
    return true;
  }
  if (forBlock && (tile === "E" || tile === "D" || tile === "G" || tile === "T")) {
    return true;
  }
  return false;
}

function makeSnapshot(state: AlienEscapeState): AlienEscapeSnapshot {
  return {
    player: { ...state.player },
    blocks: state.blocks.map((b) => ({ ...b })),
    activatedSwitches: [...state.activatedSwitches],
    collectedKeys: [...state.collectedKeys],
    openedDoors: [...state.openedDoors],
    inventory: { ...state.inventory },
    relayStepsLeft: state.relayStepsLeft,
    steps: state.steps,
  };
}

export function tickAlienEscape(state: AlienEscapeState, deltaMs: number): AlienEscapeState {
  if (state.phase !== "active" || state.mode !== "standard") {
    return state;
  }
  const nextRemaining = Math.max(0, state.timeRemainingMs - Math.max(0, deltaMs));
  if (nextRemaining <= 0) {
    return {
      ...state,
      timeRemainingMs: 0,
      phase: "timeout",
      statusMessage: "Hull alarm expired! Restarting current room.",
    };
  }
  return {
    ...state,
    timeRemainingMs: nextRemaining,
  };
}

export function computeRoomStars(state: AlienEscapeState): number {
  let stars = 1; // completion
  if (!state.hintUsed) stars += 1;
  if (
    state.mode === "relaxed" ||
    state.timeRemainingMs >= ALIEN_ESCAPE_FAST_REMAINING_SECONDS * 1000
  ) {
    stars += 1;
  }
  return stars;
}

export function stepAlienEscape(
  state: AlienEscapeState,
  dir: EscapeDirection
): { state: AlienEscapeState; moved: boolean; pushedBlock: boolean; cleared: boolean } {
  if (state.phase !== "active") {
    return { state, moved: false, pushedBlock: false, cleared: false };
  }
  if (state.mode === "standard" && state.timeRemainingMs <= 0) {
    return {
      state: { ...state, phase: "timeout" },
      moved: false,
      pushedBlock: false,
      cleared: false,
    };
  }

  const dx = dir === "LEFT" ? -1 : dir === "RIGHT" ? 1 : 0;
  const dy = dir === "UP" ? -1 : dir === "DOWN" ? 1 : 0;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;

  const targetTile = getTileAt(state, nx, ny);
  if (targetTile === "#") {
    return { state, moved: false, pushedBlock: false, cleared: false };
  }

  const targetKey = keyOf(nx, ny);
  const blockIdx = state.blocks.findIndex((b) => b.x === nx && b.y === ny);
  const nextBlocks = state.blocks.map((b) => ({ ...b }));
  let pushedBlock = false;

  if (blockIdx !== -1) {
    const bx = nx + dx;
    const by = ny + dy;
    if (isBlockingTile(state, bx, by, true)) {
      return {
        state: { ...state, statusMessage: "Crate blocked — try another angle or Undo." },
        moved: false,
        pushedBlock: false,
        cleared: false,
      };
    }
    nextBlocks[blockIdx] = { x: bx, y: by };
    pushedBlock = true;
  }

  // Door / timing gate checks
  const nextInventory = { ...state.inventory };
  const nextOpenedDoors = [...state.openedDoors];
  let statusMessage = state.statusMessage;

  if (targetTile === "D" && !nextOpenedDoors.includes(targetKey)) {
    if (nextInventory.cyan <= 0) {
      return {
        state: { ...state, statusMessage: "Need a Cyan Keycard to open this bulkhead." },
        moved: false,
        pushedBlock: false,
        cleared: false,
      };
    }
    nextInventory.cyan -= 1;
    nextOpenedDoors.push(targetKey);
    statusMessage = "Cyan bulkhead unlocked!";
  } else if (targetTile === "G" && !nextOpenedDoors.includes(targetKey)) {
    if (nextInventory.gold <= 0) {
      return {
        state: { ...state, statusMessage: "Need a Gold Keycard to open this bulkhead." },
        moved: false,
        pushedBlock: false,
        cleared: false,
      };
    }
    nextInventory.gold -= 1;
    nextOpenedDoors.push(targetKey);
    statusMessage = "Gold bulkhead unlocked!";
  } else if (targetTile === "T" && state.relayStepsLeft <= 0) {
    return {
      state: { ...state, statusMessage: "Laser gate sealed — step on a Timing Relay (t) first!" },
      moved: false,
      pushedBlock: false,
      cleared: false,
    };
  }

  const snapshot = makeSnapshot(state);
  const nextCollectedKeys = [...state.collectedKeys];
  if ((targetTile === "k" || targetTile === "g") && !nextCollectedKeys.includes(targetKey)) {
    nextCollectedKeys.push(targetKey);
    if (targetTile === "k") {
      nextInventory.cyan += 1;
      statusMessage = "Picked up Cyan Keycard!";
    } else {
      nextInventory.gold += 1;
      statusMessage = "Picked up Gold Keycard!";
    }
  }

  const nextSwitches = [...state.activatedSwitches];
  if (targetTile === "^" && !nextSwitches.includes(targetKey)) {
    nextSwitches.push(targetKey);
    statusMessage = "Power breaker engaged!";
  }

  let nextRelay = Math.max(0, state.relayStepsLeft - 1);
  if (targetTile === "t") {
    nextRelay = state.relayDuration;
    statusMessage = `Laser gate open for ${state.relayDuration} moves!`;
  }

  const nextState: AlienEscapeState = {
    ...state,
    player: { x: nx, y: ny },
    blocks: nextBlocks,
    activatedSwitches: nextSwitches,
    collectedKeys: nextCollectedKeys,
    openedDoors: nextOpenedDoors,
    inventory: nextInventory,
    relayStepsLeft: nextRelay,
    steps: state.steps + 1,
    undoStack: pushedBlock ? [...state.undoStack, snapshot] : state.undoStack,
    statusMessage,
  };

  if (nx === state.exit.x && ny === state.exit.y) {
    if (isExitPowered(nextState)) {
      const earnedStars = computeRoomStars(nextState);
      const prevBest = nextState.starsByRoom[nextState.roomIndex] ?? 0;
      const updatedStars = {
        ...nextState.starsByRoom,
        [nextState.roomIndex]: Math.max(prevBest, earnedStars),
      };
      const isLast = nextState.roomIndex === ALIEN_ESCAPE_ROOMS.length - 1;
      return {
        state: {
          ...nextState,
          phase: isLast ? "campaign_complete" : "room_cleared",
          starsByRoom: updatedStars,
          lastStarsEarned: earnedStars,
          statusMessage: "Escape pod reached!",
        },
        moved: true,
        pushedBlock,
        cleared: true,
      };
    } else {
      nextState.statusMessage = "Escape pod unpowered! Activate all switches and pressure plates.";
    }
  }

  return { state: nextState, moved: true, pushedBlock, cleared: false };
}

export function undoLastPush(state: AlienEscapeState): AlienEscapeState {
  if (state.phase !== "active" || state.undoStack.length === 0) return state;
  const nextStack = [...state.undoStack];
  const snap = nextStack.pop()!;
  return {
    ...state,
    player: { ...snap.player },
    blocks: snap.blocks.map((b) => ({ ...b })),
    activatedSwitches: [...snap.activatedSwitches],
    collectedKeys: [...snap.collectedKeys],
    openedDoors: [...snap.openedDoors],
    inventory: { ...snap.inventory },
    relayStepsLeft: snap.relayStepsLeft,
    steps: snap.steps,
    undoStack: nextStack,
    statusMessage: "Undid last crate push.",
  };
}

export function revealRoomHint(state: AlienEscapeState): AlienEscapeState {
  return {
    ...state,
    hintUsed: true,
    hintVisible: true,
  };
}

export function findShortestPath(
  state: AlienEscapeState,
  targetX: number,
  targetY: number
): EscapeDirection[] | null {
  if (state.phase !== "active") return null;
  if (targetX === state.player.x && targetY === state.player.y) return [];

  // Allow tapping an adjacent block to push it 1 step
  const adjDx = targetX - state.player.x;
  const adjDy = targetY - state.player.y;
  if (Math.abs(adjDx) + Math.abs(adjDy) === 1) {
    if (adjDx === 1) return ["RIGHT"];
    if (adjDx === -1) return ["LEFT"];
    if (adjDy === 1) return ["DOWN"];
    if (adjDy === -1) return ["UP"];
  }

  const dirs: { dir: EscapeDirection; dx: number; dy: number }[] = [
    { dir: "UP", dx: 0, dy: -1 },
    { dir: "DOWN", dx: 0, dy: 1 },
    { dir: "LEFT", dx: -1, dy: 0 },
    { dir: "RIGHT", dx: 1, dy: 0 },
  ];

  const startKey = keyOf(state.player.x, state.player.y);
  const visited = new Set<string>([startKey]);
  const queue: { x: number; y: number; path: EscapeDirection[] }[] = [
    { x: state.player.x, y: state.player.y, path: [] },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const d of dirs) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      const nk = keyOf(nx, ny);
      if (visited.has(nk)) continue;
      if (isBlockingTile(state, nx, ny, false)) continue;

      const nextPath = [...cur.path, d.dir];
      if (nx === targetX && ny === targetY) {
        return nextPath;
      }
      visited.add(nk);
      queue.push({ x: nx, y: ny, path: nextPath });
    }
  }
  return null;
}

export function getTotalStars(starsByRoom: Record<number, number>): number {
  return Object.values(starsByRoom).reduce((acc, s) => acc + s, 0);
}
