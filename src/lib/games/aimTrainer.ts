export type AimTrainerMode = "standard" | "practice";
export type AimTrainerPhase = "ready" | "countdown" | "active" | "paused" | "finished";
export type AimInputType = "mouse" | "touch" | "pen";

export const AIM_COUNTDOWN_MS = 3000;
export const AIM_RUN_DURATION_MS = 30000;
export const AIM_TARGET_LIFETIME_MS = 1250;
export const AIM_MIN_DIAMETER_PX = 48;
export const AIM_MAX_DIAMETER_PX = 80;
export const AIM_FAST_HIT_MS = 450;
export const AIM_HIT_POINTS = 100;
export const AIM_FAST_BONUS_POINTS = 25;
export const AIM_HUD_TOP_RESERVE_PX = 76;

export interface AimTarget {
  id: number;
  x: number;
  y: number;
  radius: number;
  spawnedAtMs: number;
  expiresAtMs: number;
}

export interface AimPulse {
  id: number;
  x: number;
  y: number;
  hit: boolean;
  bonus: boolean;
  createdAtMs: number;
}

export interface AimBounds {
  width: number;
  height: number;
  hudTopPx?: number;
}

export interface AimTrainerState {
  mode: AimTrainerMode;
  phase: AimTrainerPhase;
  phaseBeforePause: "countdown" | "active" | null;
  pausedAtMs: number | null;
  countdownEndsAtMs: number;
  runStartsAtMs: number;
  runEndsAtMs: number | null;
  bounds: AimBounds;
  nextTargetId: number;
  currentTarget: AimTarget | null;
  lastTargetPos: { x: number; y: number } | null;
  score: number;
  hits: number;
  fastHits: number;
  misses: number;
  expiredTargets: number;
  totalTaps: number;
  reactionTimesMs: number[];
  pulses: AimPulse[];
  nextPulseId: number;
  rngState: number;
  endReason: "completed" | "ended_practice" | null;
}

export function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextRandomFromState(state: AimTrainerState): number {
  const s = (state.rngState + 0x6d2b79f5) >>> 0;
  state.rngState = s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createAimTrainerState(
  mode: AimTrainerMode = "standard",
  bounds: AimBounds = { width: 800, height: 480, hudTopPx: AIM_HUD_TOP_RESERVE_PX },
  seed = 1337
): AimTrainerState {
  return {
    mode,
    phase: "ready",
    phaseBeforePause: null,
    pausedAtMs: null,
    countdownEndsAtMs: 0,
    runStartsAtMs: 0,
    runEndsAtMs: null,
    bounds: {
      width: Math.max(240, bounds.width),
      height: Math.max(240, bounds.height),
      hudTopPx: bounds.hudTopPx ?? AIM_HUD_TOP_RESERVE_PX,
    },
    nextTargetId: 1,
    currentTarget: null,
    lastTargetPos: null,
    score: 0,
    hits: 0,
    fastHits: 0,
    misses: 0,
    expiredTargets: 0,
    totalTaps: 0,
    reactionTimesMs: [],
    pulses: [],
    nextPulseId: 1,
    rngState: (seed >>> 0) || 1337,
    endReason: null,
  };
}

export function startAimTrainerRun(
  state: AimTrainerState,
  nowMs: number
): AimTrainerState {
  const next: AimTrainerState = {
    ...state,
    phase: state.mode === "standard" ? "countdown" : "active",
    phaseBeforePause: null,
    pausedAtMs: null,
    countdownEndsAtMs: state.mode === "standard" ? nowMs + AIM_COUNTDOWN_MS : nowMs,
    runStartsAtMs: state.mode === "standard" ? nowMs + AIM_COUNTDOWN_MS : nowMs,
    runEndsAtMs:
      state.mode === "standard"
        ? nowMs + AIM_COUNTDOWN_MS + AIM_RUN_DURATION_MS
        : null,
    currentTarget: null,
    lastTargetPos: null,
    score: 0,
    hits: 0,
    fastHits: 0,
    misses: 0,
    expiredTargets: 0,
    totalTaps: 0,
    reactionTimesMs: [],
    pulses: [],
    endReason: null,
  };

  if (next.phase === "active") {
    next.currentTarget = spawnNextTarget(next, nowMs);
  }
  return next;
}

export function spawnNextTarget(state: AimTrainerState, nowMs: number): AimTarget {
  const hudTop = state.bounds.hudTopPx ?? AIM_HUD_TOP_RESERVE_PX;
  const edgePad = 14;
  const usableW = Math.max(120, state.bounds.width - edgePad * 2);
  const usableH = Math.max(120, state.bounds.height - hudTop - edgePad * 2);

  // Diameter between 48 and 80 px, clamped if viewport is tiny
  const maxSafeDiameter = Math.max(
    AIM_MIN_DIAMETER_PX,
    Math.min(AIM_MAX_DIAMETER_PX, Math.floor(Math.min(usableW, usableH) * 0.45))
  );
  const t = nextRandomFromState(state);
  const diameter =
    AIM_MIN_DIAMETER_PX +
    Math.round(t * Math.max(0, maxSafeDiameter - AIM_MIN_DIAMETER_PX));
  const radius = diameter / 2;

  const minX = edgePad + radius;
  const maxX = Math.max(minX, state.bounds.width - edgePad - radius);
  const minY = hudTop + edgePad + radius;
  const maxY = Math.max(minY, state.bounds.height - edgePad - radius);

  const minSep = Math.min(usableW, usableH) * 0.28;
  let chosenX = (minX + maxX) / 2;
  let chosenY = (minY + maxY) / 2;

  for (let attempt = 0; attempt < 24; attempt++) {
    const rx = minX + nextRandomFromState(state) * Math.max(0, maxX - minX);
    const ry = minY + nextRandomFromState(state) * Math.max(0, maxY - minY);
    chosenX = rx;
    chosenY = ry;

    if (!state.lastTargetPos) break;
    const dist = Math.hypot(rx - state.lastTargetPos.x, ry - state.lastTargetPos.y);
    if (dist >= minSep) break;
  }

  const target: AimTarget = {
    id: state.nextTargetId,
    x: chosenX,
    y: chosenY,
    radius,
    spawnedAtMs: nowMs,
    expiresAtMs: nowMs + AIM_TARGET_LIFETIME_MS,
  };
  state.nextTargetId += 1;
  state.lastTargetPos = { x: chosenX, y: chosenY };
  return target;
}

export function resizeAimBounds(state: AimTrainerState, bounds: AimBounds): AimTrainerState {
  const nextBounds: AimBounds = {
    width: Math.max(240, bounds.width),
    height: Math.max(240, bounds.height),
    hudTopPx: bounds.hudTopPx ?? state.bounds.hudTopPx ?? AIM_HUD_TOP_RESERVE_PX,
  };
  let nextTarget = state.currentTarget;
  if (nextTarget) {
    const r = nextTarget.radius;
    const hudTop = nextBounds.hudTopPx ?? AIM_HUD_TOP_RESERVE_PX;
    const minX = 14 + r;
    const maxX = Math.max(minX, nextBounds.width - 14 - r);
    const minY = hudTop + 14 + r;
    const maxY = Math.max(minY, nextBounds.height - 14 - r);
    nextTarget = {
      ...nextTarget,
      x: Math.min(maxX, Math.max(minX, nextTarget.x)),
      y: Math.min(maxY, Math.max(minY, nextTarget.y)),
    };
  }
  return {
    ...state,
    bounds: nextBounds,
    currentTarget: nextTarget,
  };
}

export function pauseAimTrainer(state: AimTrainerState, nowMs: number): AimTrainerState {
  if (state.phase !== "countdown" && state.phase !== "active") {
    return state;
  }
  return {
    ...state,
    phase: "paused",
    phaseBeforePause: state.phase,
    pausedAtMs: nowMs,
  };
}

export function resumeAimTrainer(state: AimTrainerState, nowMs: number): AimTrainerState {
  if (state.phase !== "paused" || !state.phaseBeforePause || state.pausedAtMs === null) {
    return state;
  }
  const delta = Math.max(0, nowMs - state.pausedAtMs);
  return {
    ...state,
    phase: state.phaseBeforePause,
    phaseBeforePause: null,
    pausedAtMs: null,
    countdownEndsAtMs: state.countdownEndsAtMs + delta,
    runStartsAtMs: state.runStartsAtMs + delta,
    runEndsAtMs: state.runEndsAtMs !== null ? state.runEndsAtMs + delta : null,
    currentTarget: state.currentTarget
      ? {
          ...state.currentTarget,
          spawnedAtMs: state.currentTarget.spawnedAtMs + delta,
          expiresAtMs: state.currentTarget.expiresAtMs + delta,
        }
      : null,
  };
}

export function endPracticeRun(state: AimTrainerState): AimTrainerState {
  if (state.mode !== "practice" || state.phase === "finished") return state;
  return {
    ...state,
    phase: "finished",
    currentTarget: null,
    endReason: "ended_practice",
  };
}

export function tickAimTrainer(state: AimTrainerState, nowMs: number): AimTrainerState {
  if (state.phase === "ready" || state.phase === "paused" || state.phase === "finished") {
    return state;
  }

  // Prune old click pulses (> 420ms)
  const pulses = state.pulses.filter((p) => nowMs - p.createdAtMs < 420);

  if (state.phase === "countdown") {
    if (nowMs >= state.countdownEndsAtMs) {
      const next: AimTrainerState = {
        ...state,
        phase: "active",
        pulses,
      };
      next.currentTarget = spawnNextTarget(next, state.countdownEndsAtMs);
      return next;
    }
    return pulses.length === state.pulses.length ? state : { ...state, pulses };
  }

  // Active phase
  if (state.mode === "standard" && state.runEndsAtMs !== null && nowMs >= state.runEndsAtMs) {
    return {
      ...state,
      phase: "finished",
      currentTarget: null,
      pulses,
      endReason: "completed",
    };
  }

  if (state.currentTarget && nowMs >= state.currentTarget.expiresAtMs) {
    const next: AimTrainerState = {
      ...state,
      expiredTargets: state.expiredTargets + 1,
      pulses,
    };
    next.currentTarget = spawnNextTarget(next, nowMs);
    return next;
  }

  return pulses.length === state.pulses.length ? state : { ...state, pulses };
}

export function handleAimTap(
  state: AimTrainerState,
  x: number,
  y: number,
  nowMs: number,
  targetIdHint?: number
): { state: AimTrainerState; hit: boolean; fastBonus: boolean; reactionMs: number | null } {
  // Only the active phase accepts gameplay taps
  if (state.phase !== "active") {
    return { state, hit: false, fastBonus: false, reactionMs: null };
  }

  // Final-frame protection: if standard run already expired before tap, finish cleanly
  if (state.mode === "standard" && state.runEndsAtMs !== null && nowMs > state.runEndsAtMs) {
    const finished = tickAimTrainer(state, nowMs);
    return { state: finished, hit: false, fastBonus: false, reactionMs: null };
  }

  const target = state.currentTarget;
  if (!target || nowMs >= target.expiresAtMs) {
    const ticked = tickAimTrainer(state, nowMs);
    if (ticked.phase !== "active") {
      return { state: ticked, hit: false, fastBonus: false, reactionMs: null };
    }
  }

  const liveTarget = state.currentTarget;
  // Double-tap guard if caller passed a stale targetIdHint
  if (targetIdHint !== undefined && (!liveTarget || liveTarget.id !== targetIdHint)) {
    return { state, hit: false, fastBonus: false, reactionMs: null };
  }

  const next: AimTrainerState = {
    ...state,
    totalTaps: state.totalTaps + 1,
    pulses: [...state.pulses],
  };

  if (liveTarget) {
    const dx = x - liveTarget.x;
    const dy = y - liveTarget.y;
    // Rim boundary counts as a hit (dist <= radius)
    if (dx * dx + dy * dy <= liveTarget.radius * liveTarget.radius) {
      const reactionMs = Math.max(0, Math.round(nowMs - liveTarget.spawnedAtMs));
      const fastBonus = reactionMs <= AIM_FAST_HIT_MS;
      const earned = AIM_HIT_POINTS + (fastBonus ? AIM_FAST_BONUS_POINTS : 0);

      next.hits += 1;
      if (fastBonus) next.fastHits += 1;
      next.score += earned;
      next.reactionTimesMs = [...state.reactionTimesMs, reactionMs];
      next.pulses.push({
        id: next.nextPulseId,
        x,
        y,
        hit: true,
        bonus: fastBonus,
        createdAtMs: nowMs,
      });
      next.nextPulseId += 1;
      next.currentTarget = spawnNextTarget(next, nowMs);

      return { state: next, hit: true, fastBonus, reactionMs };
    }
  }

  next.misses += 1;
  next.pulses.push({
    id: next.nextPulseId,
    x,
    y,
    hit: false,
    bonus: false,
    createdAtMs: nowMs,
  });
  next.nextPulseId += 1;

  return { state: next, hit: false, fastBonus: false, reactionMs: null };
}

export function clientToArenaPoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  arenaWidth: number,
  arenaHeight: number
): { x: number; y: number } {
  const safeW = rect.width > 0 ? rect.width : arenaWidth;
  const safeH = rect.height > 0 ? rect.height : arenaHeight;
  return {
    x: ((clientX - rect.left) / safeW) * arenaWidth,
    y: ((clientY - rect.top) / safeH) * arenaHeight,
  };
}

export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function computeAimSummary(state: AimTrainerState): {
  score: number;
  hits: number;
  fastHits: number;
  misses: number;
  expiredTargets: number;
  totalTaps: number;
  accuracyPercent: number | null;
  accuracyLabel: string;
  medianReactionMs: number | null;
  medianReactionLabel: string;
} {
  const accuracyPercent =
    state.totalTaps > 0
      ? Math.round((state.hits / state.totalTaps) * 1000) / 10
      : null;
  const medianReactionMs = computeMedian(state.reactionTimesMs);
  return {
    score: state.score,
    hits: state.hits,
    fastHits: state.fastHits,
    misses: state.misses,
    expiredTargets: state.expiredTargets,
    totalTaps: state.totalTaps,
    accuracyPercent,
    accuracyLabel: accuracyPercent === null ? "—" : `${accuracyPercent}%`,
    medianReactionMs,
    medianReactionLabel: medianReactionMs === null ? "—" : `${medianReactionMs} ms`,
  };
}
