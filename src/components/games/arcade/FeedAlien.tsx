import { foods, kitchen, kitchenInput, stepKitchen, type Kitchen } from "@/lib/games/feedAlien";
import { Console, type Arcade } from "./Console";
import { type C, sky, line, box, dot, label } from "./draw";

function snack(c: C, x: number, y: number, id: number) {
  c.save();
  c.translate(x, y);
  if (id === 0) {
    dot(c, 0, 2, 20, "#e58248");
    dot(c, 0, -2, 19, "#ff80b5");
    for (let i = 0; i < 9; i++) {
      c.rotate((Math.PI * 2) / 9);
      line(c, [11, 0, 14, 3], i % 2 ? "#fff09d" : "#aaf6ff", 3);
    }
    dot(c, 0, 0, 7, "#582b58");
  } else if (id === 1) {
    for (const [r, color] of [
      [23, "#38b887"],
      [20, "#c4ff98"],
      [16, "#ff5f60"],
    ] as const) {
      c.beginPath();
      c.arc(0, -6, r, 0, Math.PI);
      c.fillStyle = color;
      c.fill();
    }
    for (const a of [-8, 0, 8]) dot(c, a, 1, 2, "#452644");
  } else if (id === 2) {
    dot(c, 0, 1, 18, "#ff9824");
    dot(c, -5, -4, 11, "#ffb536");
    line(c, [1, -16, 11, -22], "#97ea42", 7);
    dot(c, -8, -7, 3, "white");
  } else if (id === 3) {
    label(c, 0, 15, "★", 45, "#ffe368");
  } else {
    box(c, -15, -18, 30, 36, "#5e657d", 6);
    for (const d of [-1, 1]) {
      box(c, -17, d * 17 - 2, 34, 4, "#b4b9cd", 2);
      line(c, [-8, -8 * d, 8, 8 * d], "#ff6967", 5);
    }
  }
  c.restore();
}

const game: Arcade<Kitchen> = {
  slug: "feed-the-alien",
  width: 520,
  height: 510,
  guide: "Catch the order for 60 seconds. Other food breaks your streak. Dodge crossed cans and collect stars to heal.",
  controls: [
    { key: "ArrowLeft", label: "◀  Left" },
    { key: "ArrowRight", label: "Right  ▶" },
  ],
  create: kitchen,
  step: stepKitchen,
  input: kitchenInput,
  draw(c, s, reduced) {
    sky(c, 520, 510, "#30255f", "#6354a5", "#c996d2");
    for (let i = 0; i < 65; i++) dot(c, (13 + i * 103) % 520, 80 + ((i * 71) % 300), (i % 3) * 0.75, "#ffffff90");
    dot(c, 432, 163, 62, "#a58bd468");
    line(c, [348, 195, 515, 128], "#ffa3d341", 11);

    for (let i = 0; i < 5; i++) {
      box(c, 24 + 100 * i, 37, 72, 44, "#201b43", 14);
      box(c, 29 + 100 * i, 64, 62, 9, "#907ecd", 5);
    }

    // Track nearest falling snack for alien gaze
    let lookTarget = s.x;
    let lowestDist = Infinity;
    for (const item of s.snacks) {
      snack(c, item.x, item.y, item.kind);
      const d = Math.hypot(item.x - s.x, 408 - item.y);
      if (item.y < 425 && d < lowestDist) {
        lowestDist = d;
        lookTarget = item.x;
      }
    }
    const lookDx = reduced ? 0 : Math.max(-3.5, Math.min(3.5, (lookTarget - s.x) * 0.03));

    box(c, 0, 0, 520, 56, "#211b40");
    snack(c, 40, 29, s.order);
    label(c, 116, 36, foods[s.order], 21);
    label(c, 265, 36, Math.ceil(60 - s.time) + "s", 23, "#ffdc8f");
    label(c, 440, 38, "♥".repeat(s.hearts) + "♡".repeat(3 - s.hearts), 29, "#ff82aa");
    box(c, 0, 472, 520, 40, "#493973");
    box(c, 0, 472, 520, 9, "#fac7c6");

    if (s.shield > 0) dot(c, s.x, 452, 57, "#c7ffff70");

    // Alien head with tracking pupils + chew/grimace feedback expression
    const reactionLeft = Math.max(0, s.until - s.time);
    const isChewing = reactionLeft > 0 && s.message.startsWith("+");
    const isGrimace = reactionLeft > 0 && !s.message.startsWith("+");
    const basketDip = !reduced && reactionLeft > 0.35 ? 5 : 0;

    c.save();
    c.translate(s.x, 454);
    c.scale(1.36, 1.36);
    line(c, [0, -17, 5, -34], "#c4fc48", 4);
    dot(c, 5, -34, 5, "#ffe289");
    box(c, -29, -24, 58, 46, "#7eb832", 21);
    box(c, -29, -24, 58, 41, "#c5f943", 19);
    for (const i of [-1, 1]) {
      box(c, 13 * i - 7, -13, 14, 22, "#21253d", 7);
      dot(c, 13 * i - 2 + lookDx, -7, 3, "white");
    }
    if (isGrimace) {
      line(c, [-6, 11, -2, 8, 2, 11, 6, 8], "#202536", 2.2);
    } else if (isChewing) {
      dot(c, 0, 10, 4.5, "#202536");
    } else {
      line(c, [-4, 9, 0, 11, 4, 9], "#202536", 2);
    }
    c.restore();

    // Basket with subtle downward dip on catch
    box(c, s.x - 39, 408 + basketDip, 78, 25, "#d7713c", 12);
    box(c, s.x - 44, 403 + basketDip, 88, 10, "#ffe095", 5);
    for (let j = -2; j <= 2; j++) box(c, s.x + 13 * j - 3, 414 + basketDip, 6, 13, "#ffa95f", 3);

    if (s.time < s.until) label(c, Math.min(457, Math.max(s.x, 63)), 384, s.message, 19);
  },
};

export default function FeedAlien() {
  return <Console game={game} />;
}
