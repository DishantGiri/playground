"use client";

import {
  alienJetpackInput,
  createAlienJetpack,
  JP_H,
  JP_W,
  stepAlienJetpack,
  type AlienJetpackState,
} from "@/lib/games/alienJetpack";
import { Console, type Arcade } from "./Console";
import { alien, box, dot, label, sky } from "./draw";
import { getShadowBlurScale } from "@/lib/performanceMode";

const game: Arcade<AlienJetpackState> = {
  slug: "alien-jetpack",
  guide: "Hold Space or Pointer to fire your thruster. Grab cyan fuel batteries and avoid asteroids & laser gates!",
  practice: "Low gravity",
  width: JP_W,
  height: JP_H,
  controls: [{ key: "Space", label: "Boost Thrust", color: "#BEF43E" }],
  create: createAlienJetpack,
  step: stepAlienJetpack,
  input: alienJetpackInput,
  draw(c, s, reduced) {
    sky(c, JP_W, JP_H, "#090d19", "#131e36", "#1e1b4b");
    for (let i = 0; i < 36; i++) {
      const x = ((i * 97 - (reduced ? 0 : s.distance * 0.2)) % JP_W + JP_W) % JP_W;
      dot(c, x, (i * 53) % (JP_H - 40), 1.3, "#ffffff88");
    }

    // Scrap floor
    box(c, 0, JP_H - 18, JP_W, 18, "#334155");
    box(c, 0, JP_H - 18, JP_W, 3, "#bef43e66");

    const blurScale = getShadowBlurScale();
    for (const cell of s.cells) {
      if (cell.taken) continue;
      c.shadowColor = "#38bdf8";
      c.shadowBlur = 12 * blurScale;
      box(c, cell.x - 10, cell.y - 12, 20, 24, "#0284c7", 5);
      c.shadowBlur = 0;
      box(c, cell.x - 5, cell.y - 5, 10, 10, "#bef43e", 2);
    }

    for (const h of s.hazards) {
      if (h.kind === "asteroid") {
        dot(c, h.x, h.y, h.r, "#475569");
        dot(c, h.x - h.r * 0.3, h.y - h.r * 0.25, h.r * 0.28, "#64748b");
        dot(c, h.x + h.r * 0.25, h.y + h.r * 0.2, h.r * 0.18, "#334155");
      } else {
        const height = h.height ?? 80;
        c.shadowColor = "#fb7185";
        c.shadowBlur = 14 * blurScale;
        box(c, h.x - 4, h.y, 8, height, "#fb7185", 4);
        c.shadowBlur = 0;
        dot(c, h.x, h.y, 7, "#fda4af");
        dot(c, h.x, h.y + height, 7, "#fda4af");
      }
    }

    const tilt = reduced ? 0 : Math.max(-0.26, Math.min(0.28, s.vy * 0.001));

    // Thruster flame + short inertia puff trail
    c.save();
    c.translate(110, s.y);
    c.rotate(tilt);

    if (s.thrusting && s.fuel > 0) {
      const flicker = reduced ? 0 : Math.sin(s.distance * 0.45) * 3.5;
      c.shadowColor = "#fb923c";
      c.shadowBlur = reduced ? 0 : 16 * blurScale;
      dot(c, -18, 14, 9 + flicker * 0.5, "#fbbf24");
      dot(c, -26 - flicker, 20, 6, "#fb7185");
      if (!reduced) {
        dot(c, -36 - flicker * 1.4, 24, 3.8, "#fde68a");
        dot(c, -48 - flicker * 1.6, 26, 2.5, "#ffffff55");
      }
      c.shadowBlur = 0;
    }

    alien(c, 0, 0, 0.56);
    c.restore();

    // Fuel gauge bar
    box(c, 16, 16, 130, 14, "#0f172a", 7);
    box(c, 18, 18, (s.fuel / 100) * 126, 10, s.fuel < 25 ? "#fb7185" : "#38bdf8", 5);
    label(c, 178, 27, `${Math.round(s.fuel)}% FUEL`, 11, "#94a3b8");
  },
};

export function AlienJetpack() {
  return <Console game={game} />;
}
