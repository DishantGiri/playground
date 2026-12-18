import test from "node:test";
import assert from "node:assert/strict";
import {
  SUDOKU_DIFFICULTIES,
  calculateSudokuScore,
  clearNotesAroundPlacement,
  cloneGrid,
  createSudokuPuzzle,
  findIncorrectCells,
  findSudokuConflicts,
  isSudokuSolved,
  isValidSolutionGrid,
  parseSudokuString,
  pickHintTarget,
} from "../src/lib/games/sudoku";

test("Sudoku: generates valid 9x9 puzzle and solution for all difficulties via sudoku-gen", () => {
  for (const difficulty of SUDOKU_DIFFICULTIES) {
    const generated = createSudokuPuzzle(difficulty);
    assert.equal(generated.difficulty, difficulty);
    assert.equal(generated.initialGrid.length, 9);
    assert.equal(generated.solutionGrid.length, 9);
    assert.equal(isValidSolutionGrid(generated.solutionGrid), true);
    assert.equal(findSudokuConflicts(generated.initialGrid).size, 0);

    let empties = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = generated.initialGrid[r][c];
        if (val === 0) {
          empties++;
        } else {
          assert.equal(val, generated.solutionGrid[r][c]);
        }
      }
    }
    assert.ok(empties > 0, `Expected empty cells in ${difficulty} puzzle`);
    assert.equal(isSudokuSolved(generated.initialGrid, generated.solutionGrid), false);
    assert.equal(isSudokuSolved(generated.solutionGrid, generated.solutionGrid), true);
  }
});

test("Sudoku: parses 81-char strings safely and rejects malformed dimensions or chars", () => {
  const sample = `${"123456789".repeat(9)}`;
  const parsedAllowEmpty = parseSudokuString(`-${sample.slice(1)}`, true);
  assert.ok(parsedAllowEmpty);
  assert.equal(parsedAllowEmpty[0][0], 0);
  assert.equal(parsedAllowEmpty[0][1], 2);

  assert.equal(parseSudokuString(`-${sample.slice(1)}`, false), null);
  assert.equal(parseSudokuString("12345", true), null);
  assert.equal(parseSudokuString(`x${sample.slice(1)}`, true), null);
});

test("Sudoku: detects conflicts across row, column, and 3x3 box without clearing entries", () => {
  const puzzle = createSudokuPuzzle("easy");
  const board = cloneGrid(puzzle.solutionGrid);

  // Swap/duplicate row cell to trigger row, column, and box conflict
  const targetVal = board[0][0];
  board[0][1] = targetVal;

  const conflicts = findSudokuConflicts(board);
  assert.equal(conflicts.has("0-0"), true);
  assert.equal(conflicts.has("0-1"), true);
  assert.equal(isSudokuSolved(board, puzzle.solutionGrid), false);
});

test("Sudoku: findIncorrectCells, pickHintTarget, notes clearing, and score deductions work deterministically", () => {
  const puzzle = createSudokuPuzzle("medium");
  const board = cloneGrid(puzzle.initialGrid);

  const firstEmpty = pickHintTarget(board, puzzle.solutionGrid, null);
  assert.ok(firstEmpty);
  const [er, ec] = firstEmpty;
  const correctDigit = puzzle.solutionGrid[er][ec];
  const wrongDigit = (correctDigit % 9) + 1;

  board[er][ec] = wrongDigit;
  const wrongCells = findIncorrectCells(board, puzzle.initialGrid, puzzle.solutionGrid);
  assert.equal(wrongCells.has(`${er}-${ec}`), true);

  // Targeted hint should fix an already-selected wrong cell
  const hintChoice = pickHintTarget(board, puzzle.solutionGrid, [er, ec]);
  assert.deepEqual(hintChoice, [er, ec]);

  const notes = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => [1, 2, 3, correctDigit]));
  const updatedNotes = clearNotesAroundPlacement(notes, er, ec, correctDigit);
  assert.deepEqual(updatedNotes[er][ec], []);
  assert.equal(updatedNotes[er][(ec + 1) % 9].includes(correctDigit), false);

  const cleanScore = calculateSudokuScore("hard", 120, 0, 0);
  const penalizedScore = calculateSudokuScore("hard", 120, 2, 1);
  assert.equal(cleanScore - penalizedScore, 230); // 2 * 40 + 1 * 150
});
