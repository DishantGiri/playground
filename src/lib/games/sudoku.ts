import { getSudoku } from "sudoku-gen";

export type SudokuDifficulty = "easy" | "medium" | "hard" | "expert";
export type SudokuGrid = number[][];
export type SudokuNotes = number[][][];

export interface SudokuPuzzleData {
  difficulty: SudokuDifficulty;
  initialGrid: SudokuGrid;
  solutionGrid: SudokuGrid;
}

export interface SudokuHistorySnapshot {
  grid: SudokuGrid;
  notes: SudokuNotes;
}

export interface PersistedSudokuState {
  version: 1;
  difficulty: SudokuDifficulty;
  initialGrid: SudokuGrid;
  currentGrid: SudokuGrid;
  solutionGrid: SudokuGrid;
  notes: SudokuNotes;
  mistakes: number;
  hintsLeft: number;
  timerSeconds: number;
  isPaused: boolean;
  isCompleted: boolean;
  history: SudokuHistorySnapshot[];
  historyIndex: number;
}

export const SUDOKU_DIFFICULTIES: readonly SudokuDifficulty[] = [
  "easy",
  "medium",
  "hard",
  "expert",
];

export const SUDOKU_MAX_HINTS = 3;
export const SUDOKU_HINT_SCORE_COST = 150;
export const SUDOKU_MISTAKE_SCORE_COST = 40;
export const SUDOKU_STORAGE_KEY = "bored_sudoku_state_v1";

const DIFFICULTY_BASE_SCORE: Record<SudokuDifficulty, number> = {
  easy: 600,
  medium: 900,
  hard: 1200,
  expert: 1600,
};

export function createEmptyGrid(): SudokuGrid {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

export function createEmptyNotes(): SudokuNotes {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
}

export function cloneGrid(grid: SudokuGrid): SudokuGrid {
  return grid.map((row) => [...row]);
}

export function cloneNotes(notes: SudokuNotes): SudokuNotes {
  return notes.map((row) => row.map((cell) => [...cell]));
}

export function getBoxIndex(row: number, col: number): number {
  return Math.floor(row / 3) * 3 + Math.floor(col / 3);
}

export function isValidDifficulty(val: unknown): val is SudokuDifficulty {
  return typeof val === "string" && (SUDOKU_DIFFICULTIES as readonly string[]).includes(val);
}

export function isValidGridShape(grid: unknown, allowZero = true): grid is SudokuGrid {
  if (!Array.isArray(grid) || grid.length !== 9) return false;
  for (const row of grid) {
    if (!Array.isArray(row) || row.length !== 9) return false;
    for (const val of row) {
      if (typeof val !== "number" || !Number.isInteger(val)) return false;
      if (allowZero ? val < 0 || val > 9 : val < 1 || val > 9) return false;
    }
  }
  return true;
}

export function isValidNotesShape(notes: unknown): notes is SudokuNotes {
  if (!Array.isArray(notes) || notes.length !== 9) return false;
  for (const row of notes) {
    if (!Array.isArray(row) || row.length !== 9) return false;
    for (const cell of row) {
      if (!Array.isArray(cell)) return false;
      for (const n of cell) {
        if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 9) return false;
      }
    }
  }
  return true;
}

/**
 * Converts an 81-character Sudoku string ("-" or "0" = empty, "1"-"9" = digits) into a validated 9x9 matrix.
 */
export function parseSudokuString(raw: unknown, allowEmpty: boolean): SudokuGrid | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim();
  if (normalized.length !== 81) return null;

  const grid = createEmptyGrid();
  for (let i = 0; i < 81; i++) {
    const ch = normalized[i];
    const r = Math.floor(i / 9);
    const c = i % 9;
    if (ch === "-" || ch === "0") {
      if (!allowEmpty) return null;
      grid[r][c] = 0;
    } else if (ch >= "1" && ch <= "9") {
      grid[r][c] = Number(ch);
    } else {
      return null;
    }
  }

  return grid;
}

export function isValidPlacement(grid: SudokuGrid, row: number, col: number, num: number): boolean {
  if (num < 1 || num > 9) return false;
  for (let c = 0; c < 9; c++) {
    if (c !== col && grid[row][c] === num) return false;
  }
  for (let r = 0; r < 9; r++) {
    if (r !== row && grid[r][col] === num) return false;
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const nr = boxRow + dr;
      const nc = boxCol + dc;
      if ((nr !== row || nc !== col) && grid[nr][nc] === num) return false;
    }
  }
  return true;
}

/**
 * Returns cell coordinates (`"${r}-${c}"`) violating standard Sudoku rules
 * (duplicate digits in a row, column, or 3x3 box).
 */
export function findSudokuConflicts(grid: SudokuGrid): Set<string> {
  const conflicts = new Set<string>();
  if (!isValidGridShape(grid, true)) return conflicts;

  // Rows
  for (let r = 0; r < 9; r++) {
    const seen = new Map<number, number>();
    for (let c = 0; c < 9; c++) {
      const val = grid[r][c];
      if (val === 0) continue;
      const prev = seen.get(val);
      if (prev !== undefined) {
        conflicts.add(`${r}-${c}`);
        conflicts.add(`${r}-${prev}`);
      } else {
        seen.set(val, c);
      }
    }
  }

  // Columns
  for (let c = 0; c < 9; c++) {
    const seen = new Map<number, number>();
    for (let r = 0; r < 9; r++) {
      const val = grid[r][c];
      if (val === 0) continue;
      const prev = seen.get(val);
      if (prev !== undefined) {
        conflicts.add(`${r}-${c}`);
        conflicts.add(`${prev}-${c}`);
      } else {
        seen.set(val, r);
      }
    }
  }

  // 3x3 boxes
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const seen = new Map<number, [number, number]>();
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          const r = br * 3 + dr;
          const c = bc * 3 + dc;
          const val = grid[r][c];
          if (val === 0) continue;
          const prev = seen.get(val);
          if (prev) {
            conflicts.add(`${r}-${c}`);
            conflicts.add(`${prev[0]}-${prev[1]}`);
          } else {
            seen.set(val, [r, c]);
          }
        }
      }
    }
  }

  return conflicts;
}

export function isValidSolutionGrid(solution: SudokuGrid): boolean {
  if (!isValidGridShape(solution, false)) return false;
  return findSudokuConflicts(solution).size === 0;
}

/**
 * Checks win condition: all 81 cells filled, 0 rule conflicts, and matches solution grid.
 */
export function isSudokuSolved(grid: SudokuGrid, solution: SudokuGrid): boolean {
  if (!isValidGridShape(grid, false) || !isValidSolutionGrid(solution)) return false;
  if (findSudokuConflicts(grid).size > 0) return false;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}

/**
 * Generates and validates a fresh randomized Sudoku puzzle using `sudoku-gen`.
 */
export function createSudokuPuzzle(difficulty: SudokuDifficulty): SudokuPuzzleData {
  const generated = getSudoku(difficulty);
  if (!generated || typeof generated !== "object") {
    throw new Error("Sudoku generator returned an empty payload.");
  }

  const initialGrid = parseSudokuString(generated.puzzle, true);
  const solutionGrid = parseSudokuString(generated.solution, false);

  if (!initialGrid || !solutionGrid) {
    throw new Error("Generated Sudoku strings failed 9x9 dimension validation.");
  }

  if (!isValidSolutionGrid(solutionGrid)) {
    throw new Error("Generated Sudoku solution failed standard 9x9 rule validation.");
  }

  let emptyCount = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const given = initialGrid[r][c];
      if (given === 0) {
        emptyCount++;
      } else if (given !== solutionGrid[r][c]) {
        throw new Error("Generated puzzle givens do not match the puzzle solution.");
      }
    }
  }

  if (emptyCount === 0) {
    throw new Error("Generated puzzle contains no empty cells.");
  }

  return {
    difficulty,
    initialGrid,
    solutionGrid,
  };
}

/**
 * Identifies player-entered cells that disagree with the known solution (used by Check).
 */
export function findIncorrectCells(
  grid: SudokuGrid,
  initialGrid: SudokuGrid,
  solutionGrid: SudokuGrid
): Set<string> {
  const wrong = new Set<string>();
  if (!isValidGridShape(grid, true) || !isValidSolutionGrid(solutionGrid)) return wrong;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (initialGrid[r][c] !== 0) continue;
      const val = grid[r][c];
      if (val !== 0 && val !== solutionGrid[r][c]) {
        wrong.add(`${r}-${c}`);
      }
    }
  }
  return wrong;
}

export function pickHintTarget(
  grid: SudokuGrid,
  solutionGrid: SudokuGrid,
  selectedCell: [number, number] | null
): [number, number] | null {
  if (selectedCell) {
    const [sr, sc] = selectedCell;
    if (grid[sr]?.[sc] === 0 || (grid[sr]?.[sc] !== 0 && grid[sr]?.[sc] !== solutionGrid[sr]?.[sc])) {
      return [sr, sc];
    }
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) return [r, c];
    }
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== solutionGrid[r][c]) return [r, c];
    }
  }

  return null;
}

export function clearNotesAroundPlacement(
  notes: SudokuNotes,
  row: number,
  col: number,
  num: number
): SudokuNotes {
  const next = cloneNotes(notes);
  next[row][col] = [];
  for (let i = 0; i < 9; i++) {
    next[row][i] = next[row][i].filter((n) => n !== num);
    next[i][col] = next[i][col].filter((n) => n !== num);
  }
  const startR = Math.floor(row / 3) * 3;
  const startC = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      next[startR + dr][startC + dc] = next[startR + dr][startC + dc].filter((n) => n !== num);
    }
  }
  return next;
}

export function calculateSudokuScore(
  difficulty: SudokuDifficulty,
  timerSeconds: number,
  mistakes: number,
  hintsUsed: number
): number {
  const base = DIFFICULTY_BASE_SCORE[difficulty];
  const timeBonus = Math.max(0, 450 - Math.floor(timerSeconds * 0.6));
  const penalty = mistakes * SUDOKU_MISTAKE_SCORE_COST + hintsUsed * SUDOKU_HINT_SCORE_COST;
  return Math.max(100, base + timeBonus - penalty);
}

export function saveSudokuState(state: PersistedSudokuState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SUDOKU_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadSudokuState(): PersistedSudokuState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SUDOKU_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSudokuState>;
    if (
      parsed.version !== 1 ||
      !isValidDifficulty(parsed.difficulty) ||
      !isValidGridShape(parsed.initialGrid, true) ||
      !isValidGridShape(parsed.currentGrid, true) ||
      !isValidSolutionGrid(parsed.solutionGrid as SudokuGrid) ||
      !isValidNotesShape(parsed.notes) ||
      !Array.isArray(parsed.history) ||
      parsed.history.length === 0 ||
      typeof parsed.historyIndex !== "number" ||
      parsed.historyIndex < 0 ||
      parsed.historyIndex >= parsed.history.length
    ) {
      return null;
    }

    const sanitizedHistory: SudokuHistorySnapshot[] = [];
    for (const snap of parsed.history) {
      if (
        !snap ||
        !isValidGridShape(snap.grid, true) ||
        !isValidNotesShape(snap.notes)
      ) {
        return null;
      }
      sanitizedHistory.push({
        grid: cloneGrid(snap.grid),
        notes: cloneNotes(snap.notes),
      });
    }

    return {
      version: 1,
      difficulty: parsed.difficulty,
      initialGrid: cloneGrid(parsed.initialGrid),
      currentGrid: cloneGrid(parsed.currentGrid),
      solutionGrid: cloneGrid(parsed.solutionGrid as SudokuGrid),
      notes: cloneNotes(parsed.notes),
      mistakes: typeof parsed.mistakes === "number" && parsed.mistakes >= 0 ? Math.floor(parsed.mistakes) : 0,
      hintsLeft:
        typeof parsed.hintsLeft === "number" && parsed.hintsLeft >= 0 && parsed.hintsLeft <= SUDOKU_MAX_HINTS
          ? Math.floor(parsed.hintsLeft)
          : SUDOKU_MAX_HINTS,
      timerSeconds:
        typeof parsed.timerSeconds === "number" && parsed.timerSeconds >= 0 ? Math.floor(parsed.timerSeconds) : 0,
      isPaused: Boolean(parsed.isPaused),
      isCompleted: Boolean(parsed.isCompleted),
      history: sanitizedHistory,
      historyIndex: parsed.historyIndex,
    };
  } catch {
    return null;
  }
}

export function clearSudokuState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SUDOKU_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
