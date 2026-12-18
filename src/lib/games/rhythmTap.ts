import { randomStream } from "./run";

export type Judgement = "perfect" | "good" | "miss";

export interface RhythmNote {
  id: number;
  lane: 0 | 1 | 2 | 3;
  timeMs: number;
  state: "pending" | Judgement;
}

export interface RhythmState {
  notes: RhythmNote[];
  score: number;
  combo: number;
  maxCombo: number;
  perfects: number;
  goods: number;
  misses: number;
  lastJudgement: Judgement | null;
  lastLane: number | null;
  durationMs: number;
  done: boolean;
}

export function createRhythmChart(seed = 22): RhythmState {
  const rng = randomStream(seed);
  const notes: RhythmNote[] = [];
  // 48 notes spaced along a clean 125 BPM groove (480ms beat, 240ms eighth-notes)
  let t = 1400;
  let id = 1;
  for (let i = 0; i < 48; i++) {
    const lane = Math.floor(rng() * 4) as 0 | 1 | 2 | 3;
    notes.push({ id: id++, lane, timeMs: t, state: "pending" });
    t += i % 4 === 2 ? 320 : 540;
  }
  return {
    notes,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    lastJudgement: null,
    lastLane: null,
    durationMs: t + 1400,
    done: false,
  };
}

export function tapRhythmLane(
  s: RhythmState,
  lane: 0 | 1 | 2 | 3,
  nowMs: number
): Judgement {
  s.lastLane = lane;
  // Find earliest pending note in this lane within hit window (-145ms .. +145ms)
  const target = s.notes.find(
    (n) => n.lane === lane && n.state === "pending" && Math.abs(n.timeMs - nowMs) <= 145
  );
  if (!target) {
    s.combo = 0;
    s.misses += 1;
    s.lastJudgement = "miss";
    return "miss";
  }

  const diff = Math.abs(target.timeMs - nowMs);
  if (diff <= 58) {
    target.state = "perfect";
    s.combo += 1;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.perfects += 1;
    const mult = 1 + Math.min(3, Math.floor(s.combo / 6) * 0.5);
    s.score += Math.round(100 * mult);
    s.lastJudgement = "perfect";
    return "perfect";
  }

  target.state = "good";
  s.combo += 1;
  s.maxCombo = Math.max(s.maxCombo, s.combo);
  s.goods += 1;
  const mult = 1 + Math.min(3, Math.floor(s.combo / 6) * 0.5);
  s.score += Math.round(50 * mult);
  s.lastJudgement = "good";
  return "good";
}

export function advanceRhythm(s: RhythmState, nowMs: number) {
  for (const n of s.notes) {
    if (n.state === "pending" && nowMs - n.timeMs > 155) {
      n.state = "miss";
      s.combo = 0;
      s.misses += 1;
      s.lastJudgement = "miss";
      s.lastLane = n.lane;
    }
  }
  if (nowMs >= s.durationMs) {
    s.done = true;
  }
}
