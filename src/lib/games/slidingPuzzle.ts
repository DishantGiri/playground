export type PuzzleSize = 3 | 4;
export type PuzzleDirection = "UP" | "DOWN" | "LEFT" | "RIGHT";
export type PuzzlePhase = "active" | "paused" | "finished";

export interface SlidingBestRecord {
  actions: number;
  timeMs: number;
}

export interface SlidingPuzzleState {
  size: PuzzleSize;
  phase: PuzzlePhase;
  board: number[]; // 1..N-1 for tiles, 0 for blank
  actions: number; // moves + undos
  timingStarted: boolean;
  elapsedMs: number;
  history: number[][];
  rngState: number;
}

function nextRand(state: { rngState: number }): number {
  const s = (state.rngState + 0x6d2b79f5) >>> 0;
  state.rngState = s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createSolvedBoard(size: PuzzleSize): number[] {
  const len = size * size;
  const board: number[] = [];
  for (let i = 1; i < len; i++) board.push(i);
  board.push(0);
  return board;
}

export function isSolvedBoard(board: number[]): boolean {
  for (let i = 0; i < board.length - 1; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[board.length - 1] === 0;
}

export function isSolvableBoard(board: number[], size: PuzzleSize): boolean {
  const tiles = board.filter((v) => v !== 0);
  let inversions = 0;
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      if (tiles[i] > tiles[j]) inversions++;
    }
  }
  if (size % 2 === 1) {
    return inversions % 2 === 0;
  }
  const blankIdx = board.indexOf(0);
  const blankRowFromBottom = size - Math.floor(blankIdx / size);
  if (blankRowFromBottom % 2 === 0) {
    return inversions % 2 === 1;
  }
  return inversions % 2 === 0;
}

export function generateShuffledBoard(size: PuzzleSize, seed = 101): number[] {
  const rng = { rngState: (seed >>> 0) || 101 };
  const board = createSolvedBoard(size);
  let blankIdx = board.length - 1;
  let prevBlankIdx = -1;
  const steps = size === 3 ? 70 : 140;

  for (let step = 0; step < steps; step++) {
    const r = Math.floor(blankIdx / size);
    const c = blankIdx % size;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push((r - 1) * size + c);
    if (r < size - 1) neighbors.push((r + 1) * size + c);
    if (c > 0) neighbors.push(r * size + (c - 1));
    if (c < size - 1) neighbors.push(r * size + (c + 1));

    const filtered = neighbors.filter((n) => n !== prevBlankIdx);
    const pool = filtered.length > 0 ? filtered : neighbors;
    const nextBlank = pool[Math.floor(nextRand(rng) * pool.length)];

    board[blankIdx] = board[nextBlank];
    board[nextBlank] = 0;
    prevBlankIdx = blankIdx;
    blankIdx = nextBlank;
  }

  // Guarantee non-solved starting position
  if (isSolvedBoard(board)) {
    const r = Math.floor(blankIdx / size);
    const c = blankIdx % size;
    const fallbackNeighbor = r > 0 ? (r - 1) * size + c : r * size + (c > 0 ? c - 1 : c + 1);
    board[blankIdx] = board[fallbackNeighbor];
    board[fallbackNeighbor] = 0;
  }

  return board;
}

export function createSlidingPuzzleState(
  size: PuzzleSize = 3,
  seed = 101
): SlidingPuzzleState {
  return {
    size,
    phase: "active",
    board: generateShuffledBoard(size, seed),
    actions: 0,
    timingStarted: false,
    elapsedMs: 0,
    history: [],
    rngState: (seed >>> 0) || 101,
  };
}

export function areAdjacentIndices(a: number, b: number, size: PuzzleSize): boolean {
  const r1 = Math.floor(a / size);
  const c1 = a % size;
  const r2 = Math.floor(b / size);
  const c2 = b % size;
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

export function moveSlidingTile(
  state: SlidingPuzzleState,
  tileIndex: number
): { state: SlidingPuzzleState; moved: boolean; solved: boolean } {
  if (state.phase !== "active") {
    return { state, moved: false, solved: false };
  }
  if (tileIndex < 0 || tileIndex >= state.board.length) {
    return { state, moved: false, solved: false };
  }
  const blankIdx = state.board.indexOf(0);
  if (tileIndex === blankIdx || !areAdjacentIndices(tileIndex, blankIdx, state.size)) {
    return { state, moved: false, solved: false };
  }

  const nextBoard = [...state.board];
  nextBoard[blankIdx] = nextBoard[tileIndex];
  nextBoard[tileIndex] = 0;

  const solved = isSolvedBoard(nextBoard);
  return {
    state: {
      ...state,
      board: nextBoard,
      actions: state.actions + 1,
      timingStarted: true,
      history: [...state.history, [...state.board]],
      phase: solved ? "finished" : "active",
    },
    moved: true,
    solved,
  };
}

/**
 * Slides the adjacent tile INTO the blank in the given direction:
 * e.g. UP moves the tile BELOW the blank upward into the blank.
 */
export function moveSlidingByDirection(
  state: SlidingPuzzleState,
  dir: PuzzleDirection
): { state: SlidingPuzzleState; moved: boolean; solved: boolean } {
  if (state.phase !== "active") {
    return { state, moved: false, solved: false };
  }
  const blankIdx = state.board.indexOf(0);
  const br = Math.floor(blankIdx / state.size);
  const bc = blankIdx % state.size;

  let sourceR = br;
  let sourceC = bc;
  if (dir === "UP") sourceR = br + 1;
  else if (dir === "DOWN") sourceR = br - 1;
  else if (dir === "LEFT") sourceC = bc + 1;
  else if (dir === "RIGHT") sourceC = bc - 1;

  if (sourceR < 0 || sourceR >= state.size || sourceC < 0 || sourceC >= state.size) {
    return { state, moved: false, solved: false };
  }
  return moveSlidingTile(state, sourceR * state.size + sourceC);
}

export function undoSlidingMove(state: SlidingPuzzleState): {
  state: SlidingPuzzleState;
  undone: boolean;
} {
  if (state.phase !== "active" || state.history.length === 0) {
    return { state, undone: false };
  }
  const nextHistory = state.history.map((b) => [...b]);
  const prevBoard = nextHistory.pop()!;
  return {
    state: {
      ...state,
      board: prevBoard,
      actions: state.actions + 1,
      history: nextHistory,
    },
    undone: true,
  };
}

export function tickSlidingPuzzle(state: SlidingPuzzleState, deltaMs: number): SlidingPuzzleState {
  if (state.phase !== "active" || !state.timingStarted) return state;
  return {
    ...state,
    elapsedMs: state.elapsedMs + Math.max(0, deltaMs),
  };
}

export function isBetterSlidingRecord(
  candidate: SlidingBestRecord,
  existing: SlidingBestRecord | null
): boolean {
  if (!existing) return true;
  if (candidate.actions !== existing.actions) {
    return candidate.actions < existing.actions;
  }
  return candidate.timeMs < existing.timeMs;
}
