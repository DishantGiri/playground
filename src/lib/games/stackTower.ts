export type StackAxis = "x" | "z";
export type StackPhase = "ready" | "active" | "paused" | "finished";

export const STACK_BASE_SIZE = 140;
export const STACK_SLAB_HEIGHT = 24;
export const STACK_BASE_SPEED = 145;
export const STACK_SPEED_STEP = 6.5;
export const STACK_MAX_SPEED = 370;
export const STACK_PERFECT_TOLERANCE = 0.03; // 3% of current dimension

export interface StackSlab {
  layer: number;
  x: number; // center X
  z: number; // center Z
  w: number; // width along X
  d: number; // depth along Z
  y: number; // bottom Y
  hue: number;
}

export interface FallingOverhang {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  vy: number;
  vx: number;
  vz: number;
  hue: number;
  alpha: number;
}

export interface MovingSlab {
  layer: number;
  axis: StackAxis;
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  dir: 1 | -1;
  speed: number;
  travelHalf: number;
  hue: number;
}

export interface StackTowerState {
  phase: StackPhase;
  blocks: StackSlab[];
  moving: MovingSlab | null;
  overhangs: FallingOverhang[];
  score: number;
  layers: number;
  perfectStreak: number;
  maxPerfectStreak: number;
  lastPerfectLayer: number | null;
  lastDroppedLayer: number;
  cameraY: number;
  targetCameraY: number;
  endReason: "missed" | null;
}

function layerHue(layer: number): number {
  return (84 + layer * 28) % 360;
}

function createMovingForLayer(top: StackSlab, layer: number): MovingSlab {
  const axis: StackAxis = layer % 2 === 1 ? "x" : "z";
  const dim = axis === "x" ? top.w : top.d;
  const travelHalf = Math.max(96, dim * 1.18);
  const speed = Math.min(
    STACK_MAX_SPEED,
    STACK_BASE_SPEED + (layer - 1) * STACK_SPEED_STEP
  );

  return {
    layer,
    axis,
    x: axis === "x" ? top.x - travelHalf : top.x,
    z: axis === "z" ? top.z - travelHalf : top.z,
    w: top.w,
    d: top.d,
    y: layer * STACK_SLAB_HEIGHT,
    dir: 1,
    speed,
    travelHalf,
    hue: layerHue(layer),
  };
}

export function createStackTowerState(): StackTowerState {
  const base: StackSlab = {
    layer: 0,
    x: 0,
    z: 0,
    w: STACK_BASE_SIZE,
    d: STACK_BASE_SIZE,
    y: 0,
    hue: layerHue(0),
  };
  return {
    phase: "ready",
    blocks: [base],
    moving: null,
    overhangs: [],
    score: 0,
    layers: 0,
    perfectStreak: 0,
    maxPerfectStreak: 0,
    lastPerfectLayer: null,
    lastDroppedLayer: -1,
    cameraY: 0,
    targetCameraY: 0,
    endReason: null,
  };
}

export function startStackTower(): StackTowerState {
  const fresh = createStackTowerState();
  const top = fresh.blocks[0];
  return {
    ...fresh,
    phase: "active",
    moving: createMovingForLayer(top, 1),
  };
}

export function pauseStackTower(state: StackTowerState): StackTowerState {
  if (state.phase !== "active") return state;
  return { ...state, phase: "paused" };
}

export function resumeStackTower(state: StackTowerState): StackTowerState {
  if (state.phase !== "paused") return state;
  return { ...state, phase: "active" };
}

export function stepStackTower(state: StackTowerState, deltaMs: number): StackTowerState {
  if (state.phase !== "active") return state;
  const dt = Math.min(0.05, Math.max(0, deltaMs / 1000));
  if (dt === 0) return state;

  let nextMoving = state.moving;
  if (nextMoving) {
    const m = { ...nextMoving };
    const top = state.blocks[state.blocks.length - 1];
    if (m.axis === "x") {
      m.x += m.dir * m.speed * dt;
      const minX = top.x - m.travelHalf;
      const maxX = top.x + m.travelHalf;
      if (m.x >= maxX) {
        m.x = maxX;
        m.dir = -1;
      } else if (m.x <= minX) {
        m.x = minX;
        m.dir = 1;
      }
    } else {
      m.z += m.dir * m.speed * dt;
      const minZ = top.z - m.travelHalf;
      const maxZ = top.z + m.travelHalf;
      if (m.z >= maxZ) {
        m.z = maxZ;
        m.dir = -1;
      } else if (m.z <= minZ) {
        m.z = minZ;
        m.dir = 1;
      }
    }
    nextMoving = m;
  }

  const nextOverhangs = state.overhangs
    .map((oh) => ({
      ...oh,
      x: oh.x + oh.vx * dt,
      z: oh.z + oh.vz * dt,
      y: oh.y + oh.vy * dt,
      vy: oh.vy - 920 * dt,
      alpha: Math.max(0, oh.alpha - dt * 1.15),
    }))
    .filter((oh) => oh.alpha > 0.02 && oh.y > state.cameraY - 400);

  const cameraY = state.cameraY + (state.targetCameraY - state.cameraY) * Math.min(1, dt * 8);

  return {
    ...state,
    moving: nextMoving,
    overhangs: nextOverhangs,
    cameraY,
  };
}

export function dropStackSlab(
  state: StackTowerState,
  expectedLayer?: number
): { state: StackTowerState; placed: boolean; perfect: boolean } {
  if (state.phase !== "active" || !state.moving) {
    return { state, placed: false, perfect: false };
  }

  const m = state.moving;
  // Prevent repeated input on the same layer / frame
  if (m.layer <= state.lastDroppedLayer) {
    return { state, placed: false, perfect: false };
  }
  if (expectedLayer !== undefined && m.layer !== expectedLayer) {
    return { state, placed: false, perfect: false };
  }

  const top = state.blocks[state.blocks.length - 1];
  const overhangs = [...state.overhangs];

  if (m.axis === "x") {
    const delta = m.x - top.x;
    const isPerfect = Math.abs(delta) <= top.w * STACK_PERFECT_TOLERANCE;

    if (isPerfect) {
      const placedSlab: StackSlab = {
        layer: m.layer,
        x: top.x,
        z: top.z,
        w: top.w,
        d: top.d,
        y: m.y,
        hue: m.hue,
      };
      const nextBlocks = [...state.blocks, placedSlab];
      const nextStreak = state.perfectStreak + 1;
      const nextLayers = state.layers + 1;
      return {
        state: {
          ...state,
          blocks: nextBlocks,
          moving: createMovingForLayer(placedSlab, m.layer + 1),
          overhangs,
          score: state.score + 2, // 1 for layer + 1 perfect bonus
          layers: nextLayers,
          perfectStreak: nextStreak,
          maxPerfectStreak: Math.max(state.maxPerfectStreak, nextStreak),
          lastPerfectLayer: m.layer,
          lastDroppedLayer: m.layer,
          targetCameraY: Math.max(0, (nextBlocks.length - 4) * STACK_SLAB_HEIGHT),
        },
        placed: true,
        perfect: true,
      };
    }

    const prevLeft = top.x - top.w / 2;
    const prevRight = top.x + top.w / 2;
    const curLeft = m.x - m.w / 2;
    const curRight = m.x + m.w / 2;

    const overlapLeft = Math.max(prevLeft, curLeft);
    const overlapRight = Math.min(prevRight, curRight);
    const overlapW = overlapRight - overlapLeft;

    if (overlapW <= 1e-6) {
      overhangs.push({
        x: m.x,
        z: m.z,
        w: m.w,
        d: m.d,
        y: m.y,
        vy: -40,
        vx: delta >= 0 ? 45 : -45,
        vz: 0,
        hue: m.hue,
        alpha: 1,
      });
      return {
        state: {
          ...state,
          phase: "finished",
          moving: null,
          overhangs,
          lastDroppedLayer: m.layer,
          endReason: "missed",
        },
        placed: false,
        perfect: false,
      };
    }

    const overW = m.w - overlapW;
    if (overW > 0.5) {
      const overCenterX =
        delta > 0 ? overlapRight + overW / 2 : overlapLeft - overW / 2;
      overhangs.push({
        x: overCenterX,
        z: m.z,
        w: overW,
        d: m.d,
        y: m.y,
        vy: -30,
        vx: delta > 0 ? 60 : -60,
        vz: 0,
        hue: m.hue,
        alpha: 1,
      });
    }

    const placedSlab: StackSlab = {
      layer: m.layer,
      x: (overlapLeft + overlapRight) / 2,
      z: top.z,
      w: overlapW,
      d: top.d,
      y: m.y,
      hue: m.hue,
    };
    const nextBlocks = [...state.blocks, placedSlab];
    return {
      state: {
        ...state,
        blocks: nextBlocks,
        moving: createMovingForLayer(placedSlab, m.layer + 1),
        overhangs,
        score: state.score + 1,
        layers: state.layers + 1,
        perfectStreak: 0,
        lastDroppedLayer: m.layer,
        targetCameraY: Math.max(0, (nextBlocks.length - 4) * STACK_SLAB_HEIGHT),
      },
      placed: true,
      perfect: false,
    };
  } else {
    const delta = m.z - top.z;
    const isPerfect = Math.abs(delta) <= top.d * STACK_PERFECT_TOLERANCE;

    if (isPerfect) {
      const placedSlab: StackSlab = {
        layer: m.layer,
        x: top.x,
        z: top.z,
        w: top.w,
        d: top.d,
        y: m.y,
        hue: m.hue,
      };
      const nextBlocks = [...state.blocks, placedSlab];
      const nextStreak = state.perfectStreak + 1;
      const nextLayers = state.layers + 1;
      return {
        state: {
          ...state,
          blocks: nextBlocks,
          moving: createMovingForLayer(placedSlab, m.layer + 1),
          overhangs,
          score: state.score + 2,
          layers: nextLayers,
          perfectStreak: nextStreak,
          maxPerfectStreak: Math.max(state.maxPerfectStreak, nextStreak),
          lastPerfectLayer: m.layer,
          lastDroppedLayer: m.layer,
          targetCameraY: Math.max(0, (nextBlocks.length - 4) * STACK_SLAB_HEIGHT),
        },
        placed: true,
        perfect: true,
      };
    }

    const prevBack = top.z - top.d / 2;
    const prevFront = top.z + top.d / 2;
    const curBack = m.z - m.d / 2;
    const curFront = m.z + m.d / 2;

    const overlapBack = Math.max(prevBack, curBack);
    const overlapFront = Math.min(prevFront, curFront);
    const overlapD = overlapFront - overlapBack;

    if (overlapD <= 1e-6) {
      overhangs.push({
        x: m.x,
        z: m.z,
        w: m.w,
        d: m.d,
        y: m.y,
        vy: -40,
        vx: 0,
        vz: delta >= 0 ? 45 : -45,
        hue: m.hue,
        alpha: 1,
      });
      return {
        state: {
          ...state,
          phase: "finished",
          moving: null,
          overhangs,
          lastDroppedLayer: m.layer,
          endReason: "missed",
        },
        placed: false,
        perfect: false,
      };
    }

    const overD = m.d - overlapD;
    if (overD > 0.5) {
      const overCenterZ =
        delta > 0 ? overlapFront + overD / 2 : overlapBack - overD / 2;
      overhangs.push({
        x: m.x,
        z: overCenterZ,
        w: m.w,
        d: overD,
        y: m.y,
        vy: -30,
        vx: 0,
        vz: delta > 0 ? 60 : -60,
        hue: m.hue,
        alpha: 1,
      });
    }

    const placedSlab: StackSlab = {
      layer: m.layer,
      x: top.x,
      z: (overlapBack + overlapFront) / 2,
      w: top.w,
      d: overlapD,
      y: m.y,
      hue: m.hue,
    };
    const nextBlocks = [...state.blocks, placedSlab];
    return {
      state: {
        ...state,
        blocks: nextBlocks,
        moving: createMovingForLayer(placedSlab, m.layer + 1),
        overhangs,
        score: state.score + 1,
        layers: state.layers + 1,
        perfectStreak: 0,
        lastDroppedLayer: m.layer,
        targetCameraY: Math.max(0, (nextBlocks.length - 4) * STACK_SLAB_HEIGHT),
      },
      placed: true,
      perfect: false,
    };
  }
}
