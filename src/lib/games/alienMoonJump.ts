import { clamp, randomStream, run, type Point, type Run } from "./run";

export const MJ_W = 540;
export const MJ_H = 440;

export interface MoonLedge {
  id: number;
  x: number;
  y: number;
  w: number;
  vx: number;
  crystal?: boolean;
  crystalTaken?: boolean;
}

export interface AlienMoonJumpState extends Run {
  rng: () => number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  moveDir: -1 | 0 | 1;
  charging: boolean;
  charge: number;
  grounded: boolean;
  camY: number;
  maxAltitude: number;
  ledges: MoonLedge[];
  nextId: number;
}

function generateLedges(s: AlienMoonJumpState) {
  let minY = Math.min(...s.ledges.map((l) => l.y));
  while (minY > s.camY - 300) {
    const ny = minY - (66 + s.rng() * 34);
    const w = 84 + s.rng() * 36;
    const x = 24 + s.rng() * (MJ_W - w - 48);
    s.ledges.push({
      id: s.nextId++,
      x,
      y: ny,
      w,
      vx: s.rng() > 0.55 ? (s.rng() > 0.5 ? 55 : -55) : 0,
      crystal: s.rng() > 0.45,
      crystalTaken: false,
    });
    minY = ny;
  }
  s.ledges = s.ledges.filter((l) => l.y < s.camY + MJ_H + 80);
}

export function createAlienMoonJump(seed: number, practice = false): AlienMoonJumpState {
  const rng = randomStream(seed || 41);
  const s: AlienMoonJumpState = {
    ...run(practice),
    rng,
    x: MJ_W / 2,
    y: 370,
    vx: 0,
    vy: 0,
    moveDir: 0,
    charging: false,
    charge: 0,
    grounded: true,
    camY: 0,
    maxAltitude: 0,
    ledges: [
      { id: 1, x: 40, y: 382, w: MJ_W - 80, vx: 0, crystal: false, crystalTaken: false },
    ],
    nextId: 2,
    status: "Hold Space/Click to charge jump · ←/→ to steer",
  };
  generateLedges(s);
  return s;
}

export function alienMoonJumpInput(s: AlienMoonJumpState, key: string, down: boolean, p?: Point) {
  if (key === "ArrowLeft" || key === "KeyA") {
    s.moveDir = down ? -1 : s.moveDir === -1 ? 0 : s.moveDir;
  } else if (key === "ArrowRight" || key === "KeyD") {
    s.moveDir = down ? 1 : s.moveDir === 1 ? 0 : s.moveDir;
  } else if (key === "Space" || key === "drag" || key === "ArrowUp") {
    if (down && s.grounded) {
      s.charging = true;
    } else if (!down && s.charging) {
      s.charging = false;
      if (s.grounded) {
        const power = 280 + s.charge * 310;
        s.vy = -power;
        s.grounded = false;
        s.charge = 0;
        s.cue = "jump";
      }
    }
    if (key === "drag" && p) {
      s.vx = clamp((p.x - s.x) * 2.5, -220, 220);
    }
  } else if (key === "move" && down && p) {
    s.moveDir = p.x < s.x - 16 ? -1 : p.x > s.x + 16 ? 1 : 0;
  }
}

export function stepAlienMoonJump(s: AlienMoonJumpState, dt: number) {
  if (s.end) return;
  s.time += dt;

  if (s.charging && s.grounded) {
    s.charge = Math.min(1, s.charge + dt * 1.45);
  }

  for (const l of s.ledges) {
    if (l.vx !== 0) {
      l.x += l.vx * dt;
      if (l.x < 12 || l.x + l.w > MJ_W - 12) {
        l.vx = -l.vx;
        l.x = clamp(l.x, 12, MJ_W - 12 - l.w);
      }
    }
  }

  // Horizontal air steer
  if (s.moveDir !== 0) {
    s.vx = s.moveDir * 210;
  } else {
    s.vx *= Math.pow(0.05, dt);
  }
  s.x += s.vx * dt;
  if (s.x < 14) s.x = MJ_W - 14;
  if (s.x > MJ_W - 14) s.x = 14;

  const prevY = s.y;
  const gravity = s.practice ? 370 : 460;
  if (!s.grounded) {
    s.vy += gravity * dt;
    s.y += s.vy * dt;
  } else {
    // Check still standing on ledge
    const onLedge = s.ledges.find(
      (l) => Math.abs(l.y - s.y) < 8 && s.x >= l.x - 10 && s.x <= l.x + l.w + 10
    );
    if (!onLedge) {
      s.grounded = false;
    } else {
      s.x += onLedge.vx * dt;
    }
  }

  // Landing on falling downward
  if (s.vy > 0) {
    for (const l of s.ledges) {
      if (prevY <= l.y + 4 && s.y >= l.y && s.x >= l.x - 10 && s.x <= l.x + l.w + 10) {
        s.y = l.y;
        s.vy = 0;
        s.grounded = true;
        break;
      }
    }
  }

  // Collect moon crystals
  for (const l of s.ledges) {
    if (l.crystal && !l.crystalTaken) {
      const cx = l.x + l.w / 2;
      const cy = l.y - 22;
      if (Math.hypot(s.x - cx, s.y - 14 - cy) < 26) {
        l.crystalTaken = true;
        s.score += 20;
        s.cue = "good";
        s.status = "Moon Crystal +20!";
      }
    }
  }

  const alt = Math.max(0, Math.round((382 - s.y) / 10));
  if (alt > s.maxAltitude) {
    s.score += alt - s.maxAltitude;
    s.maxAltitude = alt;
  }

  const desiredCam = Math.min(s.camY, s.y - 240);
  s.camY += (desiredCam - s.camY) * Math.min(1, dt * 6);
  generateLedges(s);

  if (s.y > s.camY + MJ_H + 30) {
    s.end = `Fell out of lunar orbit at ${s.maxAltitude}m (${s.score} pts)!`;
    s.cue = "bad";
  }
}
