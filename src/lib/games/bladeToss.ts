export type BladePhase = "ready" | "active" | "paused" | "stage_clear" | "finished";

export const BLADE_WHEEL_CX = 260;
export const BLADE_WHEEL_CY = 152;
export const BLADE_WHEEL_RADIUS = 88;
export const BLADE_LAUNCH_Y = 380;
export const BLADE_FLIGHT_SPEED = 1150;
export const BLADE_MIN_SEP_DEG = 20; // piece width arc
export const BLADE_FRUIT_ARC_DEG = 15;
export const BLADE_CONTACT_WORLD_DEG = 90; // bottom of wheel in canvas coords

export const BLADE_LANDING_PTS = 10;
export const BLADE_FRUIT_PTS = 20;
export const BLADE_STAGE_PTS = 50;

export interface WheelFruit {
  id: number;
  relAngle: number;
  collected: boolean;
}

export interface FlyingPiece {
  y: number;
}

export interface BladeTossState {
  phase: BladePhase;
  stage: number;
  wheelAngleDeg: number;
  angularSpeedDeg: number; // positive CW, negative CCW
  baseSpeedDeg: number;
  direction: 1 | -1;
  telegraphTimerSec: number; // > 0 warns imminent reversal
  reversalTimerSec: number;
  attachedAngles: number[];
  fruits: WheelFruit[];
  piecesRemaining: number;
  flying: FlyingPiece | null;
  score: number;
  landedTotal: number;
  fruitsCollected: number;
  stagesCleared: number;
  rngState: number;
  endReason: "collision" | null;
}

export function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function wrappedAngularDiff(a: number, b: number): number {
  const diff = Math.abs(normalizeDeg(a) - normalizeDeg(b));
  return Math.min(diff, 360 - diff);
}

function nextRand(state: { rngState: number }): number {
  const s = (state.rngState + 0x6d2b79f5) >>> 0;
  state.rngState = s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function buildStageSetup(
  stage: number,
  rngHolder: { rngState: number }
): {
  piecesRemaining: number;
  attachedAngles: number[];
  fruits: WheelFruit[];
  baseSpeedDeg: number;
  reversalInterval: number;
} {
  const piecesRemaining = Math.min(11, 5 + stage);
  const prePlacedCount = Math.min(4, Math.floor((stage - 1) / 2));
  const attachedAngles: number[] = [];

  // Place pre-existing pieces with generous >= 44 deg spacing so >= 14 legal slots exist
  for (let i = 0; i < prePlacedCount; i++) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = Math.round(nextRand(rngHolder) * 359);
      if (attachedAngles.every((a) => wrappedAngularDiff(a, candidate) >= 44)) {
        attachedAngles.push(candidate);
        break;
      }
    }
  }

  const fruits: WheelFruit[] = [];
  const fruitCount = stage >= 3 ? 2 : 1;
  for (let i = 0; i < fruitCount; i++) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = Math.round(nextRand(rngHolder) * 359);
      const clearOfPins = attachedAngles.every((a) => wrappedAngularDiff(a, candidate) >= 24);
      const clearOfFruits = fruits.every((f) => wrappedAngularDiff(f.relAngle, candidate) >= 40);
      if (clearOfPins && clearOfFruits) {
        fruits.push({ id: i + 1, relAngle: candidate, collected: false });
        break;
      }
    }
  }

  const baseSpeedDeg = 95 + Math.min(145, (stage - 1) * 16);
  const reversalInterval = stage >= 2 ? Math.max(2.2, 4.2 - stage * 0.2) : 999;

  return {
    piecesRemaining,
    attachedAngles,
    fruits,
    baseSpeedDeg,
    reversalInterval,
  };
}

export function createBladeTossState(stage = 1, seed = 404): BladeTossState {
  const rngHolder = { rngState: (seed >>> 0) || 404 };
  const setup = buildStageSetup(stage, rngHolder);
  return {
    phase: "ready",
    stage,
    wheelAngleDeg: 0,
    angularSpeedDeg: setup.baseSpeedDeg,
    baseSpeedDeg: setup.baseSpeedDeg,
    direction: 1,
    telegraphTimerSec: 0,
    reversalTimerSec: setup.reversalInterval,
    attachedAngles: setup.attachedAngles,
    fruits: setup.fruits,
    piecesRemaining: setup.piecesRemaining,
    flying: null,
    score: 0,
    landedTotal: 0,
    fruitsCollected: 0,
    stagesCleared: 0,
    rngState: rngHolder.rngState,
    endReason: null,
  };
}

export function startBladeToss(seed = 404): BladeTossState {
  const st = createBladeTossState(1, seed);
  return { ...st, phase: "active" };
}

export function advanceToNextBladeStage(state: BladeTossState): BladeTossState {
  const nextStage = state.stage + 1;
  const rngHolder = { rngState: state.rngState };
  const setup = buildStageSetup(nextStage, rngHolder);
  return {
    ...state,
    phase: "active",
    stage: nextStage,
    wheelAngleDeg: 0,
    angularSpeedDeg: setup.baseSpeedDeg,
    baseSpeedDeg: setup.baseSpeedDeg,
    direction: 1,
    telegraphTimerSec: 0,
    reversalTimerSec: setup.reversalInterval,
    attachedAngles: setup.attachedAngles,
    fruits: setup.fruits,
    piecesRemaining: setup.piecesRemaining,
    flying: null,
    rngState: rngHolder.rngState,
  };
}

export function pauseBladeToss(state: BladeTossState): BladeTossState {
  return state.phase === "active" ? { ...state, phase: "paused" } : state;
}

export function resumeBladeToss(state: BladeTossState): BladeTossState {
  return state.phase === "paused" ? { ...state, phase: "active" } : state;
}

export function launchBladePiece(state: BladeTossState): {
  state: BladeTossState;
  launched: boolean;
} {
  // Ignore extra taps while a piece is already in flight or stage isn't active
  if (state.phase !== "active" || state.flying !== null || state.piecesRemaining <= 0) {
    return { state, launched: false };
  }
  return {
    state: {
      ...state,
      flying: { y: BLADE_LAUNCH_Y },
    },
    launched: true,
  };
}

export function stepBladeToss(
  state: BladeTossState,
  deltaMs: number
): { state: BladeTossState; event: "landed" | "fruit" | "stage_clear" | "collision" | null } {
  if (state.phase !== "active") return { state, event: null };
  const dt = Math.min(0.05, Math.max(0, deltaMs / 1000));
  if (dt <= 0) return { state, event: null };

  const next: BladeTossState = {
    ...state,
    attachedAngles: [...state.attachedAngles],
    fruits: state.fruits.map((f) => ({ ...f })),
    flying: state.flying ? { ...state.flying } : null,
  };

  // Telegraph & direction reversal on stage >= 2
  if (next.stage >= 2) {
    if (next.telegraphTimerSec > 0) {
      next.telegraphTimerSec = Math.max(0, next.telegraphTimerSec - dt);
      if (next.telegraphTimerSec === 0) {
        next.direction = next.direction === 1 ? -1 : 1;
        next.angularSpeedDeg = next.baseSpeedDeg * next.direction;
        next.reversalTimerSec = Math.max(2.0, 4.0 - next.stage * 0.18);
      }
    } else {
      next.reversalTimerSec -= dt;
      if (next.reversalTimerSec <= 0) {
        next.telegraphTimerSec = 0.65;
      }
    }
  }

  // Slow slightly during telegraph so player sees reversal coming
  const effectiveSpeed =
    next.telegraphTimerSec > 0 ? next.angularSpeedDeg * 0.55 : next.angularSpeedDeg;
  next.wheelAngleDeg = normalizeDeg(next.wheelAngleDeg + effectiveSpeed * dt);

  let event: "landed" | "fruit" | "stage_clear" | "collision" | null = null;

  if (next.flying) {
    next.flying.y -= BLADE_FLIGHT_SPEED * dt;
    const contactY = BLADE_WHEEL_CY + BLADE_WHEEL_RADIUS;
    if (next.flying.y <= contactY) {
      const relAngle = normalizeDeg(BLADE_CONTACT_WORLD_DEG - next.wheelAngleDeg);
      next.flying = null;

      const collides = next.attachedAngles.some(
        (ang) => wrappedAngularDiff(ang, relAngle) < BLADE_MIN_SEP_DEG
      );

      if (collides) {
        next.phase = "finished";
        next.endReason = "collision";
        return { state: next, event: "collision" };
      }

      next.attachedAngles.push(relAngle);
      next.piecesRemaining -= 1;
      next.landedTotal += 1;
      next.score += BLADE_LANDING_PTS;
      event = "landed";

      for (const f of next.fruits) {
        if (!f.collected && wrappedAngularDiff(f.relAngle, relAngle) <= BLADE_FRUIT_ARC_DEG) {
          f.collected = true;
          next.fruitsCollected += 1;
          next.score += BLADE_FRUIT_PTS;
          event = "fruit";
        }
      }

      if (next.piecesRemaining <= 0) {
        next.stagesCleared += 1;
        next.score += BLADE_STAGE_PTS;
        next.phase = "stage_clear";
        event = "stage_clear";
      }
    }
  }

  return { state: next, event };
}
