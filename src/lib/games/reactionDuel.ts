export const REACTION_MIN_DELAY_MS = 1500;
export const REACTION_MAX_DELAY_MS = 4000;
export const REACTION_GO_WINDOW_MS = 2000;
export const REACTION_TIE_WINDOW_MS = 35;
export const REACTION_MAX_EMPTY_ROUNDS = 3;
export const REACTION_DEFAULT_TARGET_SCORE = 3;

export type ReactionPhase = "waiting" | "ready" | "go" | "round-over";

export interface ReactionDuelState {
  round: number;
  targetScore: number;
  phase: ReactionPhase;
  p1Ready: boolean;
  p2Ready: boolean;
  goTimestamp: number | null;
  scheduledGoTime: number | null;
  pendingResolveAt: number | null;
  p1TapTime: number | null; // reaction time in ms, or -1 for false start
  p2TapTime: number | null;
  p1ServerTapAt: number | null;
  p2ServerTapAt: number | null;
  p1LatencyMs: number | null;
  p2LatencyMs: number | null;
  roundWinner: 1 | 2 | "draw" | null;
  roundOutcomeReason?: string;
  consecutiveEmptyRounds: number;
  isCasual: boolean;
}

export interface ReactionMatchTransition {
  state: ReactionDuelState;
  scores: { p1: number; p2: number };
  matchEnded: boolean;
  matchWinner: 1 | 2 | "draw" | null;
  winReason?: string;
  changed: boolean;
}

export function createReactionDuelState(
  targetScore = REACTION_DEFAULT_TARGET_SCORE
): ReactionDuelState {
  return {
    round: 1,
    targetScore,
    phase: "waiting",
    p1Ready: false,
    p2Ready: false,
    goTimestamp: null,
    scheduledGoTime: null,
    pendingResolveAt: null,
    p1TapTime: null,
    p2TapTime: null,
    p1ServerTapAt: null,
    p2ServerTapAt: null,
    p1LatencyMs: null,
    p2LatencyMs: null,
    roundWinner: null,
    consecutiveEmptyRounds: 0,
    isCasual: true,
  };
}

export function computeGoDelayMs(randomUnit = Math.random()): number {
  const clamped = Math.min(0.999999, Math.max(0, randomUnit));
  return (
    REACTION_MIN_DELAY_MS +
    Math.floor(clamped * (REACTION_MAX_DELAY_MS - REACTION_MIN_DELAY_MS))
  );
}

export function startScheduledReactionRound(
  state: ReactionDuelState,
  nowMs: number,
  randomUnit = Math.random(),
  incrementRound = false
): ReactionDuelState {
  const delay = computeGoDelayMs(randomUnit);
  return {
    ...state,
    round: incrementRound ? state.round + 1 : state.round,
    phase: "ready",
    p1Ready: false,
    p2Ready: false,
    goTimestamp: null,
    scheduledGoTime: nowMs + delay,
    pendingResolveAt: null,
    p1TapTime: null,
    p2TapTime: null,
    p1ServerTapAt: null,
    p2ServerTapAt: null,
    p1LatencyMs: null,
    p2LatencyMs: null,
    roundWinner: null,
    roundOutcomeReason: undefined,
  };
}

export function readyUpReactionRound(
  state: ReactionDuelState,
  playerNumber: 1 | 2,
  nowMs: number,
  randomUnit = Math.random()
): { state: ReactionDuelState; started: boolean } {
  if (state.phase !== "waiting" && state.phase !== "round-over") {
    return { state, started: false };
  }

  const next: ReactionDuelState = {
    ...state,
    p1Ready: playerNumber === 1 ? true : state.p1Ready,
    p2Ready: playerNumber === 2 ? true : state.p2Ready,
  };

  if (next.p1Ready && next.p2Ready) {
    const startedState = startScheduledReactionRound(
      next,
      nowMs,
      randomUnit,
      state.phase === "round-over"
    );
    return { state: startedState, started: true };
  }

  return { state: next, started: false };
}

function resolveGoRound(
  state: ReactionDuelState,
  scores: { p1: number; p2: number },
  playerNames?: { p1?: string; p2?: string }
): ReactionMatchTransition {
  const p1At = state.p1ServerTapAt;
  const p2At = state.p2ServerTapAt;
  const nextScores = { ...scores };
  const p1Label = playerNames?.p1 || "Player 1";
  const p2Label = playerNames?.p2 || "Player 2";

  // Both tapped
  if (p1At !== null && p2At !== null) {
    const diff = Math.abs(p1At - p2At);
    if (diff <= REACTION_TIE_WINDOW_MS) {
      return {
        state: {
          ...state,
          phase: "round-over",
          pendingResolveAt: null,
          roundWinner: "draw",
          roundOutcomeReason: `Photo finish (${diff} ms apart, within ${REACTION_TIE_WINDOW_MS} ms) — replay round!`,
          consecutiveEmptyRounds: 0,
        },
        scores: nextScores,
        matchEnded: false,
        matchWinner: null,
        changed: true,
      };
    }

    const winner: 1 | 2 = p1At < p2At ? 1 : 2;
    nextScores[winner === 1 ? "p1" : "p2"] += 1;
    const winnerName = winner === 1 ? p1Label : p2Label;
    const matchEnded = nextScores[winner === 1 ? "p1" : "p2"] >= state.targetScore;
    return {
      state: {
        ...state,
        phase: "round-over",
        pendingResolveAt: null,
        roundWinner: winner,
        roundOutcomeReason: `${winnerName} tapped ${diff} ms faster!`,
        consecutiveEmptyRounds: 0,
      },
      scores: nextScores,
      matchEnded,
      matchWinner: matchEnded ? winner : null,
      winReason: matchEnded
        ? `${winnerName} won the Reaction Duel (${nextScores.p1}–${nextScores.p2})!`
        : undefined,
      changed: true,
    };
  }

  // Only one tapped
  if (p1At !== null || p2At !== null) {
    const winner: 1 | 2 = p1At !== null ? 1 : 2;
    nextScores[winner === 1 ? "p1" : "p2"] += 1;
    const winnerName = winner === 1 ? p1Label : p2Label;
    const matchEnded = nextScores[winner === 1 ? "p1" : "p2"] >= state.targetScore;
    return {
      state: {
        ...state,
        phase: "round-over",
        pendingResolveAt: null,
        roundWinner: winner,
        roundOutcomeReason: `${winnerName} tapped while opponent timed out!`,
        consecutiveEmptyRounds: 0,
      },
      scores: nextScores,
      matchEnded,
      matchWinner: matchEnded ? winner : null,
      winReason: matchEnded
        ? `${winnerName} won the Reaction Duel (${nextScores.p1}–${nextScores.p2})!`
        : undefined,
      changed: true,
    };
  }

  // Neither tapped -> timeout replay; end idle sessions after 3 empty rounds
  const emptyCount = state.consecutiveEmptyRounds + 1;
  const idleEnded = emptyCount >= REACTION_MAX_EMPTY_ROUNDS;
  return {
    state: {
      ...state,
      phase: "round-over",
      pendingResolveAt: null,
      roundWinner: "draw",
      roundOutcomeReason: idleEnded
        ? "Three empty rounds in a row — idle session ended."
        : `Both timed out (2.0s) — replay round! (${emptyCount}/${REACTION_MAX_EMPTY_ROUNDS} idle)`,
      consecutiveEmptyRounds: emptyCount,
    },
    scores: nextScores,
    matchEnded: idleEnded,
    matchWinner: idleEnded ? "draw" : null,
    winReason: idleEnded ? "Session ended after 3 consecutive idle rounds." : undefined,
    changed: true,
  };
}

export function advanceReactionDuelClock(
  state: ReactionDuelState,
  scores: { p1: number; p2: number },
  nowMs: number,
  playerNames?: { p1?: string; p2?: string }
): ReactionMatchTransition {
  let current = state;
  let changed = false;

  if (
    current.phase === "ready" &&
    current.scheduledGoTime !== null &&
    nowMs >= current.scheduledGoTime
  ) {
    current = {
      ...current,
      phase: "go",
      goTimestamp: current.scheduledGoTime,
      pendingResolveAt: current.scheduledGoTime + REACTION_GO_WINDOW_MS,
    };
    changed = true;
  }

  if (
    current.phase === "go" &&
    current.pendingResolveAt !== null &&
    nowMs >= current.pendingResolveAt
  ) {
    const resolved = resolveGoRound(current, scores, playerNames);
    return { ...resolved, changed: true };
  }

  return {
    state: current,
    scores: { ...scores },
    matchEnded: false,
    matchWinner: null,
    changed,
  };
}

export function submitReactionTap(
  state: ReactionDuelState,
  scores: { p1: number; p2: number },
  playerNumber: 1 | 2,
  nowMs: number,
  options?: {
    playerNames?: { p1?: string; p2?: string };
    clientReactionMs?: number;
  }
): ReactionMatchTransition {
  const advanced = advanceReactionDuelClock(state, scores, nowMs, options?.playerNames);
  if (advanced.matchEnded) return advanced;

  const cur = advanced.state;
  const p1Label = options?.playerNames?.p1 || "Player 1";
  const p2Label = options?.playerNames?.p2 || "Player 2";

  // False start during "ready" forfeits the round
  if (cur.phase === "ready") {
    const opponent: 1 | 2 = playerNumber === 1 ? 2 : 1;
    const nextScores = { ...advanced.scores };
    nextScores[opponent === 1 ? "p1" : "p2"] += 1;
    const offenderName = playerNumber === 1 ? p1Label : p2Label;
    const winnerName = opponent === 1 ? p1Label : p2Label;
    const matchEnded = nextScores[opponent === 1 ? "p1" : "p2"] >= cur.targetScore;

    return {
      state: {
        ...cur,
        phase: "round-over",
        pendingResolveAt: null,
        p1TapTime: playerNumber === 1 ? -1 : cur.p1TapTime,
        p2TapTime: playerNumber === 2 ? -1 : cur.p2TapTime,
        roundWinner: opponent,
        roundOutcomeReason: `False start by ${offenderName}! ${winnerName} takes the round.`,
        consecutiveEmptyRounds: 0,
      },
      scores: nextScores,
      matchEnded,
      matchWinner: matchEnded ? opponent : null,
      winReason: matchEnded
        ? `${winnerName} won the Reaction Duel (${nextScores.p1}–${nextScores.p2})!`
        : undefined,
      changed: true,
    };
  }

  if (cur.phase === "go" && cur.goTimestamp !== null) {
    // Accept only the first new input per player
    const alreadyTapped =
      (playerNumber === 1 && cur.p1ServerTapAt !== null) ||
      (playerNumber === 2 && cur.p2ServerTapAt !== null);
    if (alreadyTapped) {
      return advanced;
    }

    const serverReactionMs = Math.max(1, Math.round(nowMs - cur.goTimestamp));
    const clientHint =
      typeof options?.clientReactionMs === "number" &&
      Number.isFinite(options.clientReactionMs) &&
      options.clientReactionMs > 0
        ? Math.max(0, serverReactionMs - Math.round(options.clientReactionMs))
        : null;

    const updated: ReactionDuelState = {
      ...cur,
      p1TapTime: playerNumber === 1 ? serverReactionMs : cur.p1TapTime,
      p2TapTime: playerNumber === 2 ? serverReactionMs : cur.p2TapTime,
      p1ServerTapAt: playerNumber === 1 ? nowMs : cur.p1ServerTapAt,
      p2ServerTapAt: playerNumber === 2 ? nowMs : cur.p2ServerTapAt,
      p1LatencyMs: playerNumber === 1 ? clientHint : cur.p1LatencyMs,
      p2LatencyMs: playerNumber === 2 ? clientHint : cur.p2LatencyMs,
    };

    // If both players tapped, resolve immediately (checks 35 ms tie rule)
    if (updated.p1ServerTapAt !== null && updated.p2ServerTapAt !== null) {
      return resolveGoRound(updated, advanced.scores, options?.playerNames);
    }

    // Otherwise keep round open for up to 35 ms (bounded by the 2s GO close deadline)
    const goClose = cur.goTimestamp + REACTION_GO_WINDOW_MS;
    const tieClose = nowMs + REACTION_TIE_WINDOW_MS;
    updated.pendingResolveAt = Math.min(goClose, tieClose);

    return {
      state: updated,
      scores: advanced.scores,
      matchEnded: false,
      matchWinner: null,
      changed: true,
    };
  }

  return advanced;
}
