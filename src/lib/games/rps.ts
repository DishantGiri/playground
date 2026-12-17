export const moves = ["Rock", "Paper", "Scissors"] as const;
export type Move = (typeof moves)[number];
type Pair = [Move | null, Move | null];
export type Result = { moves: Pair; winner: 0 | 1 | 2 };

export const RPS_CHOOSE_MS = 8000;
export const RPS_REVEAL_MS = 3400;

export type Rps = {
  id: string;
  round: number;
  until: number;
  phase: "choose" | "reveal" | "done";
  locked: [boolean, boolean];
  history: Result[];
  idle: number;
  points: [number, number];
};

export function createRps(now: number): Rps {
  return {
    id: crypto.randomUUID(),
    round: 1,
    until: now + RPS_CHOOSE_MS,
    phase: "choose",
    locked: [false, false],
    history: [],
    idle: 0,
    points: [0, 0],
  };
}

export function decide([left, right]: Pair): Result["winner"] {
  if (left === right) return 0;
  if (!left) return 2;
  if (!right) return 1;
  return (moves.indexOf(left) - moves.indexOf(right) + 3) % 3 === 1 ? 1 : 2;
}

// Only the public round state is attached to a room. No hidden moves in snapshots.
const choices = new WeakMap<Rps, Pair>();

export function advanceRps(s: Rps, now: number) {
  if (s.phase === "done" || now < s.until) return false;
  if (s.phase === "reveal") {
    if (s.idle >= 3 || s.points.includes(5)) {
      s.phase = "done";
      return true;
    }
    s.round++;
    s.until = now + RPS_CHOOSE_MS;
    s.locked = [false, false];
    s.phase = "choose";
  } else reveal(s, now);
  return true;
}

function reveal(s: Rps, now: number) {
  const pair = choices.get(s) ?? [null, null];
  const winner = decide(pair);
  if (winner) s.points[winner - 1]++;
  s.idle = pair.every((m) => !m) ? s.idle + 1 : 0;
  s.history = [...s.history.slice(-19), { moves: pair, winner }];
  s.phase = "reveal";
  s.until = now + RPS_REVEAL_MS;
  choices.delete(s);
}

export function chooseRps(
  s: Rps,
  seat: 1 | 2,
  match: unknown,
  round: unknown,
  move: unknown,
  now: number
) {
  if (
    s.phase !== "choose" ||
    now >= s.until ||
    s.id !== match ||
    round !== s.round ||
    s.locked[seat - 1] ||
    !moves.includes(move as Move)
  ) {
    return false;
  }
  const pair: Pair = choices.get(s) ?? [null, null];
  pair[seat - 1] = move as Move;
  choices.set(s, pair);
  s.locked[seat - 1] = true;
  if (s.locked.every(Boolean)) reveal(s, now);
  return true;
}

/** Counter-aware bot move picker for single-player RPS Arena. */
export function pickBotRpsMove(history: Result[], rng = Math.random): Move {
  const last = history.at(-1);
  if (last?.moves[0] && rng() < 0.45) {
    // Slightly adapt to player's previous throw while remaining unpredictable
    const playerIdx = moves.indexOf(last.moves[0]);
    const counter = moves[(playerIdx + 1) % 3];
    if (rng() < 0.65) return counter;
  }
  return moves[Math.floor(rng() * moves.length) % moves.length];
}
