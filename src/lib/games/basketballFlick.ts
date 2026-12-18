import { clamp, randomStream } from "./run";

export const BF_W = 640;
export const BF_H = 400;

export interface BasketballState {
  shot: number;
  maxShots: number;
  score: number;
  streak: number;
  swishes: number;
  hoopX: number;
  hoopY: number;
  wind: number;
  ballX: number;
  ballY: number;
  vx: number;
  vy: number;
  inFlight: boolean;
  hitRim: boolean;
  scoredThisShot: boolean;
  lastOutcome: string;
  done: boolean;
  rngSeed: number;
}

export function createBasketballState(seed = 13): BasketballState {
  const rng = randomStream(seed);
  return {
    shot: 1,
    maxShots: 10,
    score: 0,
    streak: 0,
    swishes: 0,
    hoopX: 480,
    hoopY: 165,
    wind: (rng() - 0.5) * 40,
    ballX: 110,
    ballY: 300,
    vx: 0,
    vy: 0,
    inFlight: false,
    hitRim: false,
    scoredThisShot: false,
    lastOutcome: "Drag flick or Arrow keys + Space to shoot!",
    done: false,
    rngSeed: seed,
  };
}

export function launchBasketball(s: BasketballState, angleDeg: number, powerPct: number) {
  if (s.inFlight || s.done) return;
  const rad = (clamp(angleDeg, 22, 78) * Math.PI) / 180;
  const spd = 430 + clamp(powerPct, 20, 100) * 5.2;
  s.vx = Math.cos(rad) * spd;
  s.vy = -Math.sin(rad) * spd;
  s.inFlight = true;
  s.hitRim = false;
  s.scoredThisShot = false;
}

function advanceShot(s: BasketballState, outcome: string) {
  s.lastOutcome = outcome;
  s.inFlight = false;
  s.ballX = 110;
  s.ballY = 300;
  s.vx = 0;
  s.vy = 0;
  if (s.shot >= s.maxShots) {
    s.done = true;
  } else {
    s.shot += 1;
    const rng = randomStream(s.rngSeed + s.shot * 19);
    s.wind = s.shot >= 3 ? Math.round((rng() - 0.5) * 70) : 0;
    s.hoopY = s.shot >= 5 ? 140 + Math.round(rng() * 55) : 165;
  }
}

export function stepBasketball(s: BasketballState, dt: number, elapsedSec: number) {
  if (s.done) return;

  // Gentle oscillating backboard on later shots
  if (!s.inFlight && s.shot >= 5) {
    s.hoopX = 465 + Math.sin(elapsedSec * 1.4) * 38;
  }

  if (!s.inFlight) return;

  const prevY = s.ballY;
  s.vx += s.wind * 0.45 * dt;
  s.vy += 640 * dt;
  s.ballX += s.vx * dt;
  s.ballY += s.vy * dt;

  // Backboard collision (vertical board to the right of rim)
  const boardX = s.hoopX + 28;
  if (s.ballX + 13 >= boardX && s.ballX - 13 <= boardX + 8 && s.ballY >= s.hoopY - 58 && s.ballY <= s.hoopY + 8) {
    s.ballX = boardX - 14;
    s.vx = -Math.abs(s.vx) * 0.65;
    s.hitRim = true;
  }

  // Front & back rim pegs
  for (const rimX of [s.hoopX - 24, s.hoopX + 24]) {
    const dx = s.ballX - rimX;
    const dy = s.ballY - s.hoopY;
    const dist = Math.hypot(dx, dy);
    if (dist < 17 && dist > 0.01) {
      s.hitRim = true;
      const nx = dx / dist;
      const ny = dy / dist;
      s.ballX = rimX + nx * 17;
      s.ballY = s.hoopY + ny * 17;
      const dot = s.vx * nx + s.vy * ny;
      if (dot < 0) {
        s.vx = (s.vx - 1.75 * dot * nx) * 0.72;
        s.vy = (s.vy - 1.75 * dot * ny) * 0.72;
      }
    }
  }

  // Hoop capture (ball passes downward through hoop plane)
  if (
    !s.scoredThisShot &&
    s.vy > 0 &&
    prevY <= s.hoopY &&
    s.ballY >= s.hoopY &&
    Math.abs(s.ballX - s.hoopX) < 19
  ) {
    s.scoredThisShot = true;
    s.streak += 1;
    const base = s.hitRim ? 2 : 3;
    const pts = base + Math.min(3, s.streak - 1);
    s.score += pts;
    if (!s.hitRim) s.swishes += 1;
    advanceShot(s, s.hitRim ? `Bucket! +${pts} pts` : `SWISH! +${pts} pts`);
    return;
  }

  if (s.ballY > BF_H - 20 || s.ballX > BF_W + 30 || s.ballX < -30) {
    s.streak = 0;
    advanceShot(s, "Brick! 0 pts");
  }
}
