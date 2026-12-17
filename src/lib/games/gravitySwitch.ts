export type GravitySurface = "floor" | "ceiling";
export type GravityPhase = "ready" | "active" | "paused" | "finished";

export const TUNNEL_WIDTH = 800;
export const TUNNEL_HEIGHT = 300;
export const CEILING_Y = 38;
export const FLOOR_Y = 262;
export const RUNNER_X = 150;
export const RUNNER_RADIUS = 15;
export const GRAVITY_BASE_SPEED = 240;
export const GRAVITY_MAX_SPEED = 470;
export const GRAVITY_SPEED_RAMP = 4.5; // px/sec per second
export const GRAVITY_FLIP_SPEED = 860; // vertical px/sec
export const GRAVITY_SHARD_POINTS = 10;
export const GRAVITY_SAFE_OPENING_PX = 520;

export interface GravityHazard {
  id: number;
  x: number;
  width: number;
  height: number;
  surface: GravitySurface;
}

export interface GravityShard {
  id: number;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
}

export interface GravitySwitchState {
  phase: GravityPhase;
  surface: GravitySurface;
  runnerY: number;
  attached: boolean;
  speed: number;
  distancePx: number;
  shardsCollected: number;
  score: number;
  hazards: GravityHazard[];
  shards: GravityShard[];
  nextHazardId: number;
  nextShardId: number;
  generatedUntilX: number;
  lastHazardSurface: GravitySurface;
  rngState: number;
  elapsedSec: number;
  endReason: "collision" | null;
}

function nextRand(state: { rngState: number }): number {
  const s = (state.rngState + 0x6d2b79f5) >>> 0;
  state.rngState = s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function getSurfaceY(surface: GravitySurface): number {
  return surface === "floor" ? FLOOR_Y - RUNNER_RADIUS : CEILING_Y + RUNNER_RADIUS;
}

export function getFlipDurationSec(): number {
  const travel = getSurfaceY("floor") - getSurfaceY("ceiling");
  return travel / GRAVITY_FLIP_SPEED;
}

export function computeMinSafeGapPx(speed: number, hazardWidth: number): number {
  // Actual flip time + 1.45 safety margin + runner diameter + hazard footprint
  return Math.ceil(speed * getFlipDurationSec() * 1.45 + RUNNER_RADIUS * 2 + hazardWidth);
}

function generateChunkIntoState(state: GravitySwitchState, targetUntilX: number): void {
  const flipTime = getFlipDurationSec();
  while (state.generatedUntilX < targetUntilX) {
    const r1 = nextRand(state);
    const r2 = nextRand(state);
    const r3 = nextRand(state);

    const width = 34 + Math.round(r1 * 22);
    const height = 42 + Math.round(r2 * 24);
    const nextSurface: GravitySurface =
      r3 < 0.72
        ? state.lastHazardSurface === "floor"
          ? "ceiling"
          : "floor"
        : state.lastHazardSurface;

    const minGap =
      nextSurface !== state.lastHazardSurface
        ? computeMinSafeGapPx(state.speed, width)
        : Math.ceil(state.speed * flipTime * 1.05 + width + 40);

    const extra = Math.round(nextRand(state) * 110);
    const hx = state.generatedUntilX + minGap + extra;

    state.hazards.push({
      id: state.nextHazardId++,
      x: hx,
      width,
      height,
      surface: nextSurface,
    });

    // Place a collectible shard on the safe opposite lane
    if (nextRand(state) < 0.65) {
      const safeSurface: GravitySurface = nextSurface === "floor" ? "ceiling" : "floor";
      const sy =
        safeSurface === "floor"
          ? FLOOR_Y - RUNNER_RADIUS - 14
          : CEILING_Y + RUNNER_RADIUS + 14;
      state.shards.push({
        id: state.nextShardId++,
        x: hx + width / 2,
        y: sy,
        radius: 11,
        collected: false,
      });
    }

    state.lastHazardSurface = nextSurface;
    state.generatedUntilX = hx + width;
  }
}

export function createGravitySwitchState(seed = 2026): GravitySwitchState {
  const state: GravitySwitchState = {
    phase: "ready",
    surface: "floor",
    runnerY: getSurfaceY("floor"),
    attached: true,
    speed: GRAVITY_BASE_SPEED,
    distancePx: 0,
    shardsCollected: 0,
    score: 0,
    hazards: [],
    shards: [],
    nextHazardId: 1,
    nextShardId: 1,
    generatedUntilX: RUNNER_X + GRAVITY_SAFE_OPENING_PX,
    lastHazardSurface: "ceiling",
    rngState: (seed >>> 0) || 2026,
    elapsedSec: 0,
    endReason: null,
  };
  generateChunkIntoState(state, RUNNER_X + 1800);
  return state;
}

export function startGravitySwitch(seed = 2026): GravitySwitchState {
  const st = createGravitySwitchState(seed);
  return { ...st, phase: "active" };
}

export function pauseGravitySwitch(state: GravitySwitchState): GravitySwitchState {
  return state.phase === "active" ? { ...state, phase: "paused" } : state;
}

export function resumeGravitySwitch(state: GravitySwitchState): GravitySwitchState {
  return state.phase === "paused" ? { ...state, phase: "active" } : state;
}

export function triggerGravityFlip(state: GravitySwitchState): {
  state: GravitySwitchState;
  flipped: boolean;
} {
  if (state.phase !== "active" || !state.attached) {
    return { state, flipped: false };
  }
  return {
    state: {
      ...state,
      surface: state.surface === "floor" ? "ceiling" : "floor",
      attached: false,
    },
    flipped: true,
  };
}

function circleIntersectsRect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function getHazardRect(h: GravityHazard): { rx: number; ry: number; rw: number; rh: number } {
  // Slightly forgiving inner hitbox inside spike triangle
  const insetX = h.width * 0.16;
  const rw = Math.max(8, h.width - insetX * 2);
  const rx = h.x + insetX;
  const rh = h.height * 0.86;
  const ry = h.surface === "floor" ? FLOOR_Y - rh : CEILING_Y;
  return { rx, ry, rw, rh };
}

export function stepGravitySwitch(
  state: GravitySwitchState,
  deltaMs: number
): GravitySwitchState {
  if (state.phase !== "active") return state;
  const clampedMs = Math.min(100, Math.max(0, deltaMs));
  if (clampedMs <= 0) return state;

  // Substep at <= 10ms increments to prevent high-speed tunneling on frame drops
  const substeps = Math.max(1, Math.ceil(clampedMs / 10));
  const subDt = clampedMs / 1000 / substeps;

  const next: GravitySwitchState = {
    ...state,
    hazards: state.hazards.map((h) => ({ ...h })),
    shards: state.shards.map((s) => ({ ...s })),
  };

  for (let i = 0; i < substeps; i++) {
    next.elapsedSec += subDt;
    next.speed = Math.min(
      GRAVITY_MAX_SPEED,
      GRAVITY_BASE_SPEED + next.elapsedSec * GRAVITY_SPEED_RAMP
    );

    const dx = next.speed * subDt;
    next.distancePx += dx;

    // Advance hazards & shards toward runner
    for (const h of next.hazards) h.x -= dx;
    for (const s of next.shards) s.x -= dx;

    // Move runner toward target surface
    const targetY = getSurfaceY(next.surface);
    if (!next.attached) {
      const diff = targetY - next.runnerY;
      const stepY = GRAVITY_FLIP_SPEED * subDt;
      if (Math.abs(diff) <= stepY) {
        next.runnerY = targetY;
        next.attached = true;
      } else {
        next.runnerY += Math.sign(diff) * stepY;
      }
    }

    // Check shard pickups
    for (const s of next.shards) {
      if (s.collected) continue;
      const dist = Math.hypot(RUNNER_X - s.x, next.runnerY - s.y);
      if (dist <= RUNNER_RADIUS + s.radius) {
        s.collected = true;
        next.shardsCollected += 1;
      }
    }

    // Check hazard collisions
    for (const h of next.hazards) {
      const { rx, ry, rw, rh } = getHazardRect(h);
      if (circleIntersectsRect(RUNNER_X, next.runnerY, RUNNER_RADIUS - 2, rx, ry, rw, rh)) {
        next.phase = "finished";
        next.endReason = "collision";
        next.score =
          Math.floor(next.distancePx / 25) +
          next.shardsCollected * GRAVITY_SHARD_POINTS;
        return next;
      }
    }
  }

  next.hazards = next.hazards.filter((h) => h.x + h.width > -80);
  next.shards = next.shards.filter((s) => !s.collected && s.x + s.radius > -80);

  const furthestX = Math.max(
    RUNNER_X + 600,
    ...next.hazards.map((h) => h.x + h.width)
  );
  next.generatedUntilX = furthestX;
  generateChunkIntoState(next, RUNNER_X + 1600);

  next.score =
    Math.floor(next.distancePx / 25) + next.shardsCollected * GRAVITY_SHARD_POINTS;

  return next;
}

export function validateGeneratedSeedPath(seed: number, stepCount = 360): boolean {
  let st = startGravitySwitch(seed);
  // Look-ahead autopilot proving a valid collision-free path exists
  for (let i = 0; i < stepCount; i++) {
    if (st.phase !== "active") return false;
    const lookAhead = st.speed * getFlipDurationSec() * 1.25 + 48;
    const threatOnMyLane = st.hazards.find(
      (h) =>
        h.surface === st.surface &&
        h.x + h.width >= RUNNER_X - RUNNER_RADIUS &&
        h.x <= RUNNER_X + lookAhead
    );
    if (threatOnMyLane && st.attached) {
      const threatOnOther = st.hazards.find(
        (h) =>
          h.surface !== st.surface &&
          h.x <= RUNNER_X + st.speed * getFlipDurationSec() + RUNNER_RADIUS &&
          h.x + h.width >= RUNNER_X - RUNNER_RADIUS
      );
      if (!threatOnOther) {
        st = triggerGravityFlip(st).state;
      }
    }
    st = stepGravitySwitch(st, 16);
  }
  return st.phase === "active";
}
