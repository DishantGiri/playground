"use client";

import {
  alienMoonJumpInput,
  createAlienMoonJump,
  MJ_H,
  MJ_W,
  stepAlienMoonJump,
  type AlienMoonJumpState,
} from "@/lib/games/alienMoonJump";
import { Console, type Arcade } from "./Console";
import { alien, box, dot, label, sky } from "./draw";
import { getShadowBlurScale } from "@/lib/performanceMode";

const game: Arcade<AlienMoonJumpState> = {
  slug: "alien-moon-jump",
  guide: "Hold Space or Pointer to charge jump power, release to leap, and use ← / → to steer onto moving ledges!",
  practice: "Low gravity",
  width: MJ_W,
  height: MJ_H,
  controls: [
    { key: "ArrowLeft", label: "← Left", color: "#38BDF8" },
    { key: "Space", label: "Hold & Release", color: "#BEF43E" },
    { key: "ArrowRight", label: "→ Right", color: "#38BDF8" },
  ],
  create: createAlienMoonJump,
  step: stepAlienMoonJump,
  input: alienMoonJumpInput,
  draw(c, s, reduced) {
    sky(c, MJ_W, MJ_H, "#050711", "#10172b", "#1c2541");
    for (let i = 0; i < 36; i++) {
      const sy = ((i * 83 - (reduced ? 0 : s.camY * 0.25)) % MJ_H + MJ_H) % MJ_H;
      dot(c, (i * 149) % MJ_W, sy, 1.3, "#ffffffaa");
    }

    c.save();
    c.translate(0, -s.camY);

    for (const l of s.ledges) {
      box(c, l.x, l.y, l.w, 12, l.vx !== 0 ? "#38bdf8" : "#64748b", 6);
      box(c, l.x + 2, l.y, l.w - 4, 4, "#e2e8f088", 3);
      if (l.crystal && !l.crystalTaken) {
        const pulse = reduced ? 0 : Math.sin(s.time * 6) * 2.5;
        c.shadowColor = "#bef43e";
        c.shadowBlur = reduced ? 0 : 12 * getShadowBlurScale();
        dot(c, l.x + l.w / 2, l.y - 22 + pulse * 0.7, 8 + pulse * 0.25, "#bef43e");
        c.shadowBlur = 0;
      }
    }

    // Charge ring telegraph around player when holding jump
    if (s.grounded && s.charge > 0.05) {
      c.strokeStyle = "#bef43e";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(s.x, s.y - 12, 24 + s.charge * 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.charge);
      c.stroke();
    }

    // Boot compression on charge & subtle stretch at takeoff
    c.save();
    c.translate(s.x, s.y);
    if (!reduced) {
      if (s.grounded && s.charge > 0.06) {
        const comp = s.charge * 0.24;
        c.scale(1 + comp, 1 - comp * 0.85);
      } else if (!s.grounded && s.vy < -180) {
        c.scale(0.92, 1.12);
      }
    }
    alien(c, 0, -14, 0.5);
    c.restore();
    c.restore();

    // Charge bar
    box(c, 16, 16, 120, 12, "#0f172a", 6);
    box(c, 18, 18, (s.grounded ? s.charge : 0) * 116, 8, "#bef43e", 4);
    label(c, 185, 26, `${s.maxAltitude}m ALT`, 11, "#94a3b8");
  },
};

export function AlienMoonJump() {
  return <Console game={game} />;
}
