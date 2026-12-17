export type GateSegmentId = 0 | 1 | 2 | 3;
export type ColorSwitchPhase = "ready" | "active" | "paused" | "finished";

export const GATE_CX = 240;
export const GATE_CY = 165;
export const GATE_RADIUS = 88;
export const GATE_RING_THICKNESS = 22;
export const ORB_START_Y = 338;
export const ORB_RADIUS = 16;
export const ORB_LAUNCH_SPEED = 960;
export const COLOR_SWITCH_MAX_MISSES = 3;
export const COLOR_SWITCH_CROSS_PTS = 10;
export const COLOR_SWITCH_CENTER_BONUS = 5;
export const COLOR_SWITCH_CENTER_TOLERANCE_DEG = 16;

export interface GateSegmentMeta {
  id: GateSegmentId;
  name: string;
  symbolName: "Circle" | "Triangle" | "Square" | "Diamond";
  color: string;
}

export const GATE_SEGMENTS: GateSegmentMeta[] = [
  { id: 0, name: "Lime", symbolName: "Circle", color: "#BEF43E" },
  { id: 1, name: "Cyan", symbolName: "Triangle", color: "#38BDF8" },
  { id: 2, name: "Indigo", symbolName: "Square", color: "#818CF8" },
  { id: 3, name: "Amber", symbolName: "Diamond", color: "#FBBF24" },
];

export interface SwitchOutcome {
  hit: boolean;
  centerBonus: boolean;
  expectedSeg: GateSegmentId;
  actualSeg: GateSegmentId;
}

export interface ColorSwitchState {
  phase: ColorSwitchPhase;
  shapeFirst: boolean;
  gateAngleDeg: number;
  direction: 1 | -1;
  angularSpeedDeg: number;
  targetSegment: GateSegmentId;
  nextTargetSegment: GateSegmentId;
  inFlight: boolean;
  orbY: number;
  score: number;
  crossings: number;
  misses: number;
  livesLeft: number;
  reversalNotice: string | null;
  lastOutcome: SwitchOutcome | null;
  rngState: number;
}

export function normalizeAngleDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function segmentAtRelAngle(relDeg: number): {
  segment: GateSegmentId;
  centerOffsetDeg: number;
} {
  const norm = normalizeAngleDeg(relDeg);
  const seg = (Math.floor(norm / 90) % 4) as GateSegmentId;
  const center = seg * 90 + 45;
  const centerOffsetDeg = Math.abs(norm - center);
  return { segment: seg, centerOffsetDeg };
}

function nextRand(state: { rngState: number }): number {
  const s = (state.rngState + 0x6d2b79f5) >>> 0;
  state.rngState = s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createColorSwitchState(
  shapeFirst = false,
  seed = 314
): ColorSwitchState {
  const rng = { rngState: (seed >>> 0) || 314 };
  const t1 = Math.floor(nextRand(rng) * 4) as GateSegmentId;
  const t2 = Math.floor(nextRand(rng) * 4) as GateSegmentId;
  return {
    phase: "ready",
    shapeFirst,
    gateAngleDeg: 0,
    direction: 1,
    angularSpeedDeg: 95,
    targetSegment: t1,
    nextTargetSegment: t2,
    inFlight: false,
    orbY: ORB_START_Y,
    score: 0,
    crossings: 0,
    misses: 0,
    livesLeft: COLOR_SWITCH_MAX_MISSES,
    reversalNotice: null,
    lastOutcome: null,
    rngState: rng.rngState,
  };
}

export function startColorSwitch(
  shapeFirst = false,
  seed = 314
): ColorSwitchState {
  return {
    ...createColorSwitchState(shapeFirst, seed),
    phase: "active",
  };
}

export function pauseColorSwitch(state: ColorSwitchState): ColorSwitchState {
  return state.phase === "active" ? { ...state, phase: "paused" } : state;
}

export function resumeColorSwitch(state: ColorSwitchState): ColorSwitchState {
  return state.phase === "paused" ? { ...state, phase: "active" } : state;
}

export function launchColorOrb(state: ColorSwitchState): {
  state: ColorSwitchState;
  launched: boolean;
} {
  if (state.phase !== "active" || state.inFlight) {
    return { state, launched: false };
  }
  return {
    state: {
      ...state,
      inFlight: true,
      orbY: ORB_START_Y,
      reversalNotice: null,
    },
    launched: true,
  };
}

export function stepColorSwitch(
  state: ColorSwitchState,
  deltaMs: number
): { state: ColorSwitchState; event: "hit" | "center" | "miss" | "gameover" | null } {
  if (state.phase !== "active") return { state, event: null };
  const dt = Math.min(0.05, Math.max(0, deltaMs / 1000));
  if (dt <= 0) return { state, event: null };

  const next: ColorSwitchState = { ...state };
  next.gateAngleDeg = normalizeAngleDeg(
    next.gateAngleDeg + next.direction * next.angularSpeedDeg * dt
  );

  if (!next.inFlight) {
    return { state: next, event: null };
  }

  next.orbY -= ORB_LAUNCH_SPEED * dt;
  const rimBottomY = GATE_CY + GATE_RADIUS;
  if (next.orbY > rimBottomY) {
    return { state: next, event: null };
  }

  // Contact at world 90 deg (bottom of ring)
  // Interpolate to the crossing so a slow frame cannot change the segment.
  const flightTime = (state.orbY - rimBottomY) / ORB_LAUNCH_SPEED;
  const contactAngle = state.gateAngleDeg + state.direction * state.angularSpeedDeg * flightTime;
  const relDeg = normalizeAngleDeg(90 - contactAngle);
  const { segment, centerOffsetDeg } = segmentAtRelAngle(relDeg);

  next.inFlight = false;
  next.orbY = ORB_START_Y;

  if (segment === next.targetSegment) {
    const centerBonus = centerOffsetDeg <= COLOR_SWITCH_CENTER_TOLERANCE_DEG;
    const pts = COLOR_SWITCH_CROSS_PTS + (centerBonus ? COLOR_SWITCH_CENTER_BONUS : 0);
    next.score += pts;
    next.crossings += 1;
    next.lastOutcome = {
      hit: true,
      centerBonus,
      expectedSeg: next.targetSegment,
      actualSeg: segment,
    };

    const rng = { rngState: next.rngState };
    next.targetSegment = next.nextTargetSegment;
    next.nextTargetSegment = Math.floor(nextRand(rng) * 4) as GateSegmentId;
    next.angularSpeedDeg = 95 + Math.min(155, next.crossings * 7);

    // Periodically reverse rotation between rounds with clear announcement
    if (next.crossings >= 2 && nextRand(rng) < 0.4) {
      next.direction = next.direction === 1 ? -1 : 1;
      next.reversalNotice =
        next.direction === 1 ? "Direction Reversed: CW ↻" : "Direction Reversed: CCW ↺";
    } else {
      next.reversalNotice = null;
    }
    next.rngState = rng.rngState;
    return { state: next, event: centerBonus ? "center" : "hit" };
  }

  // Miss!
  next.misses += 1;
  next.livesLeft = Math.max(0, COLOR_SWITCH_MAX_MISSES - next.misses);
  next.lastOutcome = {
    hit: false,
    centerBonus: false,
    expectedSeg: next.targetSegment,
    actualSeg: segment,
  };

  if (next.livesLeft <= 0) {
    next.phase = "finished";
    return { state: next, event: "gameover" };
  }

  return { state: next, event: "miss" };
}
