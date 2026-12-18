import { clamp, randomStream } from "./run";

export const MAZE_W = 540;
export const MAZE_H = 360;

export interface MazeWall {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MazeHazard {
  x: number;
  y: number;
  r: number;
}

export interface MazeLevel {
  id: number;
  title: string;
  start: { x: number; y: number };
  goal: { x: number; y: number; r: number };
  walls: MazeWall[];
  hazards: MazeHazard[];
}

export const MAZE_LEVELS: MazeLevel[] = [
  {
    id: 1,
    title: "Polarity Gate",
    start: { x: 64, y: 180 },
    goal: { x: 476, y: 180, r: 22 },
    walls: [
      { x: 210, y: 0, w: 22, h: 220 },
      { x: 330, y: 140, w: 22, h: 220 },
    ],
    hazards: [{ x: 280, y: 70, r: 16 }],
  },
  {
    id: 2,
    title: "Twin Coils",
    start: { x: 60, y: 300 },
    goal: { x: 480, y: 64, r: 22 },
    walls: [
      { x: 145, y: 100, w: 20, h: 260 },
      { x: 270, y: 0, w: 20, h: 250 },
      { x: 390, y: 110, w: 20, h: 250 },
    ],
    hazards: [
      { x: 210, y: 65, r: 17 },
      { x: 335, y: 295, r: 17 },
    ],
  },
  {
    id: 3,
    title: "Flux Spiral",
    start: { x: 70, y: 70 },
    goal: { x: 275, y: 180, r: 20 },
    walls: [
      { x: 140, y: 0, w: 20, h: 265 },
      { x: 140, y: 245, w: 270, h: 20 },
      { x: 390, y: 85, w: 20, h: 180 },
      { x: 220, y: 85, w: 190, h: 20 },
    ],
    hazards: [
      { x: 280, y: 315, r: 18 },
      { x: 470, y: 175, r: 18 },
    ],
  },
  {
    id: 4,
    title: "Repulsion Gauntlet",
    start: { x: 56, y: 180 },
    goal: { x: 486, y: 180, r: 20 },
    walls: [
      { x: 130, y: 80, w: 18, h: 200 },
      { x: 245, y: 0, w: 18, h: 145 },
      { x: 245, y: 215, w: 18, h: 145 },
      { x: 365, y: 80, w: 18, h: 200 },
    ],
    hazards: [
      { x: 190, y: 64, r: 16 },
      { x: 190, y: 296, r: 16 },
      { x: 306, y: 180, r: 18 },
    ],
  },
];

export function getMazeLevel(index: number): MazeLevel {
  if (index >= 0 && index < MAZE_LEVELS.length) {
    return MAZE_LEVELS[index];
  }
  const rng = randomStream(404 + index * 97);
  const wallCount = Math.min(6, 3 + Math.floor((index - MAZE_LEVELS.length) / 2));
  const walls: MazeWall[] = [];
  const hazards: MazeHazard[] = [];

  for (let i = 0; i < wallCount; i++) {
    const wx = Math.round(115 + ((MAZE_W - 210) * i) / Math.max(1, wallCount - 1));
    const fromTop = i % 2 === 0;
    const gapH = Math.max(76, 118 - index * 3);
    walls.push({
      x: wx,
      y: fromTop ? 0 : gapH,
      w: 18,
      h: fromTop ? MAZE_H - gapH : MAZE_H - gapH,
    });
    hazards.push({
      x: clamp(wx + (fromTop ? 44 : -42), 95, MAZE_W - 95),
      y: 65 + Math.round(rng() * (MAZE_H - 130)),
      r: 15,
    });
  }

  return {
    id: index + 1,
    title: `Flux Chamber #${index + 1}`,
    start: { x: 56, y: index % 2 === 0 ? 74 : 286 },
    goal: { x: MAZE_W - 56, y: index % 2 === 0 ? 286 : 74, r: 20 },
    walls,
    hazards,
  };
}

export interface MarbleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  magnetX: number;
  magnetY: number;
  polarity: "attract" | "repel";
  magnetActive: boolean;
  falls: number;
}

export function createMarbleForLevel(lvl: MazeLevel): MarbleState {
  return {
    x: lvl.start.x,
    y: lvl.start.y,
    vx: 0,
    vy: 0,
    magnetX: lvl.start.x + 80,
    magnetY: lvl.start.y,
    polarity: "attract",
    magnetActive: false,
    falls: 0,
  };
}

export function stepMagneticMarble(
  m: MarbleState,
  lvl: MazeLevel,
  dt: number
): "playing" | "hazard" | "goal" {
  const radius = 12;

  if (m.magnetActive) {
    const dx = m.magnetX - m.x;
    const dy = m.magnetY - m.y;
    const dist = Math.max(26, Math.hypot(dx, dy));
    if (dist < 260) {
      const sign = m.polarity === "attract" ? 1 : -1;
      const accel = (sign * 42000) / (dist * 0.85 + 28);
      m.vx += (dx / dist) * accel * dt;
      m.vy += (dy / dist) * accel * dt;
    }
  }

  // Rolling friction
  const drag = Math.pow(0.22, dt);
  m.vx *= drag;
  m.vy *= drag;
  m.vx = clamp(m.vx, -360, 360);
  m.vy = clamp(m.vy, -360, 360);

  m.x += m.vx * dt;
  m.y += m.vy * dt;

  // Arena bounds bounce
  if (m.x < radius) {
    m.x = radius;
    m.vx = Math.abs(m.vx) * 0.55;
  } else if (m.x > MAZE_W - radius) {
    m.x = MAZE_W - radius;
    m.vx = -Math.abs(m.vx) * 0.55;
  }
  if (m.y < radius) {
    m.y = radius;
    m.vy = Math.abs(m.vy) * 0.55;
  } else if (m.y > MAZE_H - radius) {
    m.y = MAZE_H - radius;
    m.vy = -Math.abs(m.vy) * 0.55;
  }

  // Wall circle vs AABB resolution
  for (const w of lvl.walls) {
    const cx = clamp(m.x, w.x, w.x + w.w);
    const cy = clamp(m.y, w.y, w.y + w.h);
    const dx = m.x - cx;
    const dy = m.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < radius && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      m.x = cx + nx * radius;
      m.y = cy + ny * radius;
      const dot = m.vx * nx + m.vy * ny;
      if (dot < 0) {
        m.vx -= 1.55 * dot * nx;
        m.vy -= 1.55 * dot * ny;
      }
    }
  }

  // Hazard pit check
  for (const h of lvl.hazards) {
    if (Math.hypot(m.x - h.x, m.y - h.y) < h.r + radius - 4) {
      m.x = lvl.start.x;
      m.y = lvl.start.y;
      m.vx = 0;
      m.vy = 0;
      m.falls += 1;
      return "hazard";
    }
  }

  if (Math.hypot(m.x - lvl.goal.x, m.y - lvl.goal.y) < lvl.goal.r + radius * 0.5) {
    return "goal";
  }

  return "playing";
}
