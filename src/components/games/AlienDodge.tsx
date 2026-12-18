"use client";

import {
  alienDodgeInput,
  createAlienDodge,
  DODGE_H,
  DODGE_W,
  stepAlienDodge,
  type AlienDodgeState,
} from "@/lib/games/alienDodge";
import { Console, type Arcade } from "./arcade/Console";
import { alien, box, dot, line, sky } from "./arcade/draw";

const prevPxMap = new WeakMap<CanvasRenderingContext2D, number>();

const game: Arcade<AlienDodgeState> = {
  slug: "alien-dodge",
  guide: "Move with Arrow keys, WASD, or drag anywhere to dodge meteor storms & laser sweeps while collecting gems.",
  practice: "Gentle practice",
  width: DODGE_W,
  height: DODGE_H,
  controls: [
    { key: "ArrowLeft", label: "← Left", color: "#38BDF8" },
    { key: "ArrowRight", label: "→ Right", color: "#38BDF8" },
    { key: "ArrowUp", label: "↑ Up", color: "#BEF43E" },
    { key: "ArrowDown", label: "↓ Down", color: "#BEF43E" },
  ],
  create: createAlienDodge,
  input: alienDodgeInput,
  step: stepAlienDodge,
  draw(c, s, reduced) {
    sky(c, DODGE_W, DODGE_H, "#050814", "#0C142B", "#161B38");
    for (let i = 0; i < 42; i++) {
      const sy = reduced ? (i * 53) % DODGE_H : (i * 53 + s.elapsed * (18 + (i % 4) * 8)) % DODGE_H;
      dot(c, (i * 97) % DODGE_W, sy, i % 3 === 0 ? 1.8 : 1, "#ffffff88");
    }

    // Telegraphed or firing laser sweep with edge markers
    if (s.laser) {
      if (s.laser.warn > 0) {
        c.strokeStyle = "#F43F5E99";
        c.setLineDash([10, 8]);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, s.laser.y);
        c.lineTo(DODGE_W, s.laser.y);
        c.stroke();
        c.setLineDash([]);
        dot(c, 12, s.laser.y, 5, "#FB7185");
        dot(c, DODGE_W - 12, s.laser.y, 5, "#FB7185");
      } else {
        box(c, 0, s.laser.y - 10, DODGE_W, 20, "#F43F5E");
        box(c, 0, s.laser.y - 3, DODGE_W, 6, "#FFE4E6");
      }
    }

    // Edge markers for hazards near top/side edges + projectiles
    for (const h of s.hazards) {
      if (h.kind === "rock" && h.y < 0) {
        dot(c, Math.max(12, Math.min(DODGE_W - 12, h.x)), 10, 4, "#F87171");
        continue;
      }

      if (h.kind === "gem") {
        const pulse = reduced ? 1 : 1 + 0.14 * Math.sin(s.elapsed * 8 + h.x * 0.05);
        c.save();
        c.translate(h.x, h.y);
        c.rotate(reduced ? Math.PI / 4 : Math.PI / 4 + s.elapsed * 2.2);
        c.scale(pulse, pulse);
        box(c, -7, -7, 14, 14, "#BEF43E", 3);
        c.restore();
      } else if (h.kind === "shield") {
        const auraR = reduced ? 10 : 10 + Math.sin(s.elapsed * 6) * 2;
        dot(c, h.x, h.y, auraR + 2, "#38BDF844");
        c.strokeStyle = "#38BDF8";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(h.x, h.y, auraR, 0, Math.PI * 2);
        c.stroke();
      } else {
        if (!reduced) {
          line(c, [h.x, h.y, h.x - h.vx * 0.05, h.y - h.vy * 0.05], "#64748B55", Math.max(2, h.r * 0.55));
        }
        dot(c, h.x, h.y, h.r, "#475569");
        dot(c, h.x - h.r * 0.25, h.y - h.r * 0.25, h.r * 0.35, "#64748B");
        line(c, [h.x - h.r * 0.5, h.y + h.r * 0.3, h.x + h.r * 0.4, h.y + h.r * 0.4], "#1E293B", 2);
      }
    }

    const prevPx = prevPxMap.get(c) ?? s.px;
    const bank = reduced ? 0 : Math.max(-0.24, Math.min(0.24, (s.px - prevPx) * 0.06));
    prevPxMap.set(c, s.px);

    // Alien Thruster Exhaust Trail
    if (!reduced && !s.end) {
      const flameLen = 10 + Math.abs(Math.sin(s.elapsed * 22)) * 8;
      dot(c, s.px, s.py + 18, 4.5, "#38BDF888");
      line(c, [s.px, s.py + 15, s.px, s.py + 15 + flameLen], "#BEF43E", 3.5);
    }

    // Alien Player with bank tilt
    if (s.invuln <= 0 || Math.floor(s.elapsed * 14) % 2 === 0) {
      if (s.shield) {
        c.strokeStyle = "#38BDF8";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(s.px, s.py, reduced ? 26 : 26 + Math.sin(s.elapsed * 7) * 2, 0, Math.PI * 2);
        c.stroke();
      }
      c.save();
      c.translate(s.px, s.py);
      c.rotate(bank);
      alien(c, 0, 0, 0.58);
      c.restore();
    }
  },
};

export default function AlienDodge() {
  return <Console game={game} />;
}
