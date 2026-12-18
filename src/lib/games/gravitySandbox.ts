export const GS_W = 640;
export const GS_H = 420;
const G_CONST = 3200;

export interface GravityBody {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  radius: number;
  color: string;
  fixed?: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface GravityPreset {
  id: "solar" | "binary" | "mission";
  title: string;
  bodies: GravityBody[];
}

export function createGravityPreset(preset: GravityPreset["id"]): GravityBody[] {
  if (preset === "binary") {
    return [
      { id: 1, x: 250, y: 210, vx: 0, vy: -42, mass: 120, radius: 18, color: "#FBBF24", trail: [] },
      { id: 2, x: 390, y: 210, vx: 0, vy: 42, mass: 120, radius: 18, color: "#FB7185", trail: [] },
      { id: 3, x: 320, y: 78, vx: 98, vy: 0, mass: 4, radius: 7, color: "#38BDF8", trail: [] },
    ];
  }
  if (preset === "mission") {
    return [
      { id: 1, x: 320, y: 210, vx: 0, vy: 0, mass: 200, radius: 22, color: "#FBBF24", fixed: true, trail: [] },
    ];
  }
  // Solar Waltz
  return [
    { id: 1, x: 320, y: 210, vx: 0, vy: 0, mass: 220, radius: 22, color: "#FBBF24", fixed: true, trail: [] },
    { id: 2, x: 420, y: 210, vx: 0, vy: -84, mass: 6, radius: 8, color: "#38BDF8", trail: [] },
    { id: 3, x: 170, y: 210, vx: 0, vy: 68, mass: 9, radius: 10, color: "#BEF43E", trail: [] },
  ];
}

export function stepGravityBodies(bodies: GravityBody[], dt: number): GravityBody[] {
  const n = bodies.length;
  const ax = new Array<number>(n).fill(0);
  const ay = new Array<number>(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const bi = bodies[i];
      const bj = bodies[j];
      const dx = bj.x - bi.x;
      const dy = bj.y - bi.y;
      const distSq = dx * dx + dy * dy + 225; // softening avoids infinite slingshots
      const dist = Math.sqrt(distSq);
      const force = (G_CONST * bi.mass * bj.mass) / distSq;
      const fx = (force * dx) / dist;
      const fy = (force * dy) / dist;
      if (!bi.fixed) {
        ax[i] += fx / bi.mass;
        ay[i] += fy / bi.mass;
      }
      if (!bj.fixed) {
        ax[j] -= fx / bj.mass;
        ay[j] -= fy / bj.mass;
      }
    }
  }

  const next: GravityBody[] = [];
  for (let i = 0; i < n; i++) {
    const b = bodies[i];
    if (b.fixed) {
      next.push(b);
      continue;
    }
    const nvx = b.vx + ax[i] * dt;
    const nvy = b.vy + ay[i] * dt;
    const nx = b.x + nvx * dt;
    const ny = b.y + nvy * dt;

    // Discard bodies that plunge into fixed stars or leave outer boundary far away
    const hitFixed = bodies.some(
      (other, j) =>
        j !== i && other.fixed && Math.hypot(nx - other.x, ny - other.y) < other.radius + b.radius - 2
    );
    if (hitFixed || nx < -180 || nx > GS_W + 180 || ny < -180 || ny > GS_H + 180) {
      continue;
    }

    const trail =
      b.trail.length === 0 ||
      Math.hypot(nx - b.trail[b.trail.length - 1].x, ny - b.trail[b.trail.length - 1].y) > 5
        ? [...b.trail.slice(-45), { x: nx, y: ny }]
        : b.trail;

    next.push({ ...b, x: nx, y: ny, vx: nvx, vy: nvy, trail });
  }

  return next;
}
