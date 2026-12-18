import { clamp, randomStream } from "./run";

export type ArenaGameType =
  | "snake-battle"
  | "balloon-battle"
  | "archery-duel"
  | "air-hockey"
  | "pool-battle"
  | "territory-wars"
  | "king-of-the-platform"
  | "last-one-standing"
  | "alien-arena"
  | "alien-racing";

export const ARENA_GAME_TYPES = new Set<string>([
  "snake-battle",
  "balloon-battle",
  "archery-duel",
  "air-hockey",
  "pool-battle",
  "territory-wars",
  "king-of-the-platform",
  "last-one-standing",
  "alien-arena",
  "alien-racing",
]);

export type SnakeDir = "U" | "D" | "L" | "R";

export interface SnakeBody {
  seat: number;
  cells: Array<{ x: number; y: number }>;
  dir: SnakeDir;
  pendingDir: SnakeDir;
  alive: boolean;
}

export interface SkyBalloon {
  id: number;
  x: number;
  y: number;
  r: number;
  vy: number;
  kind: "lime" | "sky" | "gold" | "decoy";
}

export interface ArcheryShot {
  aimX: number; // -80..80
  aimY: number; // -80..80
  impactX: number;
  impactY: number;
  pts: number;
}

export interface PoolBall {
  id: number; // 0 = cue, 1..6 = object balls
  x: number;
  y: number;
  sunk: boolean;
  color: string;
}

export interface TerritoryHex {
  id: number;
  q: number;
  r: number;
  owner: number | null; // seat number or null neutral
  troops: number;
}

export interface ArenaFighter {
  seat: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  alive: boolean;
  dashReadyAt: number;
  respawnAt: number;
}

export interface ArenaBolt {
  owner: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface LosTile {
  id: number;
  gx: number;
  gy: number;
  hp: 2 | 1 | 0; // 2=intact, 1=cracked, 0=void
}

export interface RaceKart {
  seat: number;
  lane: number; // 0..3 continuous
  speed: number;
  progress: number; // 0..1000 per lap
  lap: number; // 1..3
  boost: number; // 0..100
  finishedAt: number | null;
}

export interface ArenaState {
  game: ArenaGameType;
  id: string;
  phase: "active" | "reveal" | "done";
  round: number;
  maxRounds: number;
  until: number;
  lastStepAt: number;
  players: number[];
  scores: Record<number, number>;
  alive: number[];
  winners: number[];
  notice: string;

  // Snake Battle (40x30)
  snakes?: Record<number, SnakeBody>;
  foods?: Array<{ x: number; y: number }>;

  // Balloon Battle (600x360)
  balloons?: SkyBalloon[];

  // Archery Duel (5 rounds)
  windX?: number;
  windY?: number;
  archeryPendingSeats?: number[];
  archeryShots?: Record<number, ArcheryShot>;

  // Air Hockey (600x360)
  puck?: { x: number; y: number; vx: number; vy: number };
  paddles?: Record<number, { x: number; y: number }>;

  // Pool Battle (600x320)
  poolTurn?: number;
  poolBalls?: PoolBall[];

  // Territory Wars (19 hexes)
  territoryTurn?: number;
  territoryHexes?: TerritoryHex[];

  // King of the Platform & Alien Arena
  platformRadius?: number;
  fighters?: Record<number, ArenaFighter>;
  bolts?: ArenaBolt[];

  // Last One Standing (8x6 grid)
  losTiles?: LosTile[];
  losPlayers?: Record<number, { gx: number; gy: number; alive: boolean }>;

  // Alien Racing (3 laps x 1000)
  karts?: Record<number, RaceKart>;
  boostPads?: Array<{ lane: number; pos: number }>;
}

interface ArenaMeta {
  rng: () => number;
  nextEntityId: number;
  secretArchery?: Record<number, ArcheryShot>;
}

const arenaSecrets = new WeakMap<ArenaState, ArenaMeta>();

// 19 hex diamond (radius 2 axial q,r) with Euclidean adjacency distance
const HEX_COORDS: Array<[number, number]> = [
  [-2, 0], [-2, 1], [-2, 2],
  [-1, -1], [-1, 0], [-1, 1], [-1, 2],
  [0, -2], [0, -1], [0, 0], [0, 1], [0, 2],
  [1, -2], [1, -1], [1, 0], [1, 1],
  [2, -2], [2, -1], [2, 0],
];

function hexNeighbors(a: TerritoryHex, b: TerritoryHex): boolean {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  const ds = -a.q - a.r - (-b.q - b.r);
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds)) === 1;
}

const POOL_POCKETS = [
  { x: 18, y: 18 },
  { x: 300, y: 14 },
  { x: 582, y: 18 },
  { x: 18, y: 302 },
  { x: 300, y: 306 },
  { x: 582, y: 302 },
];

const POOL_COLORS = ["#F8FAFC", "#FBBF24", "#38BDF8", "#FB7185", "#A78BFA", "#4ADE80", "#F97316"];

function computeTopWinners(s: ArenaState): number[] {
  if (s.alive.length === 1 && s.players.length >= 2 && (s.game === "snake-battle" || s.game === "king-of-the-platform" || s.game === "last-one-standing")) {
    return [s.alive[0]];
  }
  const best = Math.max(...s.players.map((p) => s.scores[p] ?? 0));
  return s.players.filter((p) => (s.scores[p] ?? 0) === best);
}

export function createArenaState(
  game: ArenaGameType,
  players: number[],
  now: number,
  seed: number
): ArenaState {
  const rng = randomStream(seed || 91);
  const scores = Object.fromEntries(players.map((p) => [p, 0]));
  const state: ArenaState = {
    game,
    id: crypto.randomUUID(),
    phase: "active",
    round: 1,
    maxRounds: game === "archery-duel" ? 5 : game === "territory-wars" ? 15 : 1,
    until: now + 90_000,
    lastStepAt: now,
    players: [...players],
    scores,
    alive: [...players],
    winners: [],
    notice: "Match live!",
  };
  const meta: ArenaMeta = { rng, nextEntityId: 1 };
  arenaSecrets.set(state, meta);

  if (game === "snake-battle") {
    const spawns: Array<{ x: number; y: number; dir: SnakeDir }> = [
      { x: 6, y: 6, dir: "R" },
      { x: 33, y: 23, dir: "L" },
      { x: 33, y: 6, dir: "D" },
      { x: 6, y: 23, dir: "U" },
      { x: 20, y: 5, dir: "D" },
      { x: 20, y: 24, dir: "U" },
      { x: 5, y: 15, dir: "R" },
      { x: 34, y: 15, dir: "L" },
      { x: 14, y: 10, dir: "R" },
      { x: 25, y: 19, dir: "L" },
    ];
    state.snakes = {};
    players.forEach((p, idx) => {
      const sp = spawns[idx % spawns.length];
      state.snakes![p] = {
        seat: p,
        cells: [
          { x: sp.x, y: sp.y },
          { x: sp.x - (sp.dir === "R" ? 1 : sp.dir === "L" ? -1 : 0), y: sp.y - (sp.dir === "D" ? 1 : sp.dir === "U" ? -1 : 0) },
        ],
        dir: sp.dir,
        pendingDir: sp.dir,
        alive: true,
      };
    });
    state.foods = Array.from({ length: 6 }, () => ({
      x: 3 + Math.floor(rng() * 34),
      y: 3 + Math.floor(rng() * 24),
    }));
    state.until = now + 90_000;
    state.notice = "Steer with Arrows/WASD — eat energy pellets and outlast rivals!";
  } else if (game === "balloon-battle") {
    state.balloons = [];
    for (let i = 0; i < 6; i++) {
      state.balloons.push({
        id: meta.nextEntityId++,
        x: 60 + rng() * 480,
        y: 260 + rng() * 100,
        r: 22,
        vy: -(52 + rng() * 40),
        kind: rng() < 0.2 ? "decoy" : rng() < 0.35 ? "gold" : rng() < 0.65 ? "sky" : "lime",
      });
    }
    state.until = now + 40_000;
    state.notice = "Tap drifting lime/blue/gold balloons — avoid striped decoy balloons!";
  } else if (game === "archery-duel") {
    state.windX = Math.round((rng() - 0.5) * 32);
    state.windY = Math.round((rng() - 0.5) * 18);
    state.archeryPendingSeats = [];
    state.archeryShots = {};
    meta.secretArchery = {};
    state.until = now + 20_000;
    state.notice = "Round 1/5: Read the wind indicator and loose your arrow!";
  } else if (game === "air-hockey") {
    state.puck = { x: 300, y: 180, vx: (rng() > 0.5 ? 1 : -1) * 195, vy: (rng() - 0.5) * 140 };
    state.paddles = {
      [players[0]]: { x: 78, y: 180 },
      [players[1] ?? 2]: { x: 522, y: 180 },
    };
    state.until = now + 120_000;
    state.notice = "Defend your side & fire bank shots — first to 7 goals wins!";
  } else if (game === "pool-battle") {
    state.poolTurn = players[0];
    state.poolBalls = [
      { id: 0, x: 165, y: 160, sunk: false, color: POOL_COLORS[0] },
      { id: 1, x: 400, y: 160, sunk: false, color: POOL_COLORS[1] },
      { id: 2, x: 424, y: 146, sunk: false, color: POOL_COLORS[2] },
      { id: 3, x: 424, y: 174, sunk: false, color: POOL_COLORS[3] },
      { id: 4, x: 448, y: 132, sunk: false, color: POOL_COLORS[4] },
      { id: 5, x: 448, y: 160, sunk: false, color: POOL_COLORS[5] },
      { id: 6, x: 448, y: 188, sunk: false, color: POOL_COLORS[6] },
    ];
    state.until = now + 30_000;
    state.notice = `Seat #${state.poolTurn}'s break shot! Aim angle & power.`;
  } else if (game === "territory-wars") {
    const startIndices = [0, 18, 2, 16, 7, 11];
    state.territoryHexes = HEX_COORDS.map(([q, r], id) => ({
      id,
      q,
      r,
      owner: null,
      troops: 1,
    }));
    players.forEach((p, idx) => {
      const hexIdx = startIndices[idx % startIndices.length];
      state.territoryHexes![hexIdx].owner = p;
      state.territoryHexes![hexIdx].troops = 4;
      state.scores[p] = 1;
    });
    state.territoryTurn = players[0];
    state.until = now + 22_000;
    state.notice = `Round 1/15 · Seat #${state.territoryTurn} expands or reinforces adjacent hexes.`;
  } else if (game === "king-of-the-platform") {
    state.platformRadius = 175;
    state.fighters = {};
    players.forEach((p, idx) => {
      const ang = (idx / players.length) * Math.PI * 2;
      state.fighters![p] = {
        seat: p,
        x: 300 + Math.cos(ang) * 85,
        y: 200 + Math.sin(ang) * 85,
        vx: 0,
        vy: 0,
        alive: true,
        dashReadyAt: 0,
        respawnAt: 0,
      };
    });
    state.until = now + 90_000;
    state.notice = "Move & Dash into rivals to knock them off the shrinking platform!";
  } else if (game === "last-one-standing") {
    state.losTiles = [];
    for (let gy = 0; gy < 6; gy++) {
      for (let gx = 0; gx < 8; gx++) {
        state.losTiles.push({ id: gy * 8 + gx, gx, gy, hp: 2 });
      }
    }
    state.losPlayers = {};
    const corners = [
      { gx: 1, gy: 1 },
      { gx: 6, gy: 4 },
      { gx: 6, gy: 1 },
      { gx: 1, gy: 4 },
      { gx: 3, gy: 1 },
      { gx: 4, gy: 4 },
      { gx: 3, gy: 4 },
      { gx: 4, gy: 1 },
    ];
    players.forEach((p, idx) => {
      const pos = corners[idx % corners.length];
      state.losPlayers![p] = { gx: pos.gx, gy: pos.gy, alive: true };
    });
    state.until = now + 75_000;
    state.notice = "Hop to neighboring tiles — cracked floors vanish right behind you!";
  } else if (game === "alien-arena") {
    state.fighters = {};
    state.bolts = [];
    players.forEach((p, idx) => {
      const ang = (idx / players.length) * Math.PI * 2;
      state.fighters![p] = {
        seat: p,
        x: 300 + Math.cos(ang) * 140,
        y: 190 + Math.sin(ang) * 110,
        vx: 0,
        vy: 0,
        alive: true,
        dashReadyAt: 0,
        respawnAt: 0,
      };
    });
    state.until = now + 90_000;
    state.notice = "Move & fire plasma pulses to score 10 tags first!";
  } else if (game === "alien-racing") {
    state.karts = {};
    players.forEach((p, idx) => {
      state.karts![p] = {
        seat: p,
        lane: idx % 4,
        speed: 140,
        progress: 0,
        lap: 1,
        boost: 50,
        finishedAt: null,
      };
    });
    state.boostPads = [
      { lane: 0, pos: 260 },
      { lane: 2, pos: 480 },
      { lane: 1, pos: 740 },
      { lane: 3, pos: 880 },
    ];
    state.until = now + 95_000;
    state.notice = "Switch lanes onto glowing boost pads — first to 3 laps wins!";
  }

  return state;
}

export function sanitizeArenaForViewer(state: ArenaState, _viewerSeat?: number): ArenaState {
  if (state.game !== "archery-duel") return state;
  // Hide other player's arrow coordinates during active round before reveal
  return {
    ...state,
    archeryShots: state.phase === "reveal" || state.phase === "done" ? state.archeryShots : {},
  };
}

export function leaveArena(s: ArenaState, seat: number, _now: number) {
  if (s.phase === "done") return;
  s.players = s.players.filter((p) => p !== seat);
  s.alive = s.alive.filter((p) => p !== seat);
  if (s.snakes?.[seat]) s.snakes[seat].alive = false;
  if (s.fighters?.[seat]) s.fighters[seat].alive = false;
  if (s.losPlayers?.[seat]) s.losPlayers[seat].alive = false;

  if (s.players.length < 2 || s.alive.length <= 1) {
    s.phase = "done";
    s.winners = s.players.length > 0 ? computeTopWinners(s) : [];
    s.notice = `Seat #${seat} left — match ended.`;
  }
}

function finalizeArcheryRound(s: ArenaState, now: number) {
  const meta = arenaSecrets.get(s);
  s.phase = "reveal";
  s.until = now + 3200;
  s.archeryShots = { ...(meta?.secretArchery ?? {}) };
  for (const [seatStr, shot] of Object.entries(s.archeryShots)) {
    s.scores[Number(seatStr)] = (s.scores[Number(seatStr)] ?? 0) + shot.pts;
  }
  s.notice = `Round ${s.round}/5 arrows scored!`;
}

export function tickArenaState(s: ArenaState, now: number): boolean {
  if (s.phase === "done") return false;
  const meta = arenaSecrets.get(s);

  // Reveal-phase transitions
  if (s.phase === "reveal") {
    if (now < s.until) return false;
    if (s.round >= s.maxRounds) {
      s.phase = "done";
      s.winners = computeTopWinners(s);
      s.notice = "Final scores locked!";
      return true;
    }
    s.round += 1;
    s.phase = "active";
    if (meta) {
      s.windX = Math.round((meta.rng() - 0.5) * 34);
      s.windY = Math.round((meta.rng() - 0.5) * 20);
      meta.secretArchery = {};
    }
    s.archeryPendingSeats = [];
    s.archeryShots = {};
    s.until = now + 20_000;
    s.notice = `Round ${s.round}/5: Aim against the wind and shoot!`;
    return true;
  }

  // Turn-based timeout handling
  if (s.game === "archery-duel" && now >= s.until) {
    finalizeArcheryRound(s, now);
    return true;
  }

  if (s.game === "pool-battle" && now >= s.until) {
    const idx = s.players.indexOf(s.poolTurn ?? s.players[0]);
    s.poolTurn = s.players[(idx + 1) % s.players.length];
    s.until = now + 30_000;
    s.notice = `Shot clock expired! Seat #${s.poolTurn}'s turn.`;
    return true;
  }

  if (s.game === "territory-wars" && now >= s.until) {
    advanceTerritoryTurn(s, now);
    return true;
  }

  if (s.game === "last-one-standing" && now >= s.until) {
    s.phase = "done";
    s.winners = computeTopWinners(s);
    return true;
  }

  // Continuous real-time ticks (~125ms minimum cadence unless deadline reached)
  const dt = Math.min(0.25, (now - s.lastStepAt) / 1000);
  if (dt < 0.08 && now < s.until) return false;
  s.lastStepAt = now;

  if (now >= s.until && s.game !== "archery-duel" && s.game !== "pool-battle" && s.game !== "territory-wars") {
    s.phase = "done";
    s.winners = computeTopWinners(s);
    s.notice = "Time up!";
    return true;
  }

  if (s.game === "snake-battle" && s.snakes && s.foods && meta) {
    const nextHeads = new Map<number, { x: number; y: number }>();
    const occupied = new Set<string>();
    for (const sn of Object.values(s.snakes)) {
      if (!sn.alive) continue;
      for (const cell of sn.cells) occupied.add(`${cell.x},${cell.y}`);
    }

    for (const sn of Object.values(s.snakes)) {
      if (!sn.alive) continue;
      sn.dir = sn.pendingDir;
      const head = sn.cells[0];
      const nx = head.x + (sn.dir === "R" ? 1 : sn.dir === "L" ? -1 : 0);
      const ny = head.y + (sn.dir === "D" ? 1 : sn.dir === "U" ? -1 : 0);
      if (nx < 0 || nx >= 40 || ny < 0 || ny >= 30 || occupied.has(`${nx},${ny}`)) {
        sn.alive = false;
        s.alive = s.alive.filter((p) => p !== sn.seat);
      } else {
        nextHeads.set(sn.seat, { x: nx, y: ny });
      }
    }

    for (const [seatNum, nh] of nextHeads) {
      const sn = s.snakes[seatNum];
      if (!sn.alive) continue;
      const foodIdx = s.foods.findIndex((f) => f.x === nh.x && f.y === nh.y);
      sn.cells.unshift(nh);
      if (foodIdx !== -1) {
        s.scores[seatNum] = (s.scores[seatNum] ?? 0) + 10;
        s.foods[foodIdx] = {
          x: 2 + Math.floor(meta.rng() * 36),
          y: 2 + Math.floor(meta.rng() * 26),
        };
      } else {
        sn.cells.pop();
      }
    }

    if (s.alive.length <= 1) {
      s.phase = "done";
      s.winners = computeTopWinners(s);
      s.notice = "Last snake standing!";
    }
    return true;
  }

  if (s.game === "balloon-battle" && s.balloons && meta) {
    for (const b of s.balloons) {
      b.y += b.vy * dt;
    }
    s.balloons = s.balloons.filter((b) => b.y > -40);
    while (s.balloons.length < 7) {
      s.balloons.push({
        id: meta.nextEntityId++,
        x: 50 + meta.rng() * 500,
        y: 380,
        r: 22,
        vy: -(55 + meta.rng() * 55),
        kind: meta.rng() < 0.22 ? "decoy" : meta.rng() < 0.35 ? "gold" : meta.rng() < 0.65 ? "sky" : "lime",
      });
    }
    return true;
  }

  if (s.game === "air-hockey" && s.puck && s.paddles) {
    const pk = s.puck;
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    if (pk.y < 14 || pk.y > 346) {
      pk.vy = -pk.vy;
      pk.y = clamp(pk.y, 14, 346);
    }

    for (const pad of Object.values(s.paddles)) {
      const dx = pk.x - pad.x;
      const dy = pk.y - pad.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 34 && dist > 0.01) {
        const nx = dx / dist;
        const ny = dy / dist;
        pk.x = pad.x + nx * 35;
        pk.y = pad.y + ny * 35;
        const speed = Math.min(460, Math.max(220, Math.hypot(pk.vx, pk.vy) * 1.07));
        pk.vx = nx * speed;
        pk.vy = ny * speed;
      }
    }

    // Left / Right Goal checks (goal mouth y in 115..245)
    if (pk.x < 10) {
      if (pk.y > 115 && pk.y < 245) {
        const p2 = s.players[1] ?? 2;
        s.scores[p2] = (s.scores[p2] ?? 0) + 1;
        pk.x = 300;
        pk.y = 180;
        pk.vx = 180;
        pk.vy = (pk.vy >= 0 ? 1 : -1) * 70;
        if (s.scores[p2] >= 7) {
          s.phase = "done";
          s.winners = [p2];
          s.notice = `Seat #${p2} wins 7 goals!`;
        }
      } else {
        pk.vx = Math.abs(pk.vx);
        pk.x = 12;
      }
    } else if (pk.x > 590) {
      if (pk.y > 115 && pk.y < 245) {
        const p1 = s.players[0];
        s.scores[p1] = (s.scores[p1] ?? 0) + 1;
        pk.x = 300;
        pk.y = 180;
        pk.vx = -180;
        pk.vy = (pk.vy >= 0 ? 1 : -1) * 70;
        if (s.scores[p1] >= 7) {
          s.phase = "done";
          s.winners = [p1];
          s.notice = `Seat #${p1} wins 7 goals!`;
        }
      } else {
        pk.vx = -Math.abs(pk.vx);
        pk.x = 588;
      }
    }
    return true;
  }

  if (s.game === "king-of-the-platform" && s.fighters) {
    s.platformRadius = Math.max(58, (s.platformRadius ?? 175) - dt * 2.2);
    const list = Object.values(s.fighters).filter((f) => f.alive);
    for (const f of list) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= Math.pow(0.15, dt);
      f.vy *= Math.pow(0.15, dt);
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < 32 && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          a.vx -= nx * 165;
          a.vy -= ny * 165;
          b.vx += nx * 165;
          b.vy += ny * 165;
        }
      }
    }
    for (const f of list) {
      if (Math.hypot(f.x - 300, f.y - 200) > (s.platformRadius ?? 175)) {
        f.alive = false;
        s.alive = s.alive.filter((p) => p !== f.seat);
        s.notice = `Seat #${f.seat} was knocked off the platform!`;
      }
    }
    if (s.alive.length <= 1) {
      s.phase = "done";
      s.winners = computeTopWinners(s);
    }
    return true;
  }

  if (s.game === "alien-arena" && s.fighters && s.bolts) {
    for (const f of Object.values(s.fighters)) {
      f.x = clamp(f.x + f.vx * dt, 24, 576);
      f.y = clamp(f.y + f.vy * dt, 24, 356);
      f.vx *= Math.pow(0.12, dt);
      f.vy *= Math.pow(0.12, dt);
    }
    const nextBolts: ArenaBolt[] = [];
    for (const bolt of s.bolts) {
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      if (bolt.x < 0 || bolt.x > 600 || bolt.y < 0 || bolt.y > 380) continue;
      let hit = false;
      for (const f of Object.values(s.fighters)) {
        if (f.seat === bolt.owner || now < f.respawnAt) continue;
        if (Math.hypot(bolt.x - f.x, bolt.y - f.y) < 20) {
          s.scores[bolt.owner] = (s.scores[bolt.owner] ?? 0) + 1;
          f.respawnAt = now + 1200;
          hit = true;
          if (s.scores[bolt.owner] >= 10) {
            s.phase = "done";
            s.winners = [bolt.owner];
            s.notice = `Seat #${bolt.owner} reached 10 tags!`;
          }
          break;
        }
      }
      if (!hit) nextBolts.push(bolt);
    }
    s.bolts = nextBolts.slice(-30);
    return true;
  }

  if (s.game === "alien-racing" && s.karts) {
    for (const kart of Object.values(s.karts)) {
      if (kart.finishedAt !== null) continue;
      kart.boost = Math.min(100, kart.boost + dt * 10);
      kart.progress += kart.speed * dt;
      for (const pad of s.boostPads ?? []) {
        if (Math.abs(kart.lane - pad.lane) < 0.6 && Math.abs((kart.progress % 1000) - pad.pos) < 30) {
          kart.speed = Math.min(310, kart.speed + 45);
        }
      }
      kart.speed = Math.max(150, kart.speed - dt * 16);
      if (kart.progress >= 1000) {
        kart.progress -= 1000;
        if (kart.lap >= 3) {
          kart.finishedAt = now;
          s.scores[kart.seat] = (s.scores[kart.seat] ?? 0) + (4 - Object.values(s.karts).filter((k) => k.finishedAt !== null).length) * 100;
        } else {
          kart.lap += 1;
        }
      } else {
        s.scores[kart.seat] = Math.round((kart.lap - 1) * 1000 + kart.progress);
      }
    }
    const allFinished = Object.values(s.karts).every((k) => k.finishedAt !== null);
    if (allFinished) {
      s.phase = "done";
      s.winners = computeTopWinners(s);
      s.notice = "Checkered flag!";
    }
    return true;
  }

  return false;
}

function advanceTerritoryTurn(s: ArenaState, now: number) {
  const idx = s.players.indexOf(s.territoryTurn ?? s.players[0]);
  const nextIdx = (idx + 1) % s.players.length;
  if (nextIdx === 0) s.round += 1;

  if (s.round > s.maxRounds) {
    s.phase = "done";
    s.winners = computeTopWinners(s);
    s.notice = "Round 15 complete!";
    return;
  }
  s.territoryTurn = s.players[nextIdx];
  s.until = now + 22_000;
  s.notice = `Round ${s.round}/15 · Seat #${s.territoryTurn}'s command.`;
}

export function handleArenaAction(
  s: ArenaState,
  seat: number,
  action: string,
  payload: Record<string, unknown> | undefined,
  now: number
): { ok: boolean; error?: string } {
  if (s.phase === "done") return { ok: false, error: "Match already ended." };
  const meta = arenaSecrets.get(s);

  // 1. SNAKE BATTLE
  if (s.game === "snake-battle" && action === "steer" && s.snakes) {
    const sn = s.snakes[seat];
    if (!sn || !sn.alive) return { ok: false, error: "Eliminated." };
    const dir = String(payload?.dir ?? "") as SnakeDir;
    const opp: Record<SnakeDir, SnakeDir> = { U: "D", D: "U", L: "R", R: "L" };
    if (!opp[dir] || opp[sn.dir] === dir) return { ok: false, error: "Invalid direction." };
    sn.pendingDir = dir;
    return { ok: true };
  }

  // 2. BALLOON BATTLE
  if (s.game === "balloon-battle" && action === "pop_balloon" && s.balloons) {
    const bx = Number(payload?.x);
    const by = Number(payload?.y);
    if (Number.isNaN(bx) || Number.isNaN(by)) return { ok: false, error: "Invalid coordinates." };
    const idx = s.balloons.findIndex((b) => Math.hypot(b.x - bx, b.y - by) <= b.r + 12);
    if (idx === -1) return { ok: false, error: "Missed!" };
    const popped = s.balloons[idx];
    s.balloons.splice(idx, 1);
    const delta = popped.kind === "decoy" ? -15 : popped.kind === "gold" ? 40 : popped.kind === "sky" ? 25 : 15;
    s.scores[seat] = Math.max(0, (s.scores[seat] ?? 0) + delta);
    return { ok: true };
  }

  // 3. ARCHERY DUEL
  if (s.game === "archery-duel" && action === "shoot_arrow" && s.phase === "active" && meta) {
    if (s.archeryPendingSeats?.includes(seat)) return { ok: false, error: "Already loosed this round." };
    const aimX = clamp(Number(payload?.aimX ?? 0), -90, 90);
    const aimY = clamp(Number(payload?.aimY ?? 0), -90, 90);
    const impactX = aimX + (s.windX ?? 0);
    const impactY = aimY + (s.windY ?? 0);
    const dist = Math.hypot(impactX, impactY);
    const pts = Math.max(0, Math.min(10, 10 - Math.floor(dist / 10)));
    meta.secretArchery = meta.secretArchery ?? {};
    meta.secretArchery[seat] = { aimX, aimY, impactX, impactY, pts };
    s.archeryPendingSeats = [...(s.archeryPendingSeats ?? []), seat];
    if (s.players.every((p) => s.archeryPendingSeats!.includes(p))) {
      finalizeArcheryRound(s, now);
    }
    return { ok: true };
  }

  // 4. AIR HOCKEY
  if (s.game === "air-hockey" && action === "paddle_move" && s.paddles) {
    const isP1 = seat === s.players[0];
    const x = clamp(Number(payload?.x ?? 300), isP1 ? 24 : 322, isP1 ? 278 : 576);
    const y = clamp(Number(payload?.y ?? 180), 26, 334);
    s.paddles[seat] = { x, y };
    return { ok: true };
  }

  // 5. POOL BATTLE (Deterministic multi-step shot resolution)
  if (s.game === "pool-battle" && action === "cue_shot" && s.poolBalls) {
    if (seat !== s.poolTurn) return { ok: false, error: "Wait for your shot." };
    const cue = s.poolBalls.find((b) => b.id === 0);
    if (!cue) return { ok: false, error: "Cue missing." };
    const angle = (Number(payload?.angleDeg ?? 0) * Math.PI) / 180;
    const pwr = clamp(Number(payload?.power ?? 65), 15, 100);

    const vel = s.poolBalls.map((b) =>
      b.id === 0
        ? { vx: Math.cos(angle) * pwr * 5.2, vy: Math.sin(angle) * pwr * 5.2 }
        : { vx: 0, vy: 0 }
    );
    let pocketedCount = 0;
    let scratched = false;

    for (let step = 0; step < 180; step++) {
      let moving = false;
      for (let i = 0; i < s.poolBalls.length; i++) {
        const b = s.poolBalls[i];
        if (b.sunk) continue;
        b.x += vel[i].vx * 0.016;
        b.y += vel[i].vy * 0.016;
        vel[i].vx *= 0.965;
        vel[i].vy *= 0.965;
        if (Math.hypot(vel[i].vx, vel[i].vy) > 4) moving = true;

        if (b.x < 22 || b.x > 578) {
          vel[i].vx = -vel[i].vx * 0.85;
          b.x = clamp(b.x, 22, 578);
        }
        if (b.y < 22 || b.y > 298) {
          vel[i].vy = -vel[i].vy * 0.85;
          b.y = clamp(b.y, 22, 298);
        }
        for (const pkt of POOL_POCKETS) {
          if (Math.hypot(b.x - pkt.x, b.y - pkt.y) < 18) {
            if (b.id === 0) {
              scratched = true;
              b.x = 165;
              b.y = 160;
              vel[i] = { vx: 0, vy: 0 };
            } else {
              b.sunk = true;
              pocketedCount += 1;
            }
            break;
          }
        }
      }
      // Ball-to-ball collisions
      for (let i = 0; i < s.poolBalls.length; i++) {
        if (s.poolBalls[i].sunk) continue;
        for (let j = i + 1; j < s.poolBalls.length; j++) {
          if (s.poolBalls[j].sunk) continue;
          const bi = s.poolBalls[i];
          const bj = s.poolBalls[j];
          const dx = bj.x - bi.x;
          const dy = bj.y - bi.y;
          const d = Math.hypot(dx, dy);
          if (d < 20 && d > 0.01) {
            const nx = dx / d;
            const ny = dy / d;
            const dvx = vel[i].vx - vel[j].vx;
            const dvy = vel[i].vy - vel[j].vy;
            const rel = dvx * nx + dvy * ny;
            if (rel > 0) {
              vel[i].vx -= rel * nx;
              vel[i].vy -= rel * ny;
              vel[j].vx += rel * nx;
              vel[j].vy += rel * ny;
            }
          }
        }
      }
      if (!moving) break;
    }

    if (pocketedCount > 0 && !scratched) {
      s.scores[seat] = (s.scores[seat] ?? 0) + pocketedCount;
      s.notice = `Seat #${seat} sunk ${pocketedCount} ball${pocketedCount > 1 ? "s" : ""}! Shoot again.`;
    } else {
      const idx = s.players.indexOf(seat);
      s.poolTurn = s.players[(idx + 1) % s.players.length];
      s.notice = scratched
        ? `Scratch! Cue re-spotted. Seat #${s.poolTurn}'s turn.`
        : `Seat #${s.poolTurn}'s turn.`;
    }

    const remainingObjects = s.poolBalls.filter((b) => b.id !== 0 && !b.sunk).length;
    if (remainingObjects === 0) {
      s.phase = "done";
      s.winners = computeTopWinners(s);
      s.notice = "Rack cleared!";
    } else {
      s.until = now + 30_000;
    }
    return { ok: true };
  }

  // 6. TERRITORY WARS
  if (s.game === "territory-wars" && action === "capture_hex" && s.territoryHexes) {
    if (seat !== s.territoryTurn) return { ok: false, error: "Not your turn." };
    const hexId = Number(payload?.hexId);
    const target = s.territoryHexes.find((h) => h.id === hexId);
    if (!target) return { ok: false, error: "Invalid territory." };

    const owned = s.territoryHexes.filter((h) => h.owner === seat);
    const adjacentToOwned = owned.some((h) => hexNeighbors(h, target));
    if (target.owner !== seat && !adjacentToOwned) {
      return { ok: false, error: "Must select an adjacent hex!" };
    }

    if (target.owner === seat) {
      target.troops = Math.min(9, target.troops + 2);
    } else {
      const power = Math.max(2, Math.floor(owned.length / 2) + 2);
      if (power >= target.troops) {
        target.owner = seat;
        target.troops = Math.max(1, power - target.troops + 1);
      } else {
        target.troops -= 1;
      }
    }

    for (const p of s.players) {
      s.scores[p] = s.territoryHexes.filter((h) => h.owner === p).length;
    }
    if ((s.scores[seat] ?? 0) >= 10) {
      s.phase = "done";
      s.winners = [seat];
      s.notice = `Seat #${seat} captured majority control (${s.scores[seat]}/19 hexes)!`;
    } else {
      advanceTerritoryTurn(s, now);
    }
    return { ok: true };
  }

  // 7. KING OF THE PLATFORM
  if (s.game === "king-of-the-platform" && s.fighters) {
    const f = s.fighters[seat];
    if (!f || !f.alive) return { ok: false, error: "Eliminated." };
    const dx = clamp(Number(payload?.dx ?? 0), -1, 1);
    const dy = clamp(Number(payload?.dy ?? 0), -1, 1);
    if (action === "dash") {
      if (now < f.dashReadyAt) return { ok: false, error: "Dash recharging." };
      f.vx += dx * 260;
      f.vy += dy * 260;
      f.dashReadyAt = now + 1100;
      return { ok: true };
    }
    if (action === "move_vec") {
      f.vx = clamp(f.vx + dx * 110, -180, 180);
      f.vy = clamp(f.vy + dy * 110, -180, 180);
      return { ok: true };
    }
  }

  // 8. LAST ONE STANDING (8x6 grid)
  if (s.game === "last-one-standing" && action === "step_tile" && s.losTiles && s.losPlayers) {
    const p = s.losPlayers[seat];
    if (!p || !p.alive) return { ok: false, error: "Eliminated." };
    const dx = clamp(Math.round(Number(payload?.dx ?? 0)), -1, 1);
    const dy = clamp(Math.round(Number(payload?.dy ?? 0)), -1, 1);
    if (dx === 0 && dy === 0) return { ok: false, error: "Pick direction." };

    const oldTile = s.losTiles.find((t) => t.gx === p.gx && t.gy === p.gy);
    if (oldTile && oldTile.hp > 0) oldTile.hp = (oldTile.hp - 1) as 2 | 1 | 0;

    const nx = p.gx + dx;
    const ny = p.gy + dy;
    const destTile = s.losTiles.find((t) => t.gx === nx && t.gy === ny);
    if (!destTile || destTile.hp === 0) {
      p.alive = false;
      s.alive = s.alive.filter((id) => id !== seat);
      s.notice = `Seat #${seat} fell into the void!`;
    } else {
      p.gx = nx;
      p.gy = ny;
      s.scores[seat] = (s.scores[seat] ?? 0) + 5;
      // Bump any occupant one step further
      for (const [oSeatStr, op] of Object.entries(s.losPlayers)) {
        const oSeat = Number(oSeatStr);
        if (oSeat !== seat && op.alive && op.gx === nx && op.gy === ny) {
          const bx = op.gx + dx;
          const by = op.gy + dy;
          const bTile = s.losTiles.find((t) => t.gx === bx && t.gy === by);
          if (!bTile || bTile.hp === 0) {
            op.alive = false;
            s.alive = s.alive.filter((id) => id !== oSeat);
            s.notice = `Seat #${seat} bumped Seat #${oSeat} off the grid!`;
          } else {
            op.gx = bx;
            op.gy = by;
          }
        }
      }
    }

    if (s.alive.length <= 1) {
      s.phase = "done";
      s.winners = computeTopWinners(s);
    }
    return { ok: true };
  }

  // 9. ALIEN ARENA
  if (s.game === "alien-arena" && s.fighters && s.bolts) {
    const f = s.fighters[seat];
    if (!f) return { ok: false, error: "Invalid seat." };
    if (action === "arena_move") {
      const dx = clamp(Number(payload?.dx ?? 0), -1, 1);
      const dy = clamp(Number(payload?.dy ?? 0), -1, 1);
      f.vx = clamp(f.vx + dx * 120, -210, 210);
      f.vy = clamp(f.vy + dy * 120, -210, 210);
      return { ok: true };
    }
    if (action === "fire_pulse") {
      if (now < f.dashReadyAt) return { ok: false, error: "Blaster cooling down." };
      const rad = Number(payload?.angle ?? 0);
      s.bolts.push({
        owner: seat,
        x: f.x,
        y: f.y,
        vx: Math.cos(rad) * 340,
        vy: Math.sin(rad) * 340,
      });
      f.dashReadyAt = now + 260;
      return { ok: true };
    }
  }

  // 10. ALIEN RACING
  if (s.game === "alien-racing" && action === "race_steer" && s.karts) {
    const kart = s.karts[seat];
    if (!kart || kart.finishedAt !== null) return { ok: false, error: "Race finished." };
    const laneDelta = clamp(Math.round(Number(payload?.laneDelta ?? 0)), -1, 1);
    kart.lane = clamp(kart.lane + laneDelta, 0, 3);
    if (payload?.boost && kart.boost >= 25) {
      kart.boost -= 25;
      kart.speed = Math.min(340, kart.speed + 85);
    }
    return { ok: true };
  }

  return { ok: false, error: "Action rejected." };
}
