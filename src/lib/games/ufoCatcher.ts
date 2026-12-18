import { clamp, randomStream, run, type Point, type Run } from "./run";

export const UFO_W = 600;
export const UFO_H = 420;

export type CargoKind = "orb" | "crate" | "bomb";

export interface SpaceCargo {
  id: number;
  x: number;
  y: number;
  vx: number;
  kind: CargoKind;
  grabbed: boolean;
}

export interface UfoCatcherState extends Run {
  rng: () => number;
  ufoX: number;
  ufoY: number;
  moveDir: -1 | 0 | 1;
  beamOn: boolean;
  carriedId: number | null;
  cargo: SpaceCargo[];
  nextId: number;
  timeLeft: number;
  spawnTimer: number;
  sortedCount: number;
}

export function createUfoCatcher(seed: number, practice = false): UfoCatcherState {
  const rng = randomStream(seed || 29);
  const s: UfoCatcherState = {
    ...run(practice),
    rng,
    ufoX: UFO_W / 2,
    ufoY: 74,
    moveDir: 0,
    beamOn: false,
    carriedId: null,
    cargo: [],
    nextId: 1,
    timeLeft: practice ? 90 : 60,
    spawnTimer: 0.4,
    sortedCount: 0,
    status: "Sort Blue Orbs LEFT · Lime Crates RIGHT · Avoid Bombs!",
  };
  for (let i = 0; i < 4; i++) {
    s.cargo.push({
      id: s.nextId++,
      x: 140 + i * 95,
      y: 230 + (i % 2) * 55,
      vx: i % 2 === 0 ? 34 : -34,
      kind: i % 2 === 0 ? "orb" : "crate",
      grabbed: false,
    });
  }
  return s;
}

export function ufoCatcherInput(s: UfoCatcherState, key: string, down: boolean, p?: Point) {
  if (key === "ArrowLeft" || key === "KeyA") {
    s.moveDir = down ? -1 : s.moveDir === -1 ? 0 : s.moveDir;
  } else if (key === "ArrowRight" || key === "KeyD") {
    s.moveDir = down ? 1 : s.moveDir === 1 ? 0 : s.moveDir;
  } else if (key === "Space") {
    s.beamOn = down;
    if (!down && s.carriedId !== null) {
      releaseCarried(s);
    }
  } else if (key === "drag" && p) {
    s.ufoX = clamp(p.x, 55, UFO_W - 55);
    s.beamOn = down;
    if (!down && s.carriedId !== null) {
      releaseCarried(s);
    }
  } else if (key === "move" && down && p) {
    s.ufoX = clamp(p.x, 55, UFO_W - 55);
  }
}

function releaseCarried(s: UfoCatcherState) {
  const item = s.cargo.find((c) => c.id === s.carriedId);
  s.carriedId = null;
  if (!item) return;
  item.grabbed = false;

  // Check matching bin drop zones (left bin x < 130, right bin x > UFO_W - 130)
  const inLeft = item.x < 140;
  const inRight = item.x > UFO_W - 140;
  if ((inLeft && item.kind === "orb") || (inRight && item.kind === "crate")) {
    s.score += 25;
    s.sortedCount += 1;
    s.cue = "good";
    s.status = `Sorted ${item.kind}! +25 pts`;
    s.cargo = s.cargo.filter((c) => c.id !== item.id);
  } else if (inLeft || inRight) {
    s.score = Math.max(0, s.score - 10);
    s.cue = "bad";
    s.status = "Wrong bin (-10)!";
    s.cargo = s.cargo.filter((c) => c.id !== item.id);
  }
}

export function stepUfoCatcher(s: UfoCatcherState, dt: number) {
  if (s.end) return;
  s.time += dt;
  s.timeLeft = Math.max(0, s.timeLeft - dt);
  if (s.timeLeft <= 0) {
    s.won = s.score >= 100;
    s.end = `Shift over! Sorted ${s.sortedCount} cargo items for ${s.score} pts.`;
    return;
  }

  s.ufoX = clamp(s.ufoX + s.moveDir * 280 * dt, 55, UFO_W - 55);

  s.spawnTimer -= dt;
  if (s.spawnTimer <= 0 && s.cargo.length < 7) {
    s.spawnTimer = 1.65;
    const roll = s.rng();
    const kind: CargoKind = roll < 0.42 ? "orb" : roll < 0.84 ? "crate" : "bomb";
    const fromLeft = s.rng() > 0.5;
    s.cargo.push({
      id: s.nextId++,
      x: fromLeft ? 130 : UFO_W - 130,
      y: 205 + s.rng() * 140,
      vx: (fromLeft ? 1 : -1) * (32 + s.rng() * 35),
      kind,
      grabbed: false,
    });
  }

  for (const c of s.cargo) {
    if (c.grabbed) {
      c.x = s.ufoX;
      c.y += (s.ufoY + 62 - c.y) * Math.min(1, dt * 8);
      continue;
    }
    c.x += c.vx * dt;
    if (c.x < 125 || c.x > UFO_W - 125) {
      c.vx = -c.vx;
      c.x = clamp(c.x, 125, UFO_W - 125);
    }

    if (s.beamOn && s.carriedId === null && Math.abs(c.x - s.ufoX) < 34 && c.y > s.ufoY + 25) {
      if (c.kind === "bomb") {
        s.score = Math.max(0, s.score - 20);
        s.cue = "bad";
        s.status = "Tractor hit a bomb! -20 pts";
        c.x = -999;
      } else {
        c.grabbed = true;
        s.carriedId = c.id;
        s.cue = "jump";
        s.status = c.kind === "orb" ? "Drop Left (Blue Bin)" : "Drop Right (Lime Bin)";
      }
    }
  }

  s.cargo = s.cargo.filter((c) => c.x > -100);
}
