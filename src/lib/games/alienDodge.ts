import { randomStream, type Run } from "./run";

export interface DodgeHazard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: "rock" | "gem" | "shield";
}

export interface LaserSweep {
  y: number;
  warn: number;
  active: number;
}

export interface AlienDodgeState extends Run {
  rng: () => number;
  px: number;
  py: number;
  targetX: number;
  targetY: number;
  keys: { up: boolean; down: boolean; left: boolean; right: boolean };
  lives: number;
  invuln: number;
  shield: boolean;
  elapsed: number;
  spawnTimer: number;
  laserTimer: number;
  wave: number;
  gems: number;
  hazards: DodgeHazard[];
  laser: LaserSweep | null;
  nextId: number;
}

export const DODGE_W = 540;
export const DODGE_H = 400;

export function createAlienDodge(seed: number, practice = false): AlienDodgeState {
  return {
    time: 0,
    score: 0,
    status: practice ? "Practice · Gentle Wave" : "Wave 1 · 3 Lives",
    practice,
    end: "",
    won: false,
    rng: randomStream(seed),
    px: DODGE_W / 2,
    py: DODGE_H * 0.72,
    targetX: DODGE_W / 2,
    targetY: DODGE_H * 0.72,
    keys: { up: false, down: false, left: false, right: false },
    lives: 3,
    invuln: 0.6,
    shield: false,
    elapsed: 0,
    spawnTimer: 0.45,
    laserTimer: 9,
    wave: 1,
    gems: 0,
    hazards: [],
    laser: null,
    nextId: 1,
  };
}

export function alienDodgeInput(
  s: AlienDodgeState,
  key: string,
  down: boolean,
  p?: { x: number; y: number }
) {
  if (key === "ArrowUp" || key === "KeyW") s.keys.up = down;
  if (key === "ArrowDown" || key === "KeyS") s.keys.down = down;
  if (key === "ArrowLeft" || key === "KeyA") s.keys.left = down;
  if (key === "ArrowRight" || key === "KeyD") s.keys.right = down;
  if ((key === "drag" || key === "move") && p) {
    s.px = Math.max(24, Math.min(DODGE_W - 24, p.x));
    s.py = Math.max(24, Math.min(DODGE_H - 24, p.y));
  }
}

export function stepAlienDodge(s: AlienDodgeState, dt: number) {
  if (s.end) return;

  s.elapsed += dt;
  s.time = s.elapsed;
  if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

  const nextWave = 1 + Math.floor(s.elapsed / 14);
  if (nextWave !== s.wave) {
    s.wave = nextWave;
    s.cue = "good";
  }

  // Smooth keyboard movement
  const speed = 290;
  const dx = (s.keys.right ? 1 : 0) - (s.keys.left ? 1 : 0);
  const dy = (s.keys.down ? 1 : 0) - (s.keys.up ? 1 : 0);
  if (dx !== 0 || dy !== 0) {
    const mag = Math.hypot(dx, dy);
    s.px = Math.max(24, Math.min(DODGE_W - 24, s.px + (dx / mag) * speed * dt));
    s.py = Math.max(24, Math.min(DODGE_H - 24, s.py + (dy / mag) * speed * dt));
  }

  const pace = s.practice ? 0.72 : Math.min(1.85, 1 + (s.wave - 1) * 0.14);
  s.spawnTimer -= dt * pace;
  if (s.spawnTimer <= 0) {
    s.spawnTimer = 0.56;
    const roll = s.rng();
    const kind: DodgeHazard["kind"] =
      roll < 0.22 ? "gem" : roll < 0.27 && !s.shield ? "shield" : "rock";
    const edgeX = 24 + s.rng() * (DODGE_W - 48);
    const vy = (kind === "gem" ? 135 : 155 + s.rng() * 110) * pace;
    const vx = (s.rng() - 0.5) * 90 * pace;
    s.hazards.push({
      id: s.nextId++,
      x: edgeX,
      y: -24,
      vx,
      vy,
      r: kind === "gem" ? 11 : kind === "shield" ? 12 : 14 + s.rng() * 10,
      kind,
    });
  }

  // Telegraphed horizontal laser sweep starting Wave 2
  if (s.wave >= 2 && !s.laser) {
    s.laserTimer -= dt;
    if (s.laserTimer <= 0) {
      s.laserTimer = Math.max(5.5, 9 - s.wave * 0.45);
      s.laser = {
        y: 65 + s.rng() * (DODGE_H - 130),
        warn: s.practice ? 1.5 : 1.15,
        active: 0.42,
      };
    }
  } else if (s.laser) {
    if (s.laser.warn > 0) {
      s.laser.warn -= dt;
    } else if (s.laser.active > 0) {
      s.laser.active -= dt;
      if (Math.abs(s.py - s.laser.y) < 22 && s.invuln <= 0) {
        if (s.shield) {
          s.shield = false;
          s.invuln = 1.2;
          s.cue = "bad";
        } else {
          s.lives--;
          s.invuln = 1.4;
          s.cue = "bad";
          if (s.lives <= 0) {
            s.end = `Wave ${s.wave} · Collected ${s.gems} cosmic gems`;
            return;
          }
        }
      }
    } else {
      s.laser = null;
    }
  }

  // Update hazards & check circle collisions
  const remaining: DodgeHazard[] = [];
  for (const h of s.hazards) {
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    if (h.y > DODGE_H + 36 || h.x < -36 || h.x > DODGE_W + 36) continue;

    const dist = Math.hypot(h.x - s.px, h.y - s.py);
    if (dist < h.r + 17) {
      if (h.kind === "gem") {
        s.gems++;
        s.cue = "good";
        continue;
      }
      if (h.kind === "shield") {
        s.shield = true;
        s.cue = "good";
        continue;
      }
      if (s.invuln <= 0) {
        if (s.shield) {
          s.shield = false;
          s.invuln = 1.2;
          s.cue = "bad";
        } else {
          s.lives--;
          s.invuln = 1.4;
          s.cue = "bad";
          if (s.lives <= 0) {
            s.end = `Wave ${s.wave} · Collected ${s.gems} cosmic gems`;
            return;
          }
        }
      }
      continue;
    }
    remaining.push(h);
  }
  s.hazards = remaining;

  s.score = Math.floor(s.elapsed * 4) + s.gems * 15;
  s.status = `Wave ${s.wave} · ${s.lives} ${s.lives === 1 ? "life" : "lives"}${s.shield ? " · Shield" : ""}`;
}
