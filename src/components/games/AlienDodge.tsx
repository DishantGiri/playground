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
      const sy = reduced ? (i * 53) % DODGE_H : ((i * 53 + s.elapsed * (18 + (i % 4) * 8)) % DODGE_H);
      dot(c, (i * 97) % DODGE_W, sy, i % 3 === 0 ? 1.8 : 1, "#ffffff88");
    }

    // Telegraphed or firing laser sweep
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
      } else {
        box(c, 0, s.laser.y - 10, DODGE_W, 20, "#F43F5E");
        box(c, 0, s.laser.y - 3, DODGE_W, 6, "#FFE4E6");
      }
    }

    // Hazards & Gems
    for (const h of s.hazards) {
      if (h.kind === "gem") {
        c.save();
        c.translate(h.x, h.y);
        c.rotate(Math.PI / 4);
        box(c, -7, -7, 14, 14, "#BEF43E", 3);
        c.restore();
      } else if (h.kind === "shield") {
        dot(c, h.x, h.y, 11, "#38BDF855");
        c.strokeStyle = "#38BDF8";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(h.x, h.y, 10, 0, Math.PI * 2);
        c.stroke();
      } else {
        dot(c, h.x, h.y, h.r, "#475569");
        dot(c, h.x - h.r * 0.25, h.y - h.r * 0.25, h.r * 0.35, "#64748B");
        line(c, [h.x - h.r * 0.5, h.y + h.r * 0.3, h.x + h.r * 0.4, h.y + h.r * 0.4], "#1E293B", 2);
      }
    }

    // Alien Player
    if (s.invuln <= 0 || Math.floor(s.elapsed * 14) % 2 === 0) {
      if (s.shield) {
        c.strokeStyle = "#38BDF8";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(s.px, s.py, 26, 0, Math.PI * 2);
        c.stroke();
      }
      alien(c, s.px, s.py, 0.58);
    }
  },
};

export default function AlienDodge() {
  return <Console game={game} />;
}
