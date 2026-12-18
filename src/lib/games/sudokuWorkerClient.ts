"use client";

import {
  createSudokuPuzzle,
  type GeneratedSudokuPuzzle,
  type SudokuDifficulty,
} from "./sudoku";

let sharedWorker: Worker | null = null;
let seqId = 0;

interface PendingJob {
  resolve: (puzzle: GeneratedSudokuPuzzle) => void;
  reject: (err: Error) => void;
}

const pendingJobs = new Map<number, PendingJob>();

function getOrCreateWorker(): Worker | null {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return null;
  }
  if (sharedWorker) return sharedWorker;

  try {
    sharedWorker = new Worker(new URL("./sudoku.worker.ts", import.meta.url), {
      type: "module",
    });
    sharedWorker.onmessage = (ev: MessageEvent<{ id: number; ok: boolean; puzzle?: GeneratedSudokuPuzzle; error?: string }>) => {
      const { id, ok, puzzle, error } = ev.data;
      const job = pendingJobs.get(id);
      if (!job) return;
      pendingJobs.delete(id);
      if (ok && puzzle) {
        job.resolve(puzzle);
      } else {
        job.reject(new Error(error || "Sudoku worker generation failed"));
      }
    };
    sharedWorker.onerror = () => {
      terminateSudokuWorker();
    };
    return sharedWorker;
  } catch {
    sharedWorker = null;
    return null;
  }
}

/**
 * Generates a unique-solution Sudoku puzzle off the main thread in a reusable Web Worker,
 * with graceful main-thread fallback if Workers are unavailable.
 */
export async function generateSudokuInWorker(
  difficulty: SudokuDifficulty
): Promise<GeneratedSudokuPuzzle> {
  const worker = getOrCreateWorker();
  if (!worker) {
    return createSudokuPuzzle(difficulty);
  }

  const id = ++seqId;
  return new Promise<GeneratedSudokuPuzzle>((resolve, reject) => {
    pendingJobs.set(id, { resolve, reject });
    try {
      worker.postMessage({ id, difficulty });
    } catch {
      pendingJobs.delete(id);
      resolve(createSudokuPuzzle(difficulty));
    }
  });
}

export function terminateSudokuWorker(): void {
  if (sharedWorker) {
    sharedWorker.terminate();
    sharedWorker = null;
  }
  for (const [, job] of pendingJobs) {
    job.reject(new Error("Sudoku worker terminated"));
  }
  pendingJobs.clear();
}
