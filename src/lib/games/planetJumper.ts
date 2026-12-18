import { randomStream, run, type Point, type Run } from "./run";

export const PJ_W = 600;
export const PJ_H = 440;

export interface PlanetNode {
  id: number;
  x: number;
  y: number;
  radius: number;
  orbitRadius: number;
  color: string;
  spinSpeed: number;
  hasRing: boolean;
}

export interface StarOrb {
  id: number;
  x: number;
  y: number;
  taken: boolean;
}

export interface PlanetJumperState extends Run {
  rng: () => number;
  mode: "orbit" | "flight";
  planets: PlanetNode[];
  stars: StarOrb[];
  currentPlanetId: number;
  angle: number;
  playerX: number;
  playerY: number;
  vx: number;
  vy: number;
  camY: number;
  planetsLanded: number;
  nextId: number;
}

const PLANET_COLORS = ["#38BDF8", "#A78BFA", "#FB7185", "#4ADE80", "#FBBF24", "#818CF8"];

function spawnAbove(s: PlanetJumperState) {
  let highest = Math.min(...s.planets.map((p) => p.y));
  while (highest > s.camY - 360) {
    const gapY = 128 + s.rng() * 48;
    const ny = highest - gapY;
    const nx = 110 + s.rng() * (PJ_W - 220);
    const radius = 24 + s.rng() * 14;
    const id = s.nextId++;
    const prev = s.planets[s.planets.length - 1];
    s.planets.push({
      id,
      x: nx,
      y: ny,
      radius,
      orbitRadius: radius + 24,
      color: PLANET_COLORS[id % PLANET_COLORS.length],
      spinSpeed: (s.rng() > 0.5 ? 1 : -1) * ((s.practice ? 1.85 : 2.35) + Math.min(1.8, s.planetsLanded * 0.06)),
      hasRing: s.rng() > 0.65,
    });
    if (prev && s.rng() > 0.25) {
      s.stars.push({
        id,
        x: (prev.x + nx) / 2 + (s.rng() - 0.5) * 40,
        y: (prev.y + ny) / 2,
        taken: false,
      });
    }
    highest = ny;
  }
  s.planets = s.planets.filter((p) => p.y < s.camY + PJ_H + 140);
  s.stars = s.stars.filter((st) => st.y < s.camY + PJ_H + 100 && !st.taken);
}

export function createPlanetJumper(seed: number, practice = false): PlanetJumperState {
  const rng = randomStream(seed || 7);
  const first: PlanetNode = {
    id: 1,
    x: PJ_W / 2,
    y: 320,
    radius: 30,
    orbitRadius: 56,
    color: "#BEF43E",
    spinSpeed: practice ? 1.9 : 2.4,
    hasRing: false,
  };
  const state: PlanetJumperState = {
    ...run(practice),
    rng,
    mode: "orbit",
    planets: [first],
    stars: [],
    currentPlanetId: 1,
    angle: -Math.PI / 2,
    playerX: first.x,
    playerY: first.y - first.orbitRadius,
    vx: 0,
    vy: 0,
    camY: 0,
    planetsLanded: 0,
    nextId: 2,
    status: "Time tangent launch to next planet",
  };
  spawnAbove(state);
  return state;
}

export function planetJumperInput(
  s: PlanetJumperState,
  key: string,
  down: boolean,
  _p?: Point
) {
  if (!down || s.end) return;
  if (key === "Space" || key === "drag" || key === "ArrowUp") {
    if (s.mode !== "orbit") return;
    const p = s.planets.find((pl) => pl.id === s.currentPlanetId);
    if (!p) return;
    // Launch tangent to circular orbit
    const dir = p.spinSpeed >= 0 ? 1 : -1;
    const tx = -Math.sin(s.angle) * dir;
    const ty = Math.cos(s.angle) * dir;
    const speed = s.practice ? 290 : 340;
    s.vx = tx * speed;
    s.vy = ty * speed;
    s.mode = "flight";
    s.cue = "jump";
    s.status = "In orbital transfer!";
  }
}

export function stepPlanetJumper(s: PlanetJumperState, dt: number) {
  if (s.end) return;
  s.time += dt;

  if (s.mode === "orbit") {
    const p = s.planets.find((pl) => pl.id === s.currentPlanetId);
    if (!p) {
      s.end = "Lost orbital lock.";
      return;
    }
    s.angle += p.spinSpeed * dt;
    s.playerX = p.x + Math.cos(s.angle) * p.orbitRadius;
    s.playerY = p.y + Math.sin(s.angle) * p.orbitRadius;
    const targetCam = Math.min(s.camY, p.y - 310);
    s.camY += (targetCam - s.camY) * Math.min(1, dt * 5);
    return;
  }

  s.playerX += s.vx * dt;
  s.playerY += s.vy * dt;

  // Star collection
  for (const star of s.stars) {
    if (!star.taken && Math.hypot(s.playerX - star.x, s.playerY - star.y) <= 22) {
      star.taken = true;
      s.score += 15;
      s.cue = "good";
      s.status = "Star crystal +15!";
    }
  }

  // Capture check on other planets
  for (const p of s.planets) {
    if (p.id === s.currentPlanetId) continue;
    const dist = Math.hypot(s.playerX - p.x, s.playerY - p.y);
    if (dist <= p.orbitRadius + 10) {
      s.currentPlanetId = p.id;
      s.mode = "orbit";
      s.angle = Math.atan2(s.playerY - p.y, s.playerX - p.x);
      s.planetsLanded += 1;
      s.score += 20;
      s.cue = "good";
      s.status = `Orbit #${s.planetsLanded} locked!`;
      spawnAbove(s);
      return;
    }
  }

  // Out of sector bounds
  if (
    s.playerX < -30 ||
    s.playerX > PJ_W + 30 ||
    s.playerY < s.camY - 90 ||
    s.playerY > s.camY + PJ_H + 50
  ) {
    s.end = `Drifted into deep space after ${s.planetsLanded} planets!`;
    s.cue = "bad";
  }
}
