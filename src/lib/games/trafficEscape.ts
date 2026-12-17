export type TrafficPhase = "ready" | "countdown" | "active" | "paused" | "finished";

export const TRAFFIC_ROAD_W = 400;
export const TRAFFIC_ROAD_H = 520;
export const TRAFFIC_LANE_COUNT = 4;
export const TRAFFIC_LANE_W = 80;
export const TRAFFIC_SHOULDER_W = 40;
export const TRAFFIC_PLAYER_Y = 420;
export const TRAFFIC_PLAYER_W = 42;
export const TRAFFIC_PLAYER_H = 68;
export const TRAFFIC_LANE_CHANGE_SEC = 0.14;
export const TRAFFIC_COUNTDOWN_MS = 1200;
export const TRAFFIC_BASE_SPEED = 240; // px/sec (24 m/s)
export const TRAFFIC_MAX_SPEED = 520;
export const TRAFFIC_PX_PER_METER = 10;

export interface TrafficVehicle {
  id: number;
  lane: number;
  y: number;
  width: number;
  height: number;
  speed: number; // downward speed relative to road (slower than player -> approaches)
  color: string;
}

export interface FuelToken {
  id: number;
  lane: number;
  y: number;
  radius: number;
  collected: boolean;
}

export interface TrafficEscapeState {
  phase: TrafficPhase;
  phaseBeforePause: "countdown" | "active" | null;
  countdownRemainingMs: number;
  currentLane: number;
  targetLane: number;
  playerX: number;
  queuedDelta: -1 | 0 | 1;
  playerSpeed: number;
  distancePx: number;
  tokensCollected: number;
  score: number;
  vehicles: TrafficVehicle[];
  tokens: FuelToken[];
  nextId: number;
  spawnCooldownPx: number;
  lastSafeLane: number;
  rngState: number;
  elapsedSec: number;
  endReason: "crash" | null;
}

const VEHICLE_COLORS = ["#818CF8", "#38BDF8", "#FB7185", "#A78BFA"];

export function getLaneCenterX(lane: number): number {
  const clamped = Math.max(0, Math.min(TRAFFIC_LANE_COUNT - 1, lane));
  return TRAFFIC_SHOULDER_W + TRAFFIC_LANE_W * clamped + TRAFFIC_LANE_W / 2;
}

function nextRand(state: { rngState: number }): number {
  const s = (state.rngState + 0x6d2b79f5) >>> 0;
  state.rngState = s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createTrafficEscapeState(seed = 808): TrafficEscapeState {
  return {
    phase: "ready",
    phaseBeforePause: null,
    countdownRemainingMs: TRAFFIC_COUNTDOWN_MS,
    currentLane: 1,
    targetLane: 1,
    playerX: getLaneCenterX(1),
    queuedDelta: 0,
    playerSpeed: TRAFFIC_BASE_SPEED,
    distancePx: 0,
    tokensCollected: 0,
    score: 0,
    vehicles: [],
    tokens: [],
    nextId: 1,
    spawnCooldownPx: 140,
    lastSafeLane: 1,
    rngState: (seed >>> 0) || 808,
    elapsedSec: 0,
    endReason: null,
  };
}

export function startTrafficEscape(seed = 808): TrafficEscapeState {
  const st = createTrafficEscapeState(seed);
  return { ...st, phase: "countdown", countdownRemainingMs: TRAFFIC_COUNTDOWN_MS };
}

export function pauseTrafficEscape(state: TrafficEscapeState): TrafficEscapeState {
  if (state.phase === "active" || state.phase === "countdown") {
    return { ...state, phase: "paused", phaseBeforePause: state.phase };
  }
  return state;
}

export function resumeTrafficEscape(state: TrafficEscapeState): TrafficEscapeState {
  if (state.phase === "paused" && state.phaseBeforePause) {
    return { ...state, phase: state.phaseBeforePause, phaseBeforePause: null };
  }
  return state;
}

export function requestLaneChange(
  state: TrafficEscapeState,
  delta: -1 | 1
): { state: TrafficEscapeState; accepted: boolean } {
  if (state.phase !== "active" && state.phase !== "countdown") {
    return { state, accepted: false };
  }

  // If currently centered in targetLane, initiate immediate lane move if inside [0, 3]
  const centerX = getLaneCenterX(state.targetLane);
  if (Math.abs(state.playerX - centerX) < 1) {
    const nextLane = Math.max(0, Math.min(TRAFFIC_LANE_COUNT - 1, state.targetLane + delta));
    if (nextLane === state.targetLane) {
      return { state, accepted: false };
    }
    return {
      state: {
        ...state,
        currentLane: state.targetLane,
        targetLane: nextLane,
        queuedDelta: 0,
      },
      accepted: true,
    };
  }

  // Otherwise queue at most ONE lane change
  if (state.queuedDelta !== 0) {
    return { state, accepted: false };
  }

  const predictedNext = state.targetLane + delta;
  if (predictedNext < 0 || predictedNext >= TRAFFIC_LANE_COUNT) {
    return { state, accepted: false };
  }

  return {
    state: {
      ...state,
      queuedDelta: delta,
    },
    accepted: true,
  };
}

/**
 * Validates that a candidate set of spawned lanes leaves at least one reachable open lane
 * considering lane-change time, closing speed, and vehicle footprint.
 */
export function isTrafficSpawnSafe(
  candidateLanes: number[],
  existingVehicles: TrafficVehicle[],
  prevSafeLane: number,
  playerSpeed: number,
  vehicleLength: number
): boolean {
  const uniqueBlocked = new Set(candidateLanes);
  if (uniqueBlocked.size >= TRAFFIC_LANE_COUNT) return false;

  const closingSpeed = Math.max(120, playerSpeed - 70);
  const minClearWindow = closingSpeed * (TRAFFIC_LANE_CHANGE_SEC * 1.6) + vehicleLength + 30;

  // Find at least one lane not in candidateLanes that is reachable from prevSafeLane
  for (let lane = 0; lane < TRAFFIC_LANE_COUNT; lane++) {
    if (uniqueBlocked.has(lane)) continue;
    if (Math.abs(lane - prevSafeLane) > 2) continue;

    // Ensure no overlapping existing vehicle occupies this lane near spawn
    const laneConflict = existingVehicles.some(
      (v) => v.lane === lane && v.y < minClearWindow
    );
    if (!laneConflict) return true;
  }
  return false;
}

function spawnTrafficWave(state: TrafficEscapeState): void {
  const vehicleLen = 74 + Math.round(nextRand(state) * 24);
  const maxBlocked = state.elapsedSec > 18 ? 3 : 2;
  const wantCount = 1 + Math.floor(nextRand(state) * maxBlocked);

  // Pick a safe lane adjacent or equal to lastSafeLane so player always has time to steer
  const reachable = [state.lastSafeLane];
  if (state.lastSafeLane > 0) reachable.push(state.lastSafeLane - 1);
  if (state.lastSafeLane < TRAFFIC_LANE_COUNT - 1) reachable.push(state.lastSafeLane + 1);
  const chosenSafeLane = reachable[Math.floor(nextRand(state) * reachable.length)];

  const candidates = [0, 1, 2, 3].filter((l) => l !== chosenSafeLane);
  const chosenBlocked: number[] = [];
  while (chosenBlocked.length < wantCount && candidates.length > 0) {
    const idx = Math.floor(nextRand(state) * candidates.length);
    chosenBlocked.push(candidates.splice(idx, 1)[0]);
  }

  if (
    !isTrafficSpawnSafe(
      chosenBlocked,
      state.vehicles,
      state.lastSafeLane,
      state.playerSpeed,
      vehicleLen
    )
  ) {
    // Fallback: spawn single vehicle in a non-safe lane
    const fallbackLane = chosenSafeLane === 0 ? 1 : 0;
    state.vehicles.push({
      id: state.nextId++,
      lane: fallbackLane,
      y: -vehicleLen - 10,
      width: 44,
      height: vehicleLen,
      speed: 70 + Math.round(nextRand(state) * 45),
      color: VEHICLE_COLORS[state.nextId % VEHICLE_COLORS.length],
    });
    state.lastSafeLane = chosenSafeLane;
    return;
  }

  const rowSpeed = 65 + Math.round(nextRand(state) * 55);
  for (const lane of chosenBlocked) {
    state.vehicles.push({
      id: state.nextId++,
      lane,
      y: -vehicleLen - 10,
      width: 44,
      height: vehicleLen,
      speed: rowSpeed,
      color: VEHICLE_COLORS[(state.nextId + lane) % VEHICLE_COLORS.length],
    });
  }

  if (nextRand(state) < 0.55) {
    state.tokens.push({
      id: state.nextId++,
      lane: chosenSafeLane,
      y: -vehicleLen * 0.5,
      radius: 13,
      collected: false,
    });
  }

  state.lastSafeLane = chosenSafeLane;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function stepTrafficEscape(
  state: TrafficEscapeState,
  deltaMs: number
): TrafficEscapeState {
  if (state.phase === "ready" || state.phase === "paused" || state.phase === "finished") {
    return state;
  }

  const clampedMs = Math.min(100, Math.max(0, deltaMs));
  if (clampedMs <= 0) return state;

  const substeps = Math.max(1, Math.ceil(clampedMs / 10));
  const subDt = clampedMs / 1000 / substeps;

  const next: TrafficEscapeState = {
    ...state,
    vehicles: state.vehicles.map((v) => ({ ...v })),
    tokens: state.tokens.map((t) => ({ ...t })),
  };

  for (let i = 0; i < substeps; i++) {
    // Update player lane motion in both countdown and active
    const targetX = getLaneCenterX(next.targetLane);
    const laneSpeed = TRAFFIC_LANE_W / TRAFFIC_LANE_CHANGE_SEC;
    const dx = targetX - next.playerX;
    if (Math.abs(dx) <= laneSpeed * subDt) {
      next.playerX = targetX;
      next.currentLane = next.targetLane;
      if (next.queuedDelta !== 0) {
        const queuedNext = Math.max(
          0,
          Math.min(TRAFFIC_LANE_COUNT - 1, next.targetLane + next.queuedDelta)
        );
        next.queuedDelta = 0;
        if (queuedNext !== next.targetLane) {
          next.targetLane = queuedNext;
        }
      }
    } else {
      next.playerX += Math.sign(dx) * laneSpeed * subDt;
    }

    if (next.phase === "countdown") {
      next.countdownRemainingMs = Math.max(0, next.countdownRemainingMs - subDt * 1000);
      next.distancePx += next.playerSpeed * 0.45 * subDt;
      if (next.countdownRemainingMs === 0) {
        next.phase = "active";
      }
      // Strictly NO collisions during restart countdown
      continue;
    }

    next.elapsedSec += subDt;
    next.playerSpeed = Math.min(
      TRAFFIC_MAX_SPEED,
      TRAFFIC_BASE_SPEED + next.elapsedSec * 7.5
    );

    const stepDist = next.playerSpeed * subDt;
    next.distancePx += stepDist;
    next.spawnCooldownPx -= stepDist;

    if (next.spawnCooldownPx <= 0) {
      spawnTrafficWave(next);
      const minSpacing = Math.max(155, next.playerSpeed * 0.56);
      next.spawnCooldownPx = minSpacing + Math.round(nextRand(next) * 70);
    }

    for (const v of next.vehicles) {
      v.y += (next.playerSpeed - v.speed) * subDt;
    }
    for (const t of next.tokens) {
      t.y += next.playerSpeed * 0.85 * subDt;
    }

    // Token collection
    const pxLeft = next.playerX - TRAFFIC_PLAYER_W / 2;
    const pyTop = TRAFFIC_PLAYER_Y - TRAFFIC_PLAYER_H / 2;
    for (const t of next.tokens) {
      if (t.collected) continue;
      const tx = getLaneCenterX(t.lane);
      const dist = Math.hypot(next.playerX - tx, TRAFFIC_PLAYER_Y - t.y);
      if (dist <= TRAFFIC_PLAYER_W * 0.55 + t.radius) {
        t.collected = true;
        next.tokensCollected += 1;
      }
    }

    // Swept vehicle collisions (forgiving 4px trim)
    for (const v of next.vehicles) {
      const vxLeft = getLaneCenterX(v.lane) - v.width / 2;
      if (
        rectsOverlap(
          pxLeft + 4,
          pyTop + 4,
          TRAFFIC_PLAYER_W - 8,
          TRAFFIC_PLAYER_H - 8,
          vxLeft + 3,
          v.y + 3,
          v.width - 6,
          v.height - 6
        )
      ) {
        next.phase = "finished";
        next.endReason = "crash";
        const meters = Math.floor(next.distancePx / TRAFFIC_PX_PER_METER);
        next.score = Math.floor(meters / 10) + next.tokensCollected * 5;
        return next;
      }
    }
  }

  next.vehicles = next.vehicles.filter((v) => v.y < TRAFFIC_ROAD_H + 120);
  next.tokens = next.tokens.filter((t) => !t.collected && t.y < TRAFFIC_ROAD_H + 80);

  const meters = Math.floor(next.distancePx / TRAFFIC_PX_PER_METER);
  next.score = Math.floor(meters / 10) + next.tokensCollected * 5;
  return next;
}
