import { randomStream } from "./run";

export const EXACT_CODE_LENGTH = 5;
export const EXACT_DIGITS = [1, 2, 3, 4, 5] as const;

export interface ExactGuessRecord {
  player: 1 | 2;
  guess: number[];
  exactMatches: number;
  turn: number;
  at: number;
}

export interface ExactMatchState {
  phase: "setup" | "playing" | "done";
  locked: { p1: boolean; p2: boolean };
  currentTurn: 1 | 2;
  history: ExactGuessRecord[];
  winner: 1 | 2 | null;
  notice: string;
  /** Visible ONLY to the owning viewer until match ends */
  mySecret?: number[] | null;
  /** Revealed strictly after phase === "done" */
  revealedSecrets?: { p1: number[] | null; p2: number[] | null } | null;
}

interface ExactSecrets {
  p1: number[] | null;
  p2: number[] | null;
}

const serverSecrets = new WeakMap<ExactMatchState, ExactSecrets>();

export function isValidExactCode(input: unknown): input is number[] {
  if (!Array.isArray(input) || input.length !== EXACT_CODE_LENGTH) return false;
  const nums = input.map((v) => Number(v));
  const sorted = [...nums].sort((a, b) => a - b);
  return sorted.every((val, idx) => val === idx + 1);
}

/** Count ONLY positions where guess[i] === secret[i]. */
export function countExactPlaceMatches(guess: number[], secret: number[]): number {
  let matches = 0;
  for (let i = 0; i < EXACT_CODE_LENGTH; i++) {
    if (guess[i] === secret[i]) matches += 1;
  }
  return matches;
}

export function generateRandomExactCode(seed?: number): number[] {
  const arr = [1, 2, 3, 4, 5];
  const rng = seed !== undefined ? randomStream(seed) : Math.random;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const ALL_PERMUTATIONS: number[][] = (() => {
  const out: number[][] = [];
  function permute(prefix: number[], rest: number[]) {
    if (rest.length === 0) {
      out.push(prefix);
      return;
    }
    for (let i = 0; i < rest.length; i++) {
      permute(
        [...prefix, rest[i]],
        [...rest.slice(0, i), ...rest.slice(i + 1)]
      );
    }
  }
  permute([], [1, 2, 3, 4, 5]);
  return out;
})();

/** Consistent deduction solver for Solo Bot opponent. */
export function pickBotExactGuess(botHistory: ExactGuessRecord[], seed?: number): number[] {
  const candidates = ALL_PERMUTATIONS.filter((cand) =>
    botHistory.every((rec) => countExactPlaceMatches(rec.guess, cand) === rec.exactMatches)
  );
  const pool = candidates.length > 0 ? candidates : ALL_PERMUTATIONS;
  const rng = seed !== undefined ? randomStream(seed + botHistory.length * 31) : Math.random;
  return [...pool[Math.floor(rng() * pool.length) % pool.length]];
}

export function createExactMatchState(startingPlayer: 1 | 2 = 1): ExactMatchState {
  const state: ExactMatchState = {
    phase: "setup",
    locked: { p1: false, p2: false },
    currentTurn: startingPlayer,
    history: [],
    winner: null,
    notice: "Arrange digits 1–5 secretly, then lock your order!",
  };
  serverSecrets.set(state, { p1: null, p2: null });
  return state;
}

export function sanitizeExactMatchForViewer(
  state: ExactMatchState,
  viewerSeat?: number
): ExactMatchState {
  const sec = serverSecrets.get(state);
  const isDone = state.phase === "done";
  const mySecret =
    viewerSeat === 1
      ? sec?.p1 ?? null
      : viewerSeat === 2
        ? sec?.p2 ?? null
        : null;

  return {
    ...state,
    history: state.history.map((h) => ({ ...h, guess: [...h.guess] })),
    locked: { ...state.locked },
    mySecret: mySecret ? [...mySecret] : null,
    revealedSecrets: isDone && sec ? { p1: sec.p1 ? [...sec.p1] : null, p2: sec.p2 ? [...sec.p2] : null } : null,
  };
}

export function handleExactMatchAction(
  state: ExactMatchState,
  seat: 1 | 2,
  action: "lock_secret" | "submit_guess",
  rawCode: unknown,
  now = Date.now()
): { ok: boolean; error?: string } {
  const sec = serverSecrets.get(state);
  if (!sec) return { ok: false, error: "Game secrets unavailable." };

  if (action === "lock_secret") {
    if (state.phase !== "setup") return { ok: false, error: "Secrets are already locked." };
    if (!isValidExactCode(rawCode)) {
      return { ok: false, error: "Arrange each number 1 to 5 once in 5 positions." };
    }
    const clean = rawCode.map(Number);
    if (seat === 1) {
      sec.p1 = clean;
      state.locked.p1 = true;
    } else {
      sec.p2 = clean;
      state.locked.p2 = true;
    }

    if (state.locked.p1 && state.locked.p2) {
      state.phase = "playing";
      state.notice = `Both locked! Player ${state.currentTurn} guesses first.`;
    } else {
      state.notice = `Player ${seat} locked their secret! Waiting on Player ${seat === 1 ? 2 : 1}...`;
    }
    return { ok: true };
  }

  if (action === "submit_guess") {
    if (state.phase !== "playing") return { ok: false, error: "Wait for both players to lock." };
    if (state.currentTurn !== seat) return { ok: false, error: "Not your turn to guess." };
    if (!isValidExactCode(rawCode)) {
      return { ok: false, error: "Enter all numbers 1 to 5 once." };
    }
    const oppSecret = seat === 1 ? sec.p2 : sec.p1;
    if (!oppSecret) return { ok: false, error: "Opponent secret missing." };

    const guess = rawCode.map(Number);
    const exactMatches = countExactPlaceMatches(guess, oppSecret);
    state.history.push({
      player: seat,
      guess,
      exactMatches,
      turn: state.history.length + 1,
      at: now,
    });

    if (exactMatches === EXACT_CODE_LENGTH) {
      state.phase = "done";
      state.winner = seat;
      state.notice = `Player ${seat} cracked all 5 exact positions!`;
    } else {
      state.currentTurn = seat === 1 ? 2 : 1;
      state.notice = `Player ${seat} matched ${exactMatches} exact position${exactMatches === 1 ? "" : "s"}! Player ${state.currentTurn}'s turn.`;
    }
    return { ok: true };
  }

  return { ok: false, error: "Unknown action." };
}
