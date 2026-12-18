import { randomStream } from "./run";
import {
  buildProgressiveHintMask,
  evaluateGuessAgainstWord,
  findWordEntry,
  formatWordLengths,
  getRevealableIndices,
  normalizeGuessText,
  sampleWordChoices,
  type WordCategory,
  type WordDifficulty,
  type WordLanguage,
} from "./drawGuessWords";

export const DRAW_LOGICAL_WIDTH = 1000;
export const DRAW_LOGICAL_HEIGHT = 625;
export const MAX_STROKES_PER_TURN = 250;

export type DrawTool = "pencil" | "brush" | "eraser" | "fill" | "line" | "rect" | "circle";

export interface DrawPoint {
  x: number; // normalized [0, 1]
  y: number; // normalized [0, 1]
  p?: number; // pressure [0, 1]
}

export type DrawStrokeOperation =
  | {
      opId: string;
      turnId: number;
      seq: number;
      kind: "stroke";
      tool: "pencil" | "brush" | "eraser";
      color: string;
      size: number; // px in logical 1000-wide coordinate space
      points: DrawPoint[];
    }
  | {
      opId: string;
      turnId: number;
      seq: number;
      kind: "shape";
      tool: "line" | "rect" | "circle";
      color: string;
      size: number;
      from: DrawPoint;
      to: DrawPoint;
    }
  | {
      opId: string;
      turnId: number;
      seq: number;
      kind: "fill";
      color: string;
      x: number;
      y: number;
    }
  | {
      opId: string;
      turnId: number;
      seq: number;
      kind: "clear";
    };

export type DrawWireDelta =
  | {
      type: "stroke:start";
      turnId: number;
      opId: string;
      seq: number;
      tool: "pencil" | "brush" | "eraser";
      color: string;
      size: number;
      point: DrawPoint;
    }
  | {
      type: "stroke:points";
      turnId: number;
      opId: string;
      seq: number;
      points: DrawPoint[];
    }
  | {
      type: "stroke:end";
      turnId: number;
      opId: string;
      seq: number;
    }
  | {
      type: "canvas:shape";
      turnId: number;
      opId: string;
      seq: number;
      tool: "line" | "rect" | "circle";
      color: string;
      size: number;
      from: DrawPoint;
      to: DrawPoint;
    }
  | {
      type: "canvas:fill";
      turnId: number;
      opId: string;
      seq: number;
      x: number;
      y: number;
      color: string;
    }
  | {
      type: "canvas:undo";
      turnId: number;
      seq: number;
    }
  | {
      type: "canvas:redo";
      turnId: number;
      seq: number;
    }
  | {
      type: "canvas:clear";
      turnId: number;
      seq: number;
    }
  | {
      type: "reaction";
      id: string;
      seat: number;
      senderName: string;
      emoji: string;
      timestamp: number;
    };

export interface DrawGuessConfig {
  rounds: number; // 2..10
  drawTimeSeconds: number; // 30..180
  difficulty: WordDifficulty;
  category: WordCategory;
  language: WordLanguage;
  customWords: string[];
  hintsCount: number; // 0..4
}

export interface DrawGuessFeedMessage {
  id: string;
  kind: "system" | "chat" | "correct" | "close" | "join" | "leave";
  seat?: number;
  senderName?: string;
  text: string;
  points?: number;
  timestamp: number;
}

export interface TurnScoreRecord {
  seat: number;
  points: number;
  solvedAtMs?: number;
}

export interface DrawGuessTurnSummary {
  revealedWord: string;
  category: string;
  drawerSeat: number;
  drawerPoints: number;
  fastestGuesserSeat: number | null;
  fastestMs: number | null;
  deltas: Record<number, number>;
  nextDrawerSeat: number | null;
  reason: "all_guessed" | "time_up" | "drawer_left";
}

export interface DrawGuessState {
  id: string;
  config: DrawGuessConfig;
  phase: "countdown" | "choosing" | "drawing" | "turn_result" | "done";
  round: number; // 1..config.rounds
  maxRounds: number;
  turnIndex: number; // 1-based global turn
  turnId: number;
  totalTurns: number;
  until: number;
  turnStartedAt: number;
  phaseDurationMs: number;

  players: number[]; // active competitor seats in rotation order
  spectators: number[]; // spectator-only seats
  scores: Record<number, number>;
  correctGuessesCount: Record<number, number>;
  reactionCountsByTurn: Record<number, number>;

  drawerSeat: number;
  wordHint: string;
  wordLengthLabel: string;
  wordCategory: string;
  /** ONLY visible to active drawer OR after turn ends */
  secretWord: string | null;
  /** ONLY visible to active drawer during phase==="choosing" */
  wordChoices: string[] | null;

  solvedSeats: number[];
  solvedTimestamps: Record<number, number>;
  revealedHintIndices: number[];
  hintsGiven: number;

  // Authoritative bounded drawing stack for the active turn
  operations: DrawStrokeOperation[];
  undoneOperations: DrawStrokeOperation[];
  canvasReactionCount: number;

  lastTurnSummary: DrawGuessTurnSummary | null;
  bestTurnInfo: {
    turnId: number;
    drawerSeat: number;
    word: string;
    reactions: number;
  } | null;
  winners: number[];
  notice: string;
  feed: DrawGuessFeedMessage[];
}

interface DrawGuessSecret {
  rng: () => number;
  secretWord: string;
  wordChoices: string[];
  usedWords: Set<string>;
  solved: Set<number>;
  allEligibleAtStart: number[];
  turnDeltas: Record<number, number>;
  nextHintAt: number[];
  seenClientOps: Set<string>;
  drawerTurnOrder: number[];
  drawerCursor: number;
  pendingStartAfterCountdown: boolean;
  lastReactionBySeat: Map<number, number>;
  lastChatBySeat: Map<number, number>;
}

const drawGuessSecrets = new WeakMap<DrawGuessState, DrawGuessSecret>();

export const ALLOWED_REACTIONS = ["👍", "😂", "❤️", "🔥", "👏", "🤯"] as const;

export function sanitizeHexColor(raw: unknown): string {
  const s = String(raw || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toLowerCase();
  }
  return "#090b10";
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(Math.max(0, Math.min(1, val)) * 10000) / 10000;
}

function clampBrushSize(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 6;
  return Math.max(1, Math.min(48, Math.round(n)));
}

export function normalizeDrawGuessConfig(partial?: Partial<DrawGuessConfig>): DrawGuessConfig {
  const rounds = Math.max(2, Math.min(10, Math.round(Number(partial?.rounds) || 3)));
  const drawTimeSeconds = Math.max(
    30,
    Math.min(180, Math.round(Number(partial?.drawTimeSeconds) || 80))
  );
  const hintsCount = Math.max(0, Math.min(4, Math.round(partial?.hintsCount ?? 2)));
  const difficulty: WordDifficulty =
    partial?.difficulty === "easy" ||
    partial?.difficulty === "medium" ||
    partial?.difficulty === "hard" ||
    partial?.difficulty === "mixed"
      ? partial.difficulty
      : "mixed";
  const category: WordCategory = partial?.category || "all";
  const language: WordLanguage =
    partial?.language === "es" || partial?.language === "fr" || partial?.language === "en"
      ? partial.language
      : "en";
  const customWords = Array.isArray(partial?.customWords)
    ? partial.customWords.map((w) => String(w).trim()).filter(Boolean).slice(0, 60)
    : [];

  return {
    rounds,
    drawTimeSeconds,
    difficulty,
    category,
    language,
    customWords,
    hintsCount,
  };
}

/**
 * Server-authoritative speed-weighted guess scoring formula:
 *   100 + floor(400 * remainingTime / totalTime) -> clamped [100, 500]
 */
export function computeGuesserPoints(remainingMs: number, totalTimeMs: number): number {
  if (totalTimeMs <= 0) return 100;
  const clampedRatio = Math.max(0, Math.min(1, remainingMs / totalTimeMs));
  return Math.max(100, Math.min(500, 100 + Math.floor(400 * clampedRatio)));
}

/**
 * Drawer earns +50 points per unique correct guesser, plus a +50 completion bonus
 * when every eligible non-drawer active player guesses the word.
 */
export function computeDrawerTurnBonus(
  uniqueGuessersCount: number,
  eligibleGuessersCount: number
): number {
  if (uniqueGuessersCount <= 0) return 0;
  const perGuess = uniqueGuessersCount * 50;
  const allGuessedBonus =
    eligibleGuessersCount > 0 && uniqueGuessersCount >= eligibleGuessersCount ? 50 : 0;
  return perGuess + allGuessedBonus;
}

function pushFeed(s: DrawGuessState, msg: Omit<DrawGuessFeedMessage, "id">) {
  s.feed.push({
    ...msg,
    id: `dg_${msg.timestamp}_${Math.random().toString(36).slice(2, 7)}`,
  });
  if (s.feed.length > 80) {
    s.feed.splice(0, s.feed.length - 80);
  }
}

export function createDrawGuessState(
  players: number[],
  rawConfig: Partial<DrawGuessConfig> | undefined,
  now: number,
  seed: number
): DrawGuessState {
  const config = normalizeDrawGuessConfig(rawConfig);
  const rng = randomStream(seed);
  const sortedPlayers = [...players].sort((a, b) => a - b);
  const scores = Object.fromEntries(sortedPlayers.map((p) => [p, 0]));
  const correctGuessesCount = Object.fromEntries(sortedPlayers.map((p) => [p, 0]));

  const state: DrawGuessState = {
    id: crypto.randomUUID(),
    config,
    phase: "countdown",
    round: 1,
    maxRounds: config.rounds,
    turnIndex: 0,
    turnId: 0,
    totalTurns: Math.max(1, sortedPlayers.length) * config.rounds,
    until: now + 3200,
    turnStartedAt: now,
    phaseDurationMs: 3200,
    players: sortedPlayers,
    spectators: [],
    scores,
    correctGuessesCount,
    reactionCountsByTurn: {},
    drawerSeat: sortedPlayers[0] ?? 1,
    wordHint: "",
    wordLengthLabel: "",
    wordCategory: "",
    secretWord: null,
    wordChoices: null,
    solvedSeats: [],
    solvedTimestamps: {},
    revealedHintIndices: [],
    hintsGiven: 0,
    operations: [],
    undoneOperations: [],
    canvasReactionCount: 0,
    lastTurnSummary: null,
    bestTurnInfo: null,
    winners: [],
    notice: "Get ready! Match starting…",
    feed: [],
  };

  drawGuessSecrets.set(state, {
    rng,
    secretWord: "",
    wordChoices: [],
    usedWords: new Set(),
    solved: new Set(),
    allEligibleAtStart: sortedPlayers,
    turnDeltas: {},
    nextHintAt: [],
    seenClientOps: new Set(),
    drawerTurnOrder: sortedPlayers,
    drawerCursor: 0,
    pendingStartAfterCountdown: true,
    lastReactionBySeat: new Map(),
    lastChatBySeat: new Map(),
  });

  pushFeed(state, {
    kind: "system",
    text: `Match starting — ${config.rounds} rounds, ${config.drawTimeSeconds}s per turn!`,
    timestamp: now,
  });

  return state;
}

function beginWordSelectionTurn(s: DrawGuessState, now: number) {
  const sec = drawGuessSecrets.get(s);
  if (!sec) return;

  if (s.players.length < 2) {
    finalizeMatch(s, now, "Not enough active players to continue.");
    return;
  }

  // Advance round / turn cursor
  if (sec.pendingStartAfterCountdown) {
    sec.pendingStartAfterCountdown = false;
    s.round = 1;
    sec.drawerCursor = 0;
  } else {
    sec.drawerCursor += 1;
    if (sec.drawerCursor >= s.players.length) {
      sec.drawerCursor = 0;
      s.round += 1;
    }
  }

  if (s.round > s.maxRounds) {
    finalizeMatch(s, now, "All drawing rounds completed!");
    return;
  }

  s.turnIndex += 1;
  s.turnId += 1;
  s.totalTurns = s.players.length * s.maxRounds;
  s.drawerSeat = s.players[sec.drawerCursor % s.players.length];

  const sampled = sampleWordChoices(
    {
      category: s.config.category,
      difficulty: s.config.difficulty,
      language: s.config.language,
      customWords: s.config.customWords,
    },
    sec.usedWords,
    sec.rng,
    3
  );
  if (sampled.poolExhausted) {
    sec.usedWords.clear();
  }

  sec.wordChoices = sampled.choices.map((c) => c.word);
  sec.secretWord = "";
  sec.solved.clear();
  sec.allEligibleAtStart = s.players.filter((p) => p !== s.drawerSeat);
  sec.turnDeltas = Object.fromEntries(s.players.map((p) => [p, 0]));
  sec.nextHintAt = [];
  sec.seenClientOps.clear();

  s.phase = "choosing";
  s.phaseDurationMs = 12_000;
  s.until = now + 12_000;
  s.turnStartedAt = now;
  s.wordChoices = [...sec.wordChoices];
  s.secretWord = null;
  s.wordHint = "";
  s.wordLengthLabel = "";
  s.wordCategory = sampled.choices[0]?.category || "";
  s.solvedSeats = [];
  s.solvedTimestamps = {};
  s.revealedHintIndices = [];
  s.hintsGiven = 0;
  s.operations = [];
  s.undoneOperations = [];
  s.canvasReactionCount = 0;
  s.lastTurnSummary = null;
  s.notice = "Choosing a word…";

  pushFeed(s, {
    kind: "system",
    seat: s.drawerSeat,
    text: `is choosing a word for Round ${s.round}!`,
    timestamp: now,
  });
}

function lockWordAndStartDrawing(s: DrawGuessState, chosenWord: string, now: number) {
  const sec = drawGuessSecrets.get(s);
  if (!sec) return;

  sec.secretWord = chosenWord;
  sec.usedWords.add(normalizeGuessText(chosenWord));
  sec.wordChoices = [];
  s.wordChoices = null;
  s.secretWord = null; // Kept in sec only; sanitize injects for drawer

  const entry = findWordEntry(chosenWord);
  s.wordCategory = entry?.category || "custom";
  s.revealedHintIndices = [];
  s.hintsGiven = 0;
  s.wordHint = buildProgressiveHintMask(chosenWord, []);
  s.wordLengthLabel = formatWordLengths(chosenWord);

  const durationMs = s.config.drawTimeSeconds * 1000;
  s.phase = "drawing";
  s.turnStartedAt = now;
  s.phaseDurationMs = durationMs;
  s.until = now + durationMs;
  s.notice = "Draw & Guess!";

  // Schedule progressive hint reveals evenly across middle of drawing phase
  const revealable = getRevealableIndices(chosenWord);
  const maxHints = Math.min(
    s.config.hintsCount,
    Math.max(0, Math.floor(revealable.length * 0.5))
  );
  sec.nextHintAt = [];
  for (let i = 1; i <= maxHints; i++) {
    const ratio = 0.32 + ((i - 1) / Math.max(1, maxHints)) * 0.52;
    sec.nextHintAt.push(now + Math.round(durationMs * ratio));
  }

  pushFeed(s, {
    kind: "system",
    seat: s.drawerSeat,
    text: `is drawing now! (${s.wordLengthLabel} letters)`,
    timestamp: now,
  });
}

function endDrawingTurn(
  s: DrawGuessState,
  now: number,
  reason: DrawGuessTurnSummary["reason"]
) {
  const sec = drawGuessSecrets.get(s);
  if (!sec) return;

  const drawerBonus =
    reason === "drawer_left"
      ? 0
      : computeDrawerTurnBonus(sec.solved.size, sec.allEligibleAtStart.length);

  if (drawerBonus > 0) {
    s.scores[s.drawerSeat] = (s.scores[s.drawerSeat] ?? 0) + drawerBonus;
    sec.turnDeltas[s.drawerSeat] = (sec.turnDeltas[s.drawerSeat] ?? 0) + drawerBonus;
  }

  let fastestSeat: number | null = null;
  let fastestMs: number | null = null;
  for (const [seatKey, ts] of Object.entries(s.solvedTimestamps)) {
    const elapsed = Math.max(0, ts - s.turnStartedAt);
    if (fastestMs === null || elapsed < fastestMs) {
      fastestMs = elapsed;
      fastestSeat = Number(seatKey);
    }
  }

  // Track best drawing by reaction count
  if (
    s.canvasReactionCount > 0 &&
    (!s.bestTurnInfo || s.canvasReactionCount > s.bestTurnInfo.reactions)
  ) {
    s.bestTurnInfo = {
      turnId: s.turnId,
      drawerSeat: s.drawerSeat,
      word: sec.secretWord,
      reactions: s.canvasReactionCount,
    };
  }

  // Determine next drawer preview
  const isFinalTurn = s.round >= s.maxRounds && sec.drawerCursor + 1 >= s.players.length;
  const nextCursor = (sec.drawerCursor + 1) % Math.max(1, s.players.length);
  const nextDrawerSeat = isFinalTurn ? null : (s.players[nextCursor] ?? null);

  s.phase = "turn_result";
  s.phaseDurationMs = 4800;
  s.until = now + 4800;
  s.lastTurnSummary = {
    revealedWord: sec.secretWord,
    category: s.wordCategory,
    drawerSeat: s.drawerSeat,
    drawerPoints: drawerBonus,
    fastestGuesserSeat: fastestSeat,
    fastestMs,
    deltas: { ...sec.turnDeltas },
    nextDrawerSeat,
    reason,
  };
  s.wordHint = buildProgressiveHintMask(
    sec.secretWord,
    getRevealableIndices(sec.secretWord)
  );
  s.notice = `Word was: ${sec.secretWord}`;

  pushFeed(s, {
    kind: "system",
    text:
      reason === "all_guessed"
        ? `Everyone guessed "${sec.secretWord}"!`
        : reason === "drawer_left"
          ? `Drawer left. The word was "${sec.secretWord}".`
          : `Time's up! The word was "${sec.secretWord}".`,
    timestamp: now,
  });
}

function finalizeMatch(s: DrawGuessState, now: number, reason: string) {
  s.phase = "done";
  s.until = now;
  const best = s.players.length > 0 ? Math.max(...s.players.map((p) => s.scores[p] ?? 0)) : 0;
  s.winners = s.players.filter((p) => (s.scores[p] ?? 0) === best);
  s.notice = reason;
  pushFeed(s, {
    kind: "system",
    text: reason,
    timestamp: now,
  });
}

export function getNextDrawGuessWakeup(s: DrawGuessState): number {
  if (s.phase === "done") return Number.MAX_SAFE_INTEGER;
  const sec = drawGuessSecrets.get(s);
  if (s.phase === "drawing" && sec && sec.nextHintAt.length > 0) {
    return Math.min(s.until, sec.nextHintAt[0]);
  }
  return s.until;
}

export function sanitizeDrawGuessForViewer(
  state: DrawGuessState,
  viewerSeat?: number
): DrawGuessState {
  const sec = drawGuessSecrets.get(state);
  const isReveal = state.phase === "turn_result" || state.phase === "done";
  const isDrawer = viewerSeat !== undefined && viewerSeat === state.drawerSeat;

  return {
    ...state,
    config: { ...state.config, customWords: [...state.config.customWords] },
    players: [...state.players],
    spectators: [...state.spectators],
    scores: { ...state.scores },
    correctGuessesCount: { ...state.correctGuessesCount },
    reactionCountsByTurn: { ...state.reactionCountsByTurn },
    solvedSeats: [...state.solvedSeats],
    solvedTimestamps: { ...state.solvedTimestamps },
    revealedHintIndices: [...state.revealedHintIndices],
    operations: [...state.operations],
    undoneOperations: isDrawer ? [...state.undoneOperations] : [],
    winners: [...state.winners],
    feed: [...state.feed],
    // STRICT SECRET PROTECTION: non-drawer guessers & spectators NEVER see secretWord or wordChoices before turn_result/done
    secretWord:
      isReveal || isDrawer
        ? sec?.secretWord || state.lastTurnSummary?.revealedWord || null
        : null,
    wordChoices:
      state.phase === "choosing" && isDrawer && sec?.wordChoices.length
        ? [...sec.wordChoices]
        : null,
  };
}

export function tickDrawGuessState(s: DrawGuessState, now: number): boolean {
  const sec = drawGuessSecrets.get(s);
  if (!sec || s.phase === "done") return false;

  // Check progressive hint reveals first during drawing phase
  let mutated = false;
  if (s.phase === "drawing" && sec.nextHintAt.length > 0 && now < s.until) {
    while (sec.nextHintAt.length > 0 && now >= sec.nextHintAt[0]) {
      sec.nextHintAt.shift();
      const candidates = getRevealableIndices(sec.secretWord).filter(
        (idx) => !s.revealedHintIndices.includes(idx)
      );
      if (candidates.length > 1) {
        const pickIdx = candidates[Math.floor(sec.rng() * candidates.length) % candidates.length];
        s.revealedHintIndices.push(pickIdx);
        s.hintsGiven += 1;
        s.wordHint = buildProgressiveHintMask(sec.secretWord, s.revealedHintIndices);
        mutated = true;
      }
    }
  }

  if (now < s.until) {
    return mutated;
  }

  if (s.phase === "countdown") {
    beginWordSelectionTurn(s, now);
    return true;
  }

  if (s.phase === "choosing") {
    const autoWord =
      sec.wordChoices[Math.floor(sec.rng() * sec.wordChoices.length)] ||
      sec.wordChoices[0] ||
      "Rainbow";
    lockWordAndStartDrawing(s, autoWord, now);
    return true;
  }

  if (s.phase === "drawing") {
    endDrawingTurn(s, now, "time_up");
    return true;
  }

  if (s.phase === "turn_result") {
    beginWordSelectionTurn(s, now);
    return true;
  }

  return mutated;
}

export interface DrawGuessActionOutcome {
  ok: boolean;
  error?: string;
  structuralChange?: boolean;
  drawDeltas?: DrawWireDelta[];
  privateFeedback?: { kind: "close" | "spoiler"; message: string };
}

export function handleDrawGuessAction(
  s: DrawGuessState,
  seat: number,
  playerName: string,
  action: string,
  payload: Record<string, unknown> | undefined,
  now: number,
  playerMuted = false
): DrawGuessActionOutcome {
  const sec = drawGuessSecrets.get(s);
  if (!sec) return { ok: false, error: "Game secrets unavailable." };
  if (s.phase === "done") return { ok: false, error: "Match already finished." };

  const isCompetitor = s.players.includes(seat);
  const isSpectator = s.spectators.includes(seat);
  if (!isCompetitor && !isSpectator) {
    return { ok: false, error: "You are not seated in this match." };
  }

  // 1. Word selection by active drawer
  if (action === "choose_word") {
    if (s.phase !== "choosing" || s.drawerSeat !== seat) {
      return { ok: false, error: "It is not your turn to choose a word." };
    }
    const word = String(payload?.word || "").trim();
    const matched = sec.wordChoices.find((w) => w === word);
    if (!matched) {
      return { ok: false, error: "Pick one of the three available words." };
    }
    lockWordAndStartDrawing(s, matched, now);
    return { ok: true, structuralChange: true };
  }

  // 2. Drawing commands (only validated active drawer during drawing phase)
  if (action === "draw_commands") {
    if (s.phase !== "drawing" || s.drawerSeat !== seat) {
      return { ok: false, error: "Only the active drawer can draw." };
    }
    const turnId = Number(payload?.turnId);
    if (Number.isFinite(turnId) && turnId !== s.turnId) {
      return { ok: false, error: "Stale turn drawing command ignored." };
    }
    const rawCommands = Array.isArray(payload?.commands) ? payload.commands : [];
    const emitted: DrawWireDelta[] = [];

    for (const raw of rawCommands) {
      if (!raw || typeof raw !== "object") continue;
      const cmd = raw as Record<string, unknown>;
      const type = String(cmd.type || "");
      const seq = Number(cmd.seq) || 0;
      const opId = String(cmd.opId || "");
      const dedupeKey = `${type}:${opId}:${seq}`;
      if (opId && sec.seenClientOps.has(dedupeKey)) {
        continue;
      }
      if (opId) {
        sec.seenClientOps.add(dedupeKey);
        if (sec.seenClientOps.size > 4000) sec.seenClientOps.clear();
      }

      if (type === "stroke:start") {
        if (s.operations.length >= MAX_STROKES_PER_TURN) {
          s.operations.shift();
        }
        const ptRaw = (cmd.point as Record<string, unknown>) || {};
        const point: DrawPoint = {
          x: clamp01(Number(ptRaw.x)),
          y: clamp01(Number(ptRaw.y)),
          p: ptRaw.p !== undefined ? clamp01(Number(ptRaw.p)) : undefined,
        };
        const tool =
          cmd.tool === "pencil" || cmd.tool === "eraser" ? cmd.tool : ("brush" as const);
        const color = tool === "eraser" ? "#ffffff" : sanitizeHexColor(cmd.color);
        const size = clampBrushSize(cmd.size);

        s.operations.push({
          opId,
          turnId: s.turnId,
          seq,
          kind: "stroke",
          tool,
          color,
          size,
          points: [point],
        });
        s.undoneOperations = [];
        emitted.push({
          type: "stroke:start",
          turnId: s.turnId,
          opId,
          seq,
          tool,
          color,
          size,
          point,
        });
      } else if (type === "stroke:points") {
        const ptsRaw = Array.isArray(cmd.points) ? cmd.points : [];
        const cleanPts: DrawPoint[] = [];
        for (const item of ptsRaw.slice(0, 80)) {
          if (!item || typeof item !== "object") continue;
          const pr = item as Record<string, unknown>;
          cleanPts.push({
            x: clamp01(Number(pr.x)),
            y: clamp01(Number(pr.y)),
            p: pr.p !== undefined ? clamp01(Number(pr.p)) : undefined,
          });
        }
        if (cleanPts.length === 0) continue;

        const targetOp = s.operations.findLast(
          (o) => o.kind === "stroke" && o.opId === opId
        );
        if (targetOp && targetOp.kind === "stroke") {
          for (const pt of cleanPts) {
            if (targetOp.points.length < 1500) targetOp.points.push(pt);
          }
        }
        emitted.push({
          type: "stroke:points",
          turnId: s.turnId,
          opId,
          seq,
          points: cleanPts,
        });
      } else if (type === "stroke:end") {
        emitted.push({ type: "stroke:end", turnId: s.turnId, opId, seq });
      } else if (type === "canvas:shape") {
        if (s.operations.length >= MAX_STROKES_PER_TURN) {
          s.operations.shift();
        }
        const tool =
          cmd.tool === "line" || cmd.tool === "rect" || cmd.tool === "circle"
            ? cmd.tool
            : ("line" as const);
        const fromR = (cmd.from as Record<string, unknown>) || {};
        const toR = (cmd.to as Record<string, unknown>) || {};
        const from: DrawPoint = { x: clamp01(Number(fromR.x)), y: clamp01(Number(fromR.y)) };
        const to: DrawPoint = { x: clamp01(Number(toR.x)), y: clamp01(Number(toR.y)) };
        const color = sanitizeHexColor(cmd.color);
        const size = clampBrushSize(cmd.size);

        s.operations.push({
          opId,
          turnId: s.turnId,
          seq,
          kind: "shape",
          tool,
          color,
          size,
          from,
          to,
        });
        s.undoneOperations = [];
        emitted.push({
          type: "canvas:shape",
          turnId: s.turnId,
          opId,
          seq,
          tool,
          color,
          size,
          from,
          to,
        });
      } else if (type === "canvas:fill") {
        if (s.operations.length >= MAX_STROKES_PER_TURN) {
          s.operations.shift();
        }
        const x = clamp01(Number(cmd.x));
        const y = clamp01(Number(cmd.y));
        const color = sanitizeHexColor(cmd.color);
        s.operations.push({ opId, turnId: s.turnId, seq, kind: "fill", x, y, color });
        s.undoneOperations = [];
        emitted.push({ type: "canvas:fill", turnId: s.turnId, opId, seq, x, y, color });
      } else if (type === "canvas:undo") {
        if (s.operations.length > 0) {
          const popped = s.operations.pop()!;
          s.undoneOperations.push(popped);
          if (s.undoneOperations.length > 80) s.undoneOperations.shift();
          emitted.push({ type: "canvas:undo", turnId: s.turnId, seq });
        }
      } else if (type === "canvas:redo") {
        if (s.undoneOperations.length > 0) {
          const restored = s.undoneOperations.pop()!;
          s.operations.push(restored);
          emitted.push({ type: "canvas:redo", turnId: s.turnId, seq });
        }
      } else if (type === "canvas:clear") {
        if (s.operations.length >= MAX_STROKES_PER_TURN) {
          s.operations.shift();
        }
        s.operations.push({ opId: opId || `clr_${seq}`, turnId: s.turnId, seq, kind: "clear" });
        s.undoneOperations = [];
        emitted.push({ type: "canvas:clear", turnId: s.turnId, seq });
      }
    }

    return { ok: true, structuralChange: false, drawDeltas: emitted };
  }

  // 3. Emoji reaction (rate-limited, non-blocking)
  if (action === "send_reaction") {
    const emoji = String(payload?.emoji || "");
    if (!(ALLOWED_REACTIONS as readonly string[]).includes(emoji)) {
      return { ok: false, error: "Invalid reaction." };
    }
    const lastTs = sec.lastReactionBySeat.get(seat) ?? 0;
    if (now - lastTs < 1100) {
      return { ok: false, error: "Slow down reactions a moment." };
    }
    sec.lastReactionBySeat.set(seat, now);
    if (s.phase === "drawing") {
      s.canvasReactionCount += 1;
      s.reactionCountsByTurn[s.turnId] = (s.reactionCountsByTurn[s.turnId] ?? 0) + 1;
    }
    return {
      ok: true,
      structuralChange: false,
      drawDeltas: [
        {
          type: "reaction",
          id: `rx_${now}_${Math.random().toString(36).slice(2, 6)}`,
          seat,
          senderName: playerName,
          emoji,
          timestamp: now,
        },
      ],
    };
  }

  // 4. Unified Live Chat + Guess Validation
  if (action === "submit_guess_or_chat" || action === "guess_word" || action === "send_chat") {
    if (playerMuted) {
      return { ok: false, error: "You have been muted by the host." };
    }
    const raw = String(payload?.guess ?? payload?.text ?? "")
      .replace(/[\r\n\t]+/g, " ")
      .trim()
      .slice(0, 120);
    if (!raw) return { ok: false, error: "Empty message." };

    const lastChat = sec.lastChatBySeat.get(seat) ?? 0;
    if (now - lastChat < 450) {
      return { ok: false, error: "Sending messages too quickly." };
    }
    sec.lastChatBySeat.set(seat, now);

    // During active drawing turn, check guesses strictly on the server
    if (s.phase === "drawing" && sec.secretWord) {
      const verdict = evaluateGuessAgainstWord(raw, sec.secretWord);

      // Drawer cannot spoil the secret word or close spelling
      if (seat === s.drawerSeat) {
        if (verdict !== "wrong") {
          return {
            ok: false,
            error: "Don't spoil your own word!",
            privateFeedback: { kind: "spoiler", message: "You cannot type the secret word while drawing." },
          };
        }
        pushFeed(s, { kind: "chat", seat, senderName: playerName, text: raw, timestamp: now });
        return { ok: true, structuralChange: true };
      }

      // Spectators & already-solved players cannot earn points or spoil answers
      if (isSpectator || sec.solved.has(seat)) {
        if (verdict !== "wrong") {
          return {
            ok: false,
            error: isSpectator
              ? "Spectators cannot reveal the secret word."
              : "You already guessed it — no spoiling!",
            privateFeedback: {
              kind: "spoiler",
              message: isSpectator ? "Spectators can't spoil!" : "You already guessed the word!",
            },
          };
        }
        pushFeed(s, { kind: "chat", seat, senderName: playerName, text: raw, timestamp: now });
        return { ok: true, structuralChange: true };
      }

      // Active eligible guesser
      if (verdict === "exact") {
        sec.solved.add(seat);
        s.solvedSeats = [...sec.solved];
        s.solvedTimestamps[seat] = now;
        const pts = computeGuesserPoints(s.until - now, s.phaseDurationMs);
        s.scores[seat] = (s.scores[seat] ?? 0) + pts;
        s.correctGuessesCount[seat] = (s.correctGuessesCount[seat] ?? 0) + 1;
        sec.turnDeltas[seat] = (sec.turnDeltas[seat] ?? 0) + pts;

        pushFeed(s, {
          kind: "correct",
          seat,
          senderName: playerName,
          text: "guessed the word!",
          points: pts,
          timestamp: now,
        });

        // Check if every eligible active non-drawer player has now solved
        const activeGuessers = s.players.filter((p) => p !== s.drawerSeat);
        if (activeGuessers.length > 0 && activeGuessers.every((p) => sec.solved.has(p))) {
          endDrawingTurn(s, now, "all_guessed");
        }
        return { ok: true, structuralChange: true };
      }

      if (verdict === "close") {
        // Record normal message + private close hint for the guesser only
        pushFeed(s, {
          kind: "chat",
          seat,
          senderName: playerName,
          text: raw,
          timestamp: now,
        });
        return {
          ok: true,
          structuralChange: true,
          privateFeedback: { kind: "close", message: `"${raw}" is close!` },
        };
      }
    }

    pushFeed(s, { kind: "chat", seat, senderName: playerName, text: raw, timestamp: now });
    return { ok: true, structuralChange: true };
  }

  return { ok: false, error: "Unsupported Draw & Guess action." };
}

export function joinDrawGuessMidGame(
  s: DrawGuessState,
  seat: number,
  playerName: string,
  now: number,
  spectatorOnly = false
): void {
  const sec = drawGuessSecrets.get(s);
  if (!sec || s.phase === "done") return;

  if (spectatorOnly) {
    if (!s.spectators.includes(seat)) s.spectators.push(seat);
    pushFeed(s, {
      kind: "join",
      seat,
      senderName: playerName,
      text: "joined as spectator.",
      timestamp: now,
    });
    return;
  }

  if (!s.players.includes(seat)) {
    s.players.push(seat);
    s.players.sort((a, b) => a - b);
    s.scores[seat] = s.scores[seat] ?? 0;
    s.correctGuessesCount[seat] = s.correctGuessesCount[seat] ?? 0;
    s.totalTurns = s.players.length * s.maxRounds;
    sec.turnDeltas[seat] = 0;
    pushFeed(s, {
      kind: "join",
      seat,
      senderName: playerName,
      text: "joined the game!",
      timestamp: now,
    });
  }
}

export function leaveDrawGuessPlayer(
  s: DrawGuessState,
  seat: number,
  playerName: string,
  now: number
): void {
  const sec = drawGuessSecrets.get(s);
  if (!sec || s.phase === "done") return;

  const wasSpectator = s.spectators.includes(seat);
  s.spectators = s.spectators.filter((p) => p !== seat);
  if (wasSpectator) {
    pushFeed(s, {
      kind: "leave",
      seat,
      senderName: playerName,
      text: "stopped spectating.",
      timestamp: now,
    });
    return;
  }

  const prevIdx = s.players.indexOf(seat);
  if (prevIdx !== -1 && prevIdx < sec.drawerCursor) {
    sec.drawerCursor = Math.max(0, sec.drawerCursor - 1);
  } else if (prevIdx !== -1 && prevIdx === sec.drawerCursor) {
    sec.drawerCursor = Math.max(-1, sec.drawerCursor - 1);
  }

  s.players = s.players.filter((p) => p !== seat);
  delete s.scores[seat];
  pushFeed(s, {
    kind: "leave",
    seat,
    senderName: playerName,
    text: "left the room.",
    timestamp: now,
  });

  if (s.players.length < 2) {
    finalizeMatch(s, now, "Match ended because fewer than 2 active players remained.");
    return;
  }

  if (s.drawerSeat === seat && (s.phase === "choosing" || s.phase === "drawing")) {
    endDrawingTurn(s, now, "drawer_left");
    return;
  }

  if (s.phase === "drawing") {
    const activeGuessers = s.players.filter((p) => p !== s.drawerSeat);
    if (activeGuessers.length > 0 && activeGuessers.every((p) => sec.solved.has(p))) {
      endDrawingTurn(s, now, "all_guessed");
    }
  }
}
