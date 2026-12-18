/// <reference lib="webworker" />
import { createSudokuPuzzle, type SudokuDifficulty } from "./sudoku";

interface GenerateRequest {
  id: number;
  difficulty: SudokuDifficulty;
}

self.onmessage = (event: MessageEvent<GenerateRequest>) => {
  const { id, difficulty } = event.data;
  try {
    const puzzle = createSudokuPuzzle(difficulty);
    self.postMessage({ id, ok: true, puzzle });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : "Failed to generate puzzle",
    });
  }
};
