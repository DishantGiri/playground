import { clamp, randomStream } from "./run";

export interface PinPos {
  id: number;
  x: number;
  y: number;
  standing: boolean;
}

export interface FrameRecord {
  rolls: number[];
  scoreAfter: number | null;
}

export interface BowlingState {
  frames: FrameRecord[];
  currentFrame: number; // 0..9
  pins: PinPos[];
  totalScore: number;
  lastCall: string;
  done: boolean;
}

export function createInitialPins(): PinPos[] {
  // Standard 10-pin triangle pointing down toward bowler (y=60 head pin, back row y=12)
  const rows: Array<[number, number[]]> = [
    [66, [0]],
    [48, [-14, 14]],
    [30, [-28, 0, 28]],
    [12, [-42, -14, 14, 42]],
  ];
  const pins: PinPos[] = [];
  let id = 1;
  for (const [y, xs] of rows) {
    for (const x of xs) {
      pins.push({ id: id++, x, y, standing: true });
    }
  }
  return pins;
}

export function createBowlingState(): BowlingState {
  return {
    frames: Array.from({ length: 10 }, () => ({ rolls: [], scoreAfter: null })),
    currentFrame: 0,
    pins: createInitialPins(),
    totalScore: 0,
    lastCall: "Aim lane offset & spin, then Roll Ball!",
    done: false,
  };
}

/** Standard ten-pin cumulative frame scorer */
export function computeBowlingFrames(frames: FrameRecord[]): number {
  const flat: number[] = [];
  for (const f of frames) flat.push(...f.rolls);

  let rollIdx = 0;
  let total = 0;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (f.rolls.length === 0) {
      f.scoreAfter = null;
      continue;
    }
    if (i < 9) {
      if (f.rolls[0] === 10) {
        if (rollIdx + 2 < flat.length) {
          total += 10 + flat[rollIdx + 1] + flat[rollIdx + 2];
          f.scoreAfter = total;
        } else {
          f.scoreAfter = null;
        }
        rollIdx += 1;
      } else if (f.rolls.length === 2) {
        const sum = f.rolls[0] + f.rolls[1];
        if (sum === 10) {
          if (rollIdx + 2 < flat.length) {
            total += 10 + flat[rollIdx + 2];
            f.scoreAfter = total;
          } else {
            f.scoreAfter = null;
          }
        } else {
          total += sum;
          f.scoreAfter = total;
        }
        rollIdx += 2;
      } else {
        f.scoreAfter = null;
        rollIdx += 1;
      }
    } else {
      // 10th frame
      const r0 = f.rolls[0] ?? 0;
      const r1 = f.rolls[1] ?? 0;
      const needsThird = r0 === 10 || r0 + r1 === 10;
      if ((!needsThird && f.rolls.length === 2) || (needsThird && f.rolls.length === 3)) {
        total += f.rolls.reduce((a, b) => a + b, 0);
        f.scoreAfter = total;
      } else {
        f.scoreAfter = null;
      }
    }
  }
  return total;
}

export function rollBowlingBall(
  s: BowlingState,
  aimX: number, // -52..52
  spin: number, // -1..1
  power: number, // 0.5..1.0
  seed = 7
): { knocked: number; path: Array<{ x: number; y: number }>; call: string } {
  if (s.done) return { knocked: 0, path: [], call: "Game finished." };
  const rng = randomStream(seed + s.currentFrame * 17 + s.frames[s.currentFrame].rolls.length);

  // Build trajectory down lane from y=340 up to y=4
  const path: Array<{ x: number; y: number }> = [];
  let bx = clamp(aimX, -52, 52);
  const pathPower = clamp(power, 0.5, 1.0);
  let gutter = false;

  for (let y = 340; y >= 4; y -= 12) {
    const t = (340 - y) / 336;
    bx += spin * t * 1.45;
    if (Math.abs(bx) > 54) gutter = true;
    path.push({ x: clamp(bx, -58, 58), y });
  }

  let knocked = 0;
  if (!gutter) {
    const hitPoint = path.find((p) => p.y <= 68) ?? path[path.length - 1];
    const impactX = hitPoint.x;
    const hitRadius = 17 + pathPower * 9;

    // Direct contact + secondary pin scatter chain
    const newlyFallen: PinPos[] = [];
    for (const p of s.pins) {
      if (!p.standing) continue;
      const distX = Math.abs(p.x - impactX - spin * ((68 - p.y) * 0.14));
      if (distX <= hitRadius && rng() < 0.82 + pathPower * 0.17) {
        p.standing = false;
        knocked++;
        newlyFallen.push(p);
      }
    }
    // Secondary pin-to-pin scatter cascade
    for (const fallen of newlyFallen) {
      for (const other of s.pins) {
        if (!other.standing) continue;
        if (Math.hypot(fallen.x - other.x, fallen.y - other.y) <= 26 && rng() < 0.65 * pathPower) {
          other.standing = false;
          knocked++;
        }
      }
    }
  }

  const fIdx = s.currentFrame;
  const f = s.frames[fIdx];
  f.rolls.push(knocked);

  let call = `${knocked} pin${knocked === 1 ? "" : "s"} down`;
  if (gutter) call = "Gutter ball!";

  if (fIdx < 9) {
    if (f.rolls.length === 1 && knocked === 10) {
      call = "STRIKE!";
      s.currentFrame += 1;
      s.pins = createInitialPins();
    } else if (f.rolls.length === 2) {
      if (f.rolls[0] + f.rolls[1] === 10) call = "SPARE!";
      s.currentFrame += 1;
      s.pins = createInitialPins();
    }
  } else {
    // 10th frame rules
    const r0 = f.rolls[0] ?? 0;
    const r1 = f.rolls[1] ?? 0;
    const standingLeft = s.pins.filter((p) => p.standing).length;
    if (f.rolls.length === 1) {
      if (r0 === 10) {
        call = "STRIKE! Bonus balls";
        s.pins = createInitialPins();
      }
    } else if (f.rolls.length === 2) {
      if (r0 + r1 < 10) {
        s.done = true;
        call = "Series complete!";
      } else {
        if (r0 + r1 === 10 && r0 < 10) call = "SPARE! 1 fill ball";
        else if (r1 === 10) call = "DOUBLE!";
        if (standingLeft === 0 || r0 + r1 === 10 || r1 === 10) {
          s.pins = createInitialPins();
        }
      }
    } else if (f.rolls.length === 3) {
      s.done = true;
      call = knocked === 10 ? "STRIKE FINISH!" : "Series complete!";
    }
  }

  s.totalScore = computeBowlingFrames(s.frames);
  s.lastCall = call;
  return { knocked, path, call };
}
