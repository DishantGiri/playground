import { clamp, randomStream, run, type Point, type Run } from "./run";

export const JP_W = 600;
export const JP_H = 400;

export interface ScrapHazard {
  x: number;
  y: number;
  r: number;
  kind: "asteroid" | "laser";
  height?: number;
}

export interface FuelCell {
  x: number;
  y: number;
  taken: boolean;
}

export interface AlienJetpackState extends Run {
  rng: () => number;
  y: number;
  vy: number;
  thrusting: boolean;
  fuel: number;
  speed: number;
  distance: number;
  hazards: ScrapHazard[];
  cells: FuelCell[];
  spawnTimer: number;
}

export function createAlienJetpack(seed: number, practice = false): AlienJetpackState {
  const rng = randomStream(seed || 17);
  return {
    ...run(practice),
    rng,
    y: JP_H * 0.5,
    vy: 0,
    thrusting: false,
    fuel: 100,
    speed: practice ? 185 : 225,
    distance: 0,
    hazards: [],
    cells: [{ x: 460, y: JP_H * 0.45, taken: false }],
    spawnTimer: 0.7,
    status: "Hold Space or Pointer to fire jetpack",
  };
}

export function alienJetpackInput(
  s: AlienJetpackState,
  key: string,
  down: boolean,
  _p?: Point
) {
  if (key === "Space" || key === "drag" || key === "ArrowUp") {
    s.thrusting = down;
  }
}

export function stepAlienJetpack(s: AlienJetpackState, dt: number) {
  if (s.end) return;
  s.time += dt;
  const gravity = s.practice ? 430 : 540;
  const thrust = s.practice ? 960 : 1080;

  if (s.thrusting && s.fuel > 0) {
    s.vy -= thrust * dt;
    s.fuel = Math.max(0, s.fuel - (s.practice ? 14 : 22) * dt);
  } else {
    s.vy += gravity * dt;
    s.fuel = Math.min(100, s.fuel + (s.practice ? 11 : 6) * dt);
  }

  s.vy = clamp(s.vy, -320, 360);
  s.y += s.vy * dt;

  if (s.y < 20) {
    s.y = 20;
    s.vy = 0;
  }
  if (s.y > JP_H - 22) {
    s.end = "Hull impact on lower scrap floor!";
    s.cue = "bad";
    return;
  }

  s.speed = (s.practice ? 185 : 225) + Math.min(180, s.time * 4.5);
  s.distance += s.speed * dt;
  const distScore = Math.floor(s.distance / 28);
  if (distScore > s.score) {
    s.score = distScore;
  }

  s.spawnTimer -= dt;
  if (s.spawnTimer <= 0) {
    s.spawnTimer = Math.max(0.55, 1.15 - s.time * 0.012);
    if (s.rng() > 0.35) {
      s.hazards.push({
        x: JP_W + 30,
        y: 52 + s.rng() * (JP_H - 104),
        r: 18 + s.rng() * 14,
        kind: "asteroid",
      });
    } else {
      const h = 75 + s.rng() * 55;
      s.hazards.push({
        x: JP_W + 30,
        y: 35 + s.rng() * (JP_H - h - 70),
        r: 10,
        height: h,
        kind: "laser",
      });
    }
    if (s.rng() > 0.3) {
      s.cells.push({
        x: JP_W + 90,
        y: 55 + s.rng() * (JP_H - 110),
        taken: false,
      });
    }
  }

  const playerX = 110;
  for (const h of s.hazards) {
    h.x -= s.speed * dt;
    if (h.kind === "asteroid") {
      if (Math.hypot(playerX - h.x, s.y - h.y) < h.r + 14) {
        s.end = "Struck a drifting scrap asteroid!";
        s.cue = "bad";
        return;
      }
    } else if (
      Math.abs(playerX - h.x) < 18 &&
      s.y + 13 > h.y &&
      s.y - 13 < h.y + (h.height ?? 80)
    ) {
      s.end = "Tripped an orbital laser gate!";
      s.cue = "bad";
      return;
    }
  }

  for (const c of s.cells) {
    c.x -= s.speed * dt;
    if (!c.taken && Math.hypot(playerX - c.x, s.y - c.y) < 25) {
      c.taken = true;
      s.fuel = Math.min(100, s.fuel + 35);
      s.score += 15;
      s.cue = "good";
      s.status = "Battery +35% fuel & +15 pts";
    }
  }

  s.hazards = s.hazards.filter((h) => h.x > -60);
  s.cells = s.cells.filter((c) => !c.taken && c.x > -40);
}
