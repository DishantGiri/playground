"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { celebrateConfetti } from "@/lib/clientGameUtils";
import {
  AlertTriangle,
  CheckCheck,
  Clock,
  Eraser,
  Heart,
  Keyboard,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  Redo2,
  RefreshCw,
  RotateCcw,
  Trophy,
  Undo2,
} from "lucide-react";
import { useGameClock } from "@/components/game/Session";
import {
  GamePop,
  GameShake,
  ScorePulse,
  VictoryCallout,
  useGameReducedMotion,
} from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import {
  SUDOKU_DIFFICULTIES,
  SUDOKU_HINT_SCORE_COST,
  SUDOKU_MAX_HINTS,
  SUDOKU_MISTAKE_SCORE_COST,
  calculateSudokuScore,
  clearNotesAroundPlacement,
  clearSudokuState,
  cloneGrid,
  cloneNotes,
  createEmptyGrid,
  createEmptyNotes,
  createSudokuPuzzle,
  findIncorrectCells,
  findSudokuConflicts,
  getBoxIndex,
  isSudokuSolved,
  loadSudokuState,
  pickHintTarget,
  saveSudokuState,
  type PersistedSudokuState,
  type GeneratedSudokuPuzzle,
  type SudokuDifficulty,
  type SudokuGrid,
  type SudokuHistorySnapshot,
  type SudokuNotes,
} from "@/lib/games/sudoku";
import {
  generateSudokuInWorker,
  terminateSudokuWorker,
} from "@/lib/games/sudokuWorkerClient";

interface Props {
  activitySlug?: string;
}

interface SudokuSessionBoot {
  state: PersistedSudokuState | null;
  error: string | null;
}

interface StatusBanner {
  tone: "neutral" | "success" | "warning" | "error";
  text: string;
}

function puzzleToFreshState(puzzle: GeneratedSudokuPuzzle): PersistedSudokuState {
  const initialCopy = cloneGrid(puzzle.initialGrid);
  const emptyNotes = createEmptyNotes();
  return {
    version: 1,
    difficulty: puzzle.difficulty,
    initialGrid: puzzle.initialGrid,
    currentGrid: initialCopy,
    solutionGrid: puzzle.solutionGrid,
    notes: emptyNotes,
    mistakes: 0,
    hintsLeft: SUDOKU_MAX_HINTS,
    timerSeconds: 0,
    isPaused: false,
    isCompleted: false,
    history: [{ grid: cloneGrid(puzzle.initialGrid), notes: cloneNotes(emptyNotes) }],
    historyIndex: 0,
  };
}

function buildFreshState(difficulty: SudokuDifficulty): PersistedSudokuState {
  return puzzleToFreshState(createSudokuPuzzle(difficulty));
}

function bootSudokuSession(): SudokuSessionBoot {
  const restored = loadSudokuState();
  if (restored) {
    return { state: restored, error: null };
  }
  try {
    return { state: buildFreshState("medium"), error: null };
  } catch (err) {
    return {
      state: null,
      error: err instanceof Error ? err.message : "Unable to generate a Sudoku puzzle.",
    };
  }
}

export function Sudoku({ activitySlug = "sudoku" }: Props) {
  const clock = useGameClock();
  const reducedMotion = useGameReducedMotion();
  const [boot] = useState<SudokuSessionBoot>(() => bootSudokuSession());

  const [difficulty, setDifficulty] = useState<SudokuDifficulty>(
    boot.state?.difficulty ?? "medium"
  );
  const [initialGrid, setInitialGrid] = useState<SudokuGrid>(
    boot.state?.initialGrid ?? createEmptyGrid()
  );
  const [currentGrid, setCurrentGrid] = useState<SudokuGrid>(
    boot.state?.currentGrid ?? createEmptyGrid()
  );
  const [solutionGrid, setSolutionGrid] = useState<SudokuGrid>(
    boot.state?.solutionGrid ?? createEmptyGrid()
  );
  const [notes, setNotes] = useState<SudokuNotes>(
    boot.state?.notes ?? createEmptyNotes()
  );
  const [mistakes, setMistakes] = useState<number>(boot.state?.mistakes ?? 0);
  const [hintsLeft, setHintsLeft] = useState<number>(
    boot.state?.hintsLeft ?? SUDOKU_MAX_HINTS
  );
  const [timerSeconds, setTimerSeconds] = useState<number>(
    boot.state?.timerSeconds ?? 0
  );
  const [isPaused, setIsPaused] = useState<boolean>(boot.state?.isPaused ?? false);
  const [isCompleted, setIsCompleted] = useState<boolean>(
    boot.state?.isCompleted ?? false
  );
  const [history, setHistory] = useState<SudokuHistorySnapshot[]>(
    boot.state?.history ?? []
  );
  const [historyIndex, setHistoryIndex] = useState<number>(
    boot.state?.historyIndex ?? -1
  );

  const [generationError, setGenerationError] = useState<string | null>(boot.error);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>([0, 0]);
  const [notesMode, setNotesMode] = useState(false);
  const [checkedWrongCells, setCheckedWrongCells] = useState<Set<string>>(() => new Set());
  const [statusBanner, setStatusBanner] = useState<StatusBanner | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [lastPlacedCell, setLastPlacedCell] = useState<string | null>(null);
  const [finalScore, setFinalScore] = useState<number | null>(() => {
    if (!boot.state?.isCompleted) return null;
    return calculateSudokuScore(
      boot.state.difficulty,
      boot.state.timerSeconds,
      boot.state.mistakes,
      SUDOKU_MAX_HINTS - boot.state.hintsLeft
    );
  });

  const runIdRef = useRef<string>(createRunResultId(activitySlug));
  const genSeqRef = useRef<number>(0);
  const cellRefs = useRef<Array<Array<HTMLButtonElement | null>>>(
    Array.from({ length: 9 }, () => Array(9).fill(null))
  );

  useEffect(() => {
    return () => {
      genSeqRef.current += 1;
      terminateSudokuWorker();
    };
  }, []);

  // Start a new randomized puzzle asynchronously in a Web Worker when supported
  const startNewPuzzle = useCallback(
    async (targetDifficulty: SudokuDifficulty = difficulty) => {
      sound.playClick();
      const seq = ++genSeqRef.current;
      setStatusBanner({
        tone: "neutral",
        text: `Generating fresh ${targetDifficulty} puzzle...`,
      });
      try {
        const puzzle = await generateSudokuInWorker(targetDifficulty);
        if (genSeqRef.current !== seq) return;
        const fresh = puzzleToFreshState(puzzle);
        runIdRef.current = createRunResultId(activitySlug);
        setDifficulty(fresh.difficulty);
        setInitialGrid(fresh.initialGrid);
        setCurrentGrid(fresh.currentGrid);
        setSolutionGrid(fresh.solutionGrid);
        setNotes(fresh.notes);
        setMistakes(0);
        setHintsLeft(SUDOKU_MAX_HINTS);
        setTimerSeconds(0);
        setIsPaused(false);
        setIsCompleted(false);
        setHistory(fresh.history);
        setHistoryIndex(0);
        setGenerationError(null);
        setCheckedWrongCells(new Set());
        setStatusBanner({
          tone: "neutral",
          text: `Fresh ${fresh.difficulty} puzzle ready. Select any empty cell to begin.`,
        });
        setLastPlacedCell(null);
        setFinalScore(null);
        setSelectedCell([0, 0]);
        saveSudokuState(fresh);
      } catch (err) {
        if (genSeqRef.current !== seq) return;
        clearSudokuState();
        setGenerationError(
          err instanceof Error ? err.message : "Failed to generate a new Sudoku puzzle."
        );
      }
    },
    [activitySlug, difficulty]
  );

  // Debounce localStorage persistence during active play to avoid heavy sync serialization every second
  useEffect(() => {
    if (generationError || history.length === 0 || historyIndex < 0) return;
    const payload: PersistedSudokuState = {
      version: 1,
      difficulty,
      initialGrid,
      currentGrid,
      solutionGrid,
      notes,
      mistakes,
      hintsLeft,
      timerSeconds,
      isPaused,
      isCompleted,
      history,
      historyIndex,
    };
    if (isPaused || isCompleted) {
      saveSudokuState(payload);
      return;
    }
    const saveTimer = window.setTimeout(() => {
      saveSudokuState(payload);
    }, 800);
    return () => window.clearTimeout(saveTimer);
  }, [
    currentGrid,
    difficulty,
    generationError,
    hintsLeft,
    history,
    historyIndex,
    initialGrid,
    isCompleted,
    isPaused,
    mistakes,
    notes,
    solutionGrid,
    timerSeconds,
  ]);

  // Timer tick (paused while game paused, solved, or errored)
  useEffect(() => {
    if (isPaused || isCompleted || generationError) return;
    const interval = clock.repeat(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => clock.cancel(interval);
  }, [clock, generationError, isCompleted, isPaused]);

  const conflicts = useMemo(() => findSudokuConflicts(currentGrid), [currentGrid]);

  const numberStats = useMemo(() => {
    const counts: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
      7: 0,
      8: 0,
      9: 0,
    };
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = currentGrid[r][c];
        if (val >= 1 && val <= 9) {
          counts[val] += 1;
        }
      }
    }
    const remaining: Record<number, number> = {};
    for (let n = 1; n <= 9; n++) {
      remaining[n] = Math.max(0, 9 - counts[n]);
    }
    return { counts, remaining };
  }, [currentGrid]);

  const selectedNumber = useMemo(() => {
    if (!selectedCell) return null;
    const [r, c] = selectedCell;
    const val = currentGrid[r]?.[c] ?? 0;
    return val > 0 ? val : null;
  }, [currentGrid, selectedCell]);

  const pushHistory = useCallback(
    (nextGrid: SudokuGrid, nextNotes: SudokuNotes) => {
      const sliced = history.slice(0, historyIndex + 1);
      const updated = [
        ...sliced,
        { grid: cloneGrid(nextGrid), notes: cloneNotes(nextNotes) },
      ];
      setHistory(updated);
      setHistoryIndex(updated.length - 1);
    },
    [history, historyIndex]
  );

  const finalizeVictory = useCallback(
    (nextMistakes: number, nextHintsLeft: number) => {
      const hintsUsed = SUDOKU_MAX_HINTS - nextHintsLeft;
      const earnedScore = calculateSudokuScore(
        difficulty,
        timerSeconds,
        nextMistakes,
        hintsUsed
      );
      setIsCompleted(true);
      setFinalScore(earnedScore);
      setCheckedWrongCells(new Set());
      setStatusBanner({
        tone: "success",
        text: `Puzzle solved! Score: ${earnedScore.toLocaleString()} pts.`,
      });
      if (!reducedMotion) {
        void celebrateConfetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      }
      void submitGameResultOnce({
        activitySlug,
        resultId: runIdRef.current,
        score: earnedScore,
        timeMs: timerSeconds * 1000,
      });
    },
    [activitySlug, difficulty, reducedMotion, timerSeconds]
  );

  // Enter digit or toggle pencil candidate in the selected cell
  const handleInputNumber = useCallback(
    (num: number) => {
      if (!selectedCell || isCompleted || isPaused || generationError) return;
      const [r, c] = selectedCell;
      if (initialGrid[r][c] !== 0) {
        setStatusBanner({ tone: "warning", text: "Given clue cells are locked." });
        return;
      }

      sound.playClick();
      const cellKey = `${r}-${c}`;

      if (notesMode) {
        if (currentGrid[r][c] !== 0) return;
        const nextNotes = cloneNotes(notes);
        const existing = nextNotes[r][c];
        nextNotes[r][c] = existing.includes(num)
          ? existing.filter((n) => n !== num)
          : [...existing, num].sort((a, b) => a - b);

        setNotes(nextNotes);
        pushHistory(currentGrid, nextNotes);
        return;
      }

      const nextGrid = cloneGrid(currentGrid);
      nextGrid[r][c] = num;
      const nextNotes = clearNotesAroundPlacement(notes, r, c, num);

      setCurrentGrid(nextGrid);
      setNotes(nextNotes);
      setLastPlacedCell(cellKey);
      setCheckedWrongCells((prev) => {
        if (!prev.has(cellKey)) return prev;
        const next = new Set(prev);
        next.delete(cellKey);
        return next;
      });

      const nextConflicts = findSudokuConflicts(nextGrid);
      let nextMistakes = mistakes;
      if (num !== solutionGrid[r][c] || nextConflicts.has(cellKey)) {
        nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        setShakeKey((k) => k + 1);
        if (nextConflicts.has(cellKey)) {
          setStatusBanner({
            tone: "error",
            text: `${num} conflicts with a row, column, or 3x3 box.`,
          });
        } else {
          setStatusBanner(null);
        }
      } else {
        setStatusBanner(null);
      }

      pushHistory(nextGrid, nextNotes);

      if (isSudokuSolved(nextGrid, solutionGrid)) {
        finalizeVictory(nextMistakes, hintsLeft);
      }
    },
    [
      currentGrid,
      finalizeVictory,
      generationError,
      hintsLeft,
      initialGrid,
      isCompleted,
      isPaused,
      mistakes,
      notes,
      notesMode,
      pushHistory,
      selectedCell,
      solutionGrid,
    ]
  );

  // Clear selected editable cell (digit + notes)
  const handleErase = useCallback(() => {
    if (!selectedCell || isCompleted || isPaused || generationError) return;
    const [r, c] = selectedCell;
    if (initialGrid[r][c] !== 0) {
      setStatusBanner({ tone: "warning", text: "Given clue cells cannot be erased." });
      return;
    }
    if (currentGrid[r][c] === 0 && notes[r][c].length === 0) return;

    sound.playClick();
    const cellKey = `${r}-${c}`;
    const nextGrid = cloneGrid(currentGrid);
    nextGrid[r][c] = 0;

    const nextNotes = cloneNotes(notes);
    nextNotes[r][c] = [];

    setCurrentGrid(nextGrid);
    setNotes(nextNotes);
    setCheckedWrongCells((prev) => {
      if (!prev.has(cellKey)) return prev;
      const next = new Set(prev);
      next.delete(cellKey);
      return next;
    });
    setStatusBanner(null);
    pushHistory(nextGrid, nextNotes);
  }, [
    currentGrid,
    generationError,
    initialGrid,
    isCompleted,
    isPaused,
    notes,
    pushHistory,
    selectedCell,
  ]);

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0 || isCompleted || isPaused || generationError) return;
    sound.playClick();
    const prevSnap = history[historyIndex - 1];
    setCurrentGrid(cloneGrid(prevSnap.grid));
    setNotes(cloneNotes(prevSnap.notes));
    setHistoryIndex(historyIndex - 1);
    setCheckedWrongCells(new Set());
    setStatusBanner(null);
  }, [generationError, history, historyIndex, isCompleted, isPaused]);

  const handleRedo = useCallback(() => {
    if (historyIndex < 0 || historyIndex >= history.length - 1 || isCompleted || isPaused || generationError) {
      return;
    }
    sound.playClick();
    const nextSnap = history[historyIndex + 1];
    setCurrentGrid(cloneGrid(nextSnap.grid));
    setNotes(cloneNotes(nextSnap.notes));
    setHistoryIndex(historyIndex + 1);
    setCheckedWrongCells(new Set());
    setStatusBanner(null);
  }, [generationError, history, historyIndex, isCompleted, isPaused]);

  const handleCheckBoard = useCallback(() => {
    if (isCompleted || isPaused || generationError) return;
    sound.playClick();

    const wrong = findIncorrectCells(currentGrid, initialGrid, solutionGrid);
    const ruleConflicts = findSudokuConflicts(currentGrid);
    const combined = new Set([...wrong, ...ruleConflicts]);
    setCheckedWrongCells(wrong);

    if (combined.size === 0) {
      if (isSudokuSolved(currentGrid, solutionGrid)) {
        finalizeVictory(mistakes, hintsLeft);
        return;
      }
      setStatusBanner({
        tone: "success",
        text: "Board check passed — every filled cell so far is valid!",
      });
    } else {
      setShakeKey((k) => k + 1);
      setStatusBanner({
        tone: "error",
        text: `Check found ${combined.size} highlighted cell(s) needing correction.`,
      });
    }
  }, [
    currentGrid,
    finalizeVictory,
    generationError,
    hintsLeft,
    initialGrid,
    isCompleted,
    isPaused,
    mistakes,
    solutionGrid,
  ]);

  const handleHint = useCallback(() => {
    if (hintsLeft <= 0 || isCompleted || isPaused || generationError) return;
    const target = pickHintTarget(currentGrid, solutionGrid, selectedCell);
    if (!target) return;

    sound.playClick();
    const [tr, tc] = target;
    const answer = solutionGrid[tr][tc];
    const nextGrid = cloneGrid(currentGrid);
    nextGrid[tr][tc] = answer;
    const nextNotes = clearNotesAroundPlacement(notes, tr, tc, answer);
    const nextHintsLeft = hintsLeft - 1;
    const cellKey = `${tr}-${tc}`;

    setCurrentGrid(nextGrid);
    setNotes(nextNotes);
    setSelectedCell([tr, tc]);
    setHintsLeft(nextHintsLeft);
    setLastPlacedCell(cellKey);
    setCheckedWrongCells((prev) => {
      if (!prev.has(cellKey)) return prev;
      const next = new Set(prev);
      next.delete(cellKey);
      return next;
    });
    setStatusBanner({
      tone: "neutral",
      text: `Hint revealed R${tr + 1}C${tc + 1} = ${answer} (-${SUDOKU_HINT_SCORE_COST} pts). ${nextHintsLeft} hint(s) left.`,
    });

    pushHistory(nextGrid, nextNotes);

    if (isSudokuSolved(nextGrid, solutionGrid)) {
      finalizeVictory(mistakes, nextHintsLeft);
    }
  }, [
    currentGrid,
    finalizeVictory,
    generationError,
    hintsLeft,
    isCompleted,
    isPaused,
    mistakes,
    notes,
    pushHistory,
    selectedCell,
    solutionGrid,
  ]);

  const moveSelection = useCallback((nextRow: number, nextCol: number) => {
    const r = Math.max(0, Math.min(8, nextRow));
    const c = Math.max(0, Math.min(8, nextCol));
    setSelectedCell([r, c]);
    cellRefs.current[r]?.[c]?.focus();
  }, []);

  // Global keyboard support (1-9, Backspace/Delete, Arrow keys, Undo/Redo, Notes, Hint, Check, Pause)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (generationError) return;

      if (e.key === "p" || e.key === "P") {
        if (!isCompleted) {
          e.preventDefault();
          setIsPaused((prev) => !prev);
        }
        return;
      }

      if (isCompleted || isPaused) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key >= "1" && e.key <= "9") {
        e.preventDefault();
        handleInputNumber(Number(e.key));
      } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        e.preventDefault();
        handleErase();
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setNotesMode((prev) => !prev);
      } else if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        handleHint();
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        handleCheckBoard();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const [r, c] = selectedCell ?? [0, 0];
        moveSelection(r - 1, c);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const [r, c] = selectedCell ?? [0, 0];
        moveSelection(r + 1, c);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const [r, c] = selectedCell ?? [0, 0];
        moveSelection(r, c - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const [r, c] = selectedCell ?? [0, 0];
        moveSelection(r, c + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    generationError,
    handleCheckBoard,
    handleErase,
    handleHint,
    handleInputNumber,
    handleRedo,
    handleUndo,
    isCompleted,
    isPaused,
    moveSelection,
    selectedCell,
  ]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (generationError) {
    return (
      <div className="w-full max-w-xl mx-auto p-6 sm:p-8 rounded-3xl bg-[#0E1522] border border-rose-500/40 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-black text-white">Sudoku Generator Error</h2>
        <p className="text-sm text-slate-300 leading-relaxed">{generationError}</p>
        <button
          type="button"
          onClick={() => startNewPuzzle(difficulty)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--p1)] text-[#090B10] font-black text-xs cursor-pointer hover:brightness-110 transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Generation
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center select-none">
      <div className="w-full bg-white border border-[#E8E8E5] rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col gap-4 sm:gap-5">
        {/* 1. TOP HEADER BAR */}
        <div className="w-full bg-[#F7F7F5] border border-[#E8E8E5] rounded-2xl p-2 sm:p-2.5 flex items-center justify-between gap-2.5 flex-wrap">
          {/* Difficulty selector — starts fresh only when switching difficulty */}
          <div
            role="group"
            aria-label="Sudoku difficulty"
            className="flex items-center gap-1 bg-white p-1 rounded-xl text-xs font-bold border border-[#E8E8E5] shadow-2xs"
          >
            {SUDOKU_DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={difficulty === d}
                onClick={() => {
                  if (d !== difficulty) {
                    startNewPuzzle(d);
                  }
                }}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg uppercase tracking-wider text-[10px] sm:text-[11px] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)] ${
                  difficulty === d
                    ? "bg-[var(--p1)] text-[#090B10] shadow-xs font-black"
                    : "text-[#C4CAD8] hover:text-white"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Mistakes, Timer & Pause */}
          <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold">
            <div
              className="flex items-center gap-1.5 bg-white px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#E8E8E5] text-[#6B7280]"
              aria-label={`Mistakes: ${mistakes}`}
            >
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span className="hidden sm:inline">Mistakes:</span>
              <ScorePulse value={mistakes}>
                <span className={mistakes > 0 ? "text-rose-400 font-black" : "font-black"}>
                  {mistakes}
                </span>
              </ScorePulse>
            </div>

            <div
              className="flex items-center gap-1.5 bg-white px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#E8E8E5] font-mono text-[#202124]"
              aria-label={`Elapsed time: ${formatTime(timerSeconds)}`}
            >
              <Clock className="w-3.5 h-3.5 text-[#6B7280]" />
              <span>{formatTime(timerSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              disabled={isCompleted}
              aria-label={isPaused ? "Resume game" : "Pause game"}
              title={isPaused ? "Resume [P]" : "Pause [P]"}
              className="p-2 bg-white rounded-xl border border-[#E8E8E5] hover:bg-[#F0F0ED] text-[#6B7280] hover:text-[#202124] transition-colors cursor-pointer disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)]"
            >
              {isPaused ? (
                <Play className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* 2. SPLIT WORKSPACE */}
        <div className="sudoku-split w-full flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5 sm:gap-6">
          {/* LEFT COLUMN: 9x9 Sudoku Grid */}
          <div className="flex-1 w-full max-w-[min(100%,calc(var(--play-height,calc(100dvh-100px))-155px),680px)]">
            <GameShake shakeKey={shakeKey}>
              <div className="relative bg-[var(--game-panel)] border-2 border-[#64748B]/70 rounded-2xl sm:rounded-3xl p-1.5 sm:p-2.5 shadow-md aspect-square w-full">
                {/* Paused Overlay */}
                {isPaused && !isCompleted && (
                  <div className="absolute inset-0 bg-[#0A111D]/95 backdrop-blur-md rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center p-6 text-center space-y-4 z-20">
                    <div className="w-14 h-14 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shadow-sm">
                      <Pause className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-black text-white">Game Paused</h3>
                    <p className="text-xs text-slate-300 max-w-xs">
                      Progress is saved automatically. Resume whenever you&apos;re ready.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsPaused(false)}
                      className="px-6 py-2.5 rounded-xl bg-[var(--p1)] text-[#090B10] font-extrabold text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Resume Game</span>
                    </button>
                  </div>
                )}

                <div
                  role="grid"
                  aria-label="9 by 9 Sudoku board"
                  className="grid grid-cols-9 grid-rows-9 w-full h-full border-2 border-[#94A3B8]/65 rounded-xl overflow-hidden bg-[#0E1522]"
                >
                  {currentGrid.map((row, r) =>
                    row.map((val, c) => {
                      const cellKey = `${r}-${c}`;
                      const isInitial = initialGrid[r][c] !== 0;
                      const isSelected = selectedCell?.[0] === r && selectedCell?.[1] === c;
                      const isSameRowOrCol =
                        selectedCell !== null && (selectedCell[0] === r || selectedCell[1] === c);
                      const isSameBox =
                        selectedCell !== null &&
                        getBoxIndex(r, c) === getBoxIndex(selectedCell[0], selectedCell[1]);
                      const isSameNum = selectedNumber !== null && val === selectedNumber;
                      const hasConflict = conflicts.has(cellKey) || checkedWrongCells.has(cellKey);
                      const justPlaced = lastPlacedCell === cellKey && !reducedMotion;

                      const borderBottom =
                        (r + 1) % 3 === 0 && r !== 8
                          ? "border-b-[2.5px] border-b-[#94A3B8]/65"
                          : "border-b border-b-[#334155]/65";
                      const borderRight =
                        (c + 1) % 3 === 0 && c !== 8
                          ? "border-r-[2.5px] border-r-[#94A3B8]/65"
                          : "border-r border-r-[#334155]/65";

                      const squareState = isSelected
                        ? "selected"
                        : hasConflict
                        ? "error"
                        : isSameNum
                        ? "same"
                        : isSameRowOrCol || isSameBox
                        ? "near"
                        : "plain";

                      const cellNotes = notes[r][c];
                      const cellDesc =
                        val > 0
                          ? `${isInitial ? "given " : ""}${val}${hasConflict ? ", conflict" : ""}`
                          : cellNotes.length > 0
                          ? `empty, notes ${cellNotes.join(" ")}`
                          : "empty";

                      return (
                        <button
                          key={cellKey}
                          ref={(el) => {
                            if (cellRefs.current[r]) cellRefs.current[r][c] = el;
                          }}
                          type="button"
                          role="gridcell"
                          aria-rowindex={r + 1}
                          aria-colindex={c + 1}
                          aria-selected={isSelected}
                          aria-readonly={isInitial}
                          aria-label={`Row ${r + 1} Column ${c + 1}, ${cellDesc}`}
                          data-square={squareState}
                          data-given={isInitial}
                          onClick={() => {
                            sound.playClick();
                            setSelectedCell([r, c]);
                          }}
                          className={`relative flex items-center justify-center font-bold text-base sm:text-lg cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white ${borderBottom} ${borderRight} ${
                            isSelected || hasConflict || isSameNum ? "font-black" : ""
                          } ${isSelected ? "z-10" : ""} ${justPlaced ? "animate-game-pop" : ""}`}
                        >
                          {val > 0 ? (
                            <span>{val}</span>
                          ) : cellNotes.length > 0 ? (
                            <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-0.5 text-[8px] sm:text-[9px] leading-none text-[#A8B3C8] font-semibold pointer-events-none select-none">
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                                <span key={n} className="flex items-center justify-center">
                                  {cellNotes.includes(n) ? n : ""}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Completion Overlay */}
                {isCompleted && (
                  <VictoryCallout className="absolute inset-0 bg-[#0A111D]/95 backdrop-blur-md rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center p-6 text-center space-y-3 z-30 border border-emerald-500/30">
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shadow-md">
                      <Trophy className="w-9 h-9" />
                    </div>
                    <h3 className="text-2xl font-black text-white">Sudoku Solved!</h3>
                    <p className="text-xs text-slate-300 max-w-xs leading-relaxed">
                      Cleared on{" "}
                      <span className="uppercase font-bold text-[var(--p1)]">{difficulty}</span> in{" "}
                      <strong className="text-white">{formatTime(timerSeconds)}</strong> with{" "}
                      {mistakes === 0 ? "zero mistakes" : `${mistakes} mistake(s)`} and{" "}
                      {SUDOKU_MAX_HINTS - hintsLeft} hint(s) used.
                    </p>
                    {finalScore !== null && (
                      <div className="px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-black">
                        Final Score: {finalScore.toLocaleString()} pts
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => startNewPuzzle(difficulty)}
                      className="mt-2 px-6 py-2.5 rounded-xl bg-[var(--p1)] text-[#090B10] font-black text-xs shadow-md active:scale-95 cursor-pointer hover:brightness-110 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Play Again
                    </button>
                  </VictoryCallout>
                )}
              </div>
            </GameShake>

            {/* Feedback Status Banner */}
            <div className="mt-3 min-h-[24px]" aria-live="polite">
              {statusBanner && (
                <GamePop>
                  <div
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold text-center ${
                      statusBanner.tone === "success"
                        ? "bg-emerald-500/12 border-emerald-500/30 text-emerald-300"
                        : statusBanner.tone === "error"
                        ? "bg-rose-500/12 border-rose-500/30 text-rose-300"
                        : statusBanner.tone === "warning"
                        ? "bg-amber-500/12 border-amber-500/30 text-amber-300"
                        : "bg-slate-800/70 border-slate-700 text-slate-200"
                    }`}
                  >
                    {statusBanner.text}
                  </div>
                </GamePop>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Controls & 3x3 Keypad */}
          <div className="w-full lg:w-[320px] xl:w-[340px] flex flex-col justify-between gap-4 p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-[#F7F7F5] border border-[#E8E8E5]">
            {/* Action Tools Bar */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-[#6B7280] uppercase tracking-wider mb-2">
                <span>Actions</span>
                <span className="text-[10px] font-normal normal-case">
                  Hint: -{SUDOKU_HINT_SCORE_COST} pts · Mistake: -{SUDOKU_MISTAKE_SCORE_COST} pts
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {/* Undo */}
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={historyIndex <= 0 || isPaused || isCompleted}
                  title="Undo [Ctrl+Z]"
                  className="flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 rounded-xl bg-white border border-[#E8E8E5] text-xs font-bold text-[#6B7280] hover:text-[#202124] hover:bg-[#F0F0ED] shadow-2xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)]"
                >
                  <Undo2 className="w-4 h-4" />
                  <span className="text-[10px]">Undo</span>
                </button>

                {/* Redo */}
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={
                    historyIndex < 0 ||
                    historyIndex >= history.length - 1 ||
                    isPaused ||
                    isCompleted
                  }
                  title="Redo [Ctrl+Y]"
                  className="flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 rounded-xl bg-white border border-[#E8E8E5] text-xs font-bold text-[#6B7280] hover:text-[#202124] hover:bg-[#F0F0ED] shadow-2xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)]"
                >
                  <Redo2 className="w-4 h-4" />
                  <span className="text-[10px]">Redo</span>
                </button>

                {/* Erase */}
                <button
                  type="button"
                  onClick={handleErase}
                  disabled={isPaused || isCompleted}
                  title="Erase cell [Backspace]"
                  className="flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 rounded-xl bg-white border border-[#E8E8E5] text-xs font-bold text-[#6B7280] hover:text-[#202124] hover:bg-[#F0F0ED] shadow-2xs transition-all cursor-pointer disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)]"
                >
                  <Eraser className="w-4 h-4" />
                  <span className="text-[10px]">Erase</span>
                </button>

                {/* Notes */}
                <button
                  type="button"
                  onClick={() => setNotesMode((prev) => !prev)}
                  aria-pressed={notesMode}
                  disabled={isPaused || isCompleted}
                  title="Toggle pencil notes [N]"
                  className={`flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 rounded-xl border text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)] ${
                    notesMode
                      ? "bg-[var(--p1)] text-[#090B10] border-[var(--p1)] shadow-xs"
                      : "bg-white border-[#E8E8E5] text-[#C4CAD8] hover:text-white"
                  }`}
                >
                  <Pencil className="w-4 h-4" />
                  <span className="text-[10px]">{notesMode ? "Notes ON" : "Notes"}</span>
                </button>

                {/* Check */}
                <button
                  type="button"
                  onClick={handleCheckBoard}
                  disabled={isPaused || isCompleted}
                  title="Check current entries [C]"
                  className="flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 rounded-xl bg-white border border-[#E8E8E5] text-xs font-bold text-[#6B7280] hover:text-[#202124] hover:bg-[#F0F0ED] shadow-2xs transition-all cursor-pointer disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)]"
                >
                  <CheckCheck className="w-4 h-4 text-sky-400" />
                  <span className="text-[10px]">Check</span>
                </button>

                {/* Hint */}
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={hintsLeft <= 0 || isPaused || isCompleted}
                  title="Reveal Hint [H]"
                  className="flex flex-col items-center justify-center gap-1 min-h-[54px] py-2 rounded-xl bg-white border border-[#E8E8E5] text-xs font-bold text-[#6B7280] hover:text-[#202124] hover:bg-[#F0F0ED] shadow-2xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)]"
                >
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <span className="text-[10px]">Hint ({hintsLeft})</span>
                </button>
              </div>
            </div>

            {/* 3x3 Number Pad */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-[#6B7280] uppercase tracking-wider mb-2">
                <span>Number Pad</span>
                <span className="text-[10px] font-normal lowercase text-[#9CA3AF]">
                  remaining count shown
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                  const remaining = numberStats.remaining[num];
                  const isNumComplete = remaining === 0;
                  const isSelectedNum = selectedNumber === num;

                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleInputNumber(num)}
                      disabled={isNumComplete || isPaused || isCompleted}
                      aria-label={`Enter ${num}${isNumComplete ? ", all 9 placed" : `, ${remaining} remaining`}`}
                      className={`group relative flex flex-col items-center justify-center min-h-[56px] py-2.5 rounded-2xl border transition-all duration-150 active:scale-95 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)] ${
                        isNumComplete
                          ? "bg-[#0E1522] border-white/10 text-[#64748B] opacity-45 cursor-default"
                          : isSelectedNum
                          ? "bg-[var(--p1)] text-[#090B10] border-[var(--p1)] shadow-sm ring-2 ring-[var(--p1)]/50"
                          : "bg-[#151D2B] border-[var(--game-border)] hover:border-[var(--p1)]/60 text-white shadow-2xs"
                      }`}
                    >
                      <span className="text-xl sm:text-2xl font-black leading-none">
                        {num}
                      </span>
                      <span
                        className={`text-[10px] font-bold mt-1 leading-none ${
                          isNumComplete
                            ? "text-[#4ADE80] font-extrabold"
                            : isSelectedNum
                            ? "text-[#090B10]/80 font-extrabold"
                            : "text-[#B6BBCB]"
                        }`}
                      >
                        {isNumComplete ? "✓" : `${remaining} left`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="pt-2 border-t border-[#E8E8E5] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => startNewPuzzle(difficulty)}
                className="flex-1 min-h-[42px] py-2 px-3 rounded-xl bg-white border border-[#E8E8E5] hover:bg-[#F0F0ED] text-[#202124] text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p1)]"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#6B7280]" />
                <span>New Game</span>
              </button>

              <div className="hidden sm:flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-[#E8E8E5] text-[10px] text-[#6B7280] font-mono shadow-2xs">
                <Keyboard className="w-3.5 h-3.5 text-[#9CA3AF]" />
                <span>1-9 · Arrows · N/H/C</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
