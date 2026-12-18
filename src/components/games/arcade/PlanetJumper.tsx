"use client";

import {
  createPlanetJumper,
  PJ_H,
  PJ_W,
  planetJumperInput,
  stepPlanetJumper,
  type PlanetJumperState,
} from "@/lib/games/planetJumper";
import { Console, type Arcade } from "./Console";
import { alien, dot, label, line, sky } from "./draw";
import { getShadowBlurScale } from "@/lib/performanceMode";

const game: Arcade<PlanetJumperState> = {
  slug: "planet-jumper",
  guide: "Orbit rotating planets and tap Space or the screen to launch tangent toward higher planets and stars!",
  practice: "Slow orbit",
  width: PJ_W,
  height: PJ_H,
  controls: [{ key: "Space", label: "Launch", color: "#BEF43E" }],
  create: createPlanetJumper,
  step: stepPlanetJumper,
  input: planetJumperInput,
  draw(c, s, reduced) {
    const blurScale = getShadowBlurScale();
    sky(c, PJ_W, PJ_H, "#060918", "#0d1633", "#18183a");
    for (let i = 0; i < 42; i++) {
      const sy = ((i * 89 - (reduced ? 0 : s.camY * 0.25)) % PJ_H + PJ_H) % PJ_H;
      dot(c, (i * 137) % PJ_W, sy, i % 3 === 0 ? 1.8 : 1, "#ffffffaa");
    }

    c.save();
    c.translate(0, -s.camY);

    for (const p of s.planets) {
      c.save();
      c.beginPath();
      c.arc(p.x, p.y, p.orbitRadius, 0, Math.PI * 2);
      c.strokeStyle = p.id === s.currentPlanetId ? "#bef43e66" : "#38bdf833";
      c.lineWidth = 2;
      c.setLineDash([5, 5]);
      c.stroke();
      c.restore();

      if (p.hasRing) {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(-0.35);
        c.beginPath();
        c.ellipse(0, 0, p.radius * 1.6, p.radius * 0.45, 0, 0, Math.PI * 2);
        c.strokeStyle = "#ffffff55";
        c.lineWidth = 3;
        c.stroke();
        c.restore();
      }

      c.shadowColor = p.color;
      c.shadowBlur = 18 * blurScale;
      dot(c, p.x, p.y, p.radius, p.color);
      c.shadowBlur = 0;
      dot(c, p.x - p.radius * 0.3, p.y - p.radius * 0.25, p.radius * 0.22, "#ffffff44");
    }

    for (const st of s.stars) {
      if (st.taken) continue;
      const starPulse = reduced ? 7 : 7 + Math.sin(s.time * 7 + st.x * 0.1) * 1.4;
      c.shadowColor = "#fbbf24";
      c.shadowBlur = reduced ? 0 : 12 * blurScale;
      dot(c, st.x, st.y, starPulse, "#fbbf24");
      c.shadowBlur = 0;
      dot(c, st.x, st.y, 3, "#fffbeb");
    }

    // Tangent launch aim indicator when orbiting a planet
    if (s.mode === "orbit") {
      const curr = s.planets.find((p) => p.id === s.currentPlanetId);
      if (curr) {
        const dir = curr.spinSpeed >= 0 ? 1 : -1;
        const tx = -Math.sin(s.angle) * dir;
        const ty = Math.cos(s.angle) * dir;
        line(
          c,
          [s.playerX, s.playerY, s.playerX + tx * 34, s.playerY + ty * 34],
          "#bef43eaa",
          2.5
        );
        dot(c, s.playerX + tx * 34, s.playerY + ty * 34, 3.5, "#bef43e");
      }
    } else if (!reduced) {
      // Short flight wake trail
      dot(c, s.playerX - s.vx * 0.025, s.playerY - s.vy * 0.025, 6, "#bef43e44");
      dot(c, s.playerX - s.vx * 0.05, s.playerY - s.vy * 0.05, 3.5, "#38bdf844");
    }

    c.save();
    c.translate(s.playerX, s.playerY);
    if (s.mode === "flight") {
      c.rotate(Math.atan2(s.vy, s.vx) + Math.PI / 2);
    }
    alien(c, 0, 0, 0.46);
    c.restore();

    c.restore();

    label(c, 74, 24, `Orbits: ${s.planetsLanded}`, 13, "#94a3b8");
  },
};

export function PlanetJumper() {
  return <Console game={game} />;
}
