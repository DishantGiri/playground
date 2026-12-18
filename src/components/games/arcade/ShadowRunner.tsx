import { runner, runnerInput, stepRunner, type Runner } from "@/lib/games/shadowRunner";
import { Console, type Arcade } from "./Console";
import { dot, sky, box, line } from "./draw";
import { getShadowBlurScale } from "@/lib/performanceMode";

const game: Arcade<Runner> = {
  slug: "shadow-runner",
  guide: "Leap across gaps and crates. Slide under striped beams. Each golden lantern adds 10 points.",
  practice: "Slow practice",
  width: 600,
  height: 420,
  controls: [
    { key: "ArrowUp", label: "↑  Jump", color: "#95ebff" },
    { key: "ArrowDown", label: "↓  Slide", color: "#ffc091" },
  ],
  create: runner,
  input: runnerInput,
  step: stepRunner,
  draw(c, s, reduced) {
    const blurScale = getShadowBlurScale();
    sky(c, 600, 420, "#182365", "#5269c2", "#fd9fa0", "#ffca83");
    for (let i = 0; i < 46; i++) dot(c, (i * 137) % 600, (i * i * 7) % 140, 1, "#fffc");

    c.shadowColor = "#ffaaa1";
    c.shadowBlur = 34 * blurScale;
    dot(c, 418, 157, 76, "#ffe7b6");
    c.shadowBlur = 0;

    for (let i = 0; i < 6; i++) box(c, 330 + i * 4, 169 + i * 10, 180, 1 + i, "#d98ba5");

    for (let j = 0; j < 3; j++) {
      const offset = reduced ? 0 : s.distance * (0.05 + j * 0.09);
      const color = ["#7066a9", "#454680", "#222653"][j];
      for (let i = Math.floor(offset / 56); i < offset / 56 + 11; i++) {
        const x = i * 56 - offset;
        const y = 174 + j * 56 + Math.sin(i * 42 + j) * 53;
        box(c, x, y, 57, 420 - y, color);
        box(c, x + 9, y - 10, 28, 11, color);
        box(c, x + 14, y - 36, 2, 38, color);
        for (let k = 0; k < 18; k++) {
          if ((k + i) % 3) box(c, x + 8 + (k % 4) * 11, y + 9 + Math.floor(k / 4) * 15, 5, 7, "#ffccad55");
        }
      }
    }

    const ink = "#0c1028";
    function roof(x: number, w: number) {
      box(c, x, 340, w, 85, ink);
      box(c, x, 340, w, 4, "#88caff");
      box(c, x, 349, w, 3, "#282c56");
      for (let i = 10; i < w - 18; i += 38) box(c, x + i, 368, 18, 36, "#232345", 2);
    }

    let start = 0;
    for (const r of s.roofs) {
      if (r.kind === "gap") {
        roof(start, r.x - start);
        start = r.x + r.w;
      } else {
        const y = r.kind === "beam" ? 276 : 304;
        box(c, r.x, y, r.w, 36, ink, 4);
        box(c, r.x, y, r.w, 3, "#ffc4a0");
        for (let k = 8; k < r.w - 10; k += 16) line(c, [r.x + k, y + 23, r.x + k + 8, y + 13], "#ff856d", 6);
      }
      if (r.lantern) {
        const x = r.x + r.w / 2;
        const y = r.kind === "beam" ? 325 : 223;
        c.shadowColor = "#ff972d";
        c.shadowBlur = 16 * blurScale;
        box(c, x - 9, y - 10, 18, 20, "#ffb142", 6);
        box(c, x - 4, y - 9, 8, 18, "#fff3ba", 3);
        c.shadowBlur = 0;
        for (const d of [-1, 1]) box(c, x - 6, y + d * 10, 12, 3, "#702e42");
      }
    }
    roof(start, 600 - start);

    // Runner with midair tuck, takeoff tilt, and landing squash
    c.save();
    c.translate(110, 340 - s.y);
    if (s.sliding) {
      c.scale(1.12, 0.46);
    } else if (!s.grounded && !reduced) {
      const airScale = s.vy > 0 ? 0.94 : 1.05;
      c.scale(airScale, 2 - airScale);
      c.rotate(Math.max(-0.22, Math.min(0.22, -s.vy * 0.0004)));
    } else if (s.grounded && s.grace > 0.04 && !reduced) {
      c.scale(1.1, 0.9);
    }

    const stride = s.grounded ? Math.sin(s.distance * 0.073) : 0.78;
    for (const d of [-1, 1]) {
      line(c, [-1, -21, 9 * d * stride, -12, 16 * d * stride - 6, -4], ink, 8);
      line(c, [3, -34, 2 - d * stride * 15, -28, -d * stride * 14 + 5, -35], ink, 6);
    }
    line(c, [-2, -20, 5, -38], ink, 16);
    dot(c, 8, -47, 12, ink);
    line(c, [10, -48, 18, -49], "#8fffff", 3);
    line(c, [10, -37, 0, -38, -19, -44, -42, -39 + stride * 4], "#ff584f", 5);
    c.restore();
  },
};

export default function ShadowRunner() {
  return <Console game={game} />;
}
