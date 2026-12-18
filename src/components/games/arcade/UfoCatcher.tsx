"use client";

import {
  createUfoCatcher,
  stepUfoCatcher,
  UFO_H,
  UFO_W,
  ufoCatcherInput,
  type UfoCatcherState,
} from "@/lib/games/ufoCatcher";
import { Console, type Arcade } from "./Console";
import { box, dot, label, line, sky } from "./draw";
import { getShadowBlurScale } from "@/lib/performanceMode";

const game: Arcade<UfoCatcherState> = {
  slug: "ufo-catcher",
  guide: "Move saucer with Arrows or Drag, hold Space/Pointer to beam Blue Orbs to the LEFT bin & Lime Crates to the RIGHT bin!",
  practice: "90s shift",
  width: UFO_W,
  height: UFO_H,
  controls: [
    { key: "ArrowLeft", label: "← Left", color: "#38BDF8" },
    { key: "Space", label: "Tractor Beam", color: "#BEF43E" },
    { key: "ArrowRight", label: "→ Right", color: "#38BDF8" },
  ],
  create: createUfoCatcher,
  step: stepUfoCatcher,
  input: ufoCatcherInput,
  draw(c, s, reduced) {
    sky(c, UFO_W, UFO_H, "#080c17", "#11182c", "#1b1c36");

    // Bins on floor corners
    box(c, 10, UFO_H - 72, 118, 64, "#0c2b47", 10);
    label(c, 69, UFO_H - 35, "ORB BIN", 13, "#38bdf8");
    box(c, UFO_W - 128, UFO_H - 72, 118, 64, "#1e3a16", 10);
    label(c, UFO_W - 69, UFO_H - 35, "CRATE BIN", 13, "#bef43e");

    // Tractor beam widens slightly while gripping cargo
    if (s.beamOn) {
      const spread = s.carriedId !== null ? 54 : 46;
      c.save();
      c.beginPath();
      c.moveTo(s.ufoX - 18, s.ufoY + 12);
      c.lineTo(s.ufoX + 18, s.ufoY + 12);
      c.lineTo(s.ufoX + spread, UFO_H - 12);
      c.lineTo(s.ufoX - spread, UFO_H - 12);
      c.closePath();
      c.fillStyle = s.carriedId !== null ? "rgba(190, 244, 62, 0.22)" : "rgba(190, 244, 62, 0.14)";
      c.fill();
      line(c, [s.ufoX - 18, s.ufoY + 12, s.ufoX - spread, UFO_H - 12], "#bef43e77", 2);
      line(c, [s.ufoX + 18, s.ufoY + 12, s.ufoX + spread, UFO_H - 12], "#bef43e77", 2);
      if (!reduced) {
        const phase = (s.timeLeft * 3) % 1;
        for (let r = 0; r < 3; r++) {
          const frac = (phase + r / 3) % 1;
          const ry = UFO_H - 18 - frac * (UFO_H - s.ufoY - 36);
          const halfW = 18 + (1 - frac) * (spread - 18);
          line(c, [s.ufoX - halfW, ry, s.ufoX + halfW, ry], "#bef43e55", 2);
        }
      }
      c.restore();
    }

    // Space cargo
    for (const item of s.cargo) {
      const isCarried = item.id === s.carriedId;
      c.save();
      c.translate(item.x, item.y);
      if (isCarried) c.scale(1.06, 1.06);
      if (item.kind === "orb") {
        c.shadowColor = "#38bdf8";
        c.shadowBlur = 12 * getShadowBlurScale();
        dot(c, 0, 0, 16, "#38bdf8");
        c.shadowBlur = 0;
        dot(c, -5, -5, 5, "#e0f2fe");
      } else if (item.kind === "crate") {
        box(c, -16, -16, 32, 32, "#84cc16", 6);
        box(c, -10, -10, 20, 20, "#bef43e", 3);
      } else {
        dot(c, 0, 0, 15, "#fb7185");
        dot(c, 0, 0, 6, "#1e1b2e");
      }
      c.restore();
    }

    // Saucer bank angle during horizontal motion
    c.save();
    c.translate(s.ufoX, s.ufoY);
    if (!reduced) c.rotate(s.moveDir * 0.11);
    c.shadowColor = "#a78bfa";
    c.shadowBlur = 16 * getShadowBlurScale();
    dot(c, 0, -8, 22, "#a78bfa");
    c.shadowBlur = 0;
    box(c, -40, -6, 80, 20, "#e2e8f0", 10);
    dot(c, -22, 4, 4, "#bef43e");
    dot(c, 0, 4, 4, "#38bdf8");
    dot(c, 22, 4, 4, "#fb7185");
    c.restore();

    label(
      c,
      UFO_W - 60,
      24,
      `${Math.ceil(s.timeLeft)}s`,
      15,
      s.timeLeft < 10 ? "#fb7185" : "#e2e8f0"
    );
  },
};

export function UfoCatcher() {
  return <Console game={game} />;
}
