import test from "node:test";
import assert from "node:assert/strict";
import {
  createSlidingPuzzleState,
  createSolvedBoard,
  generateShuffledBoard,
  isBetterSlidingRecord,
  isSolvableBoard,
  isSolvedBoard,
  moveSlidingByDirection,
  moveSlidingTile,
  tickSlidingPuzzle,
  undoSlidingMove,
} from "../src/lib/games/slidingPuzzle";

test("Sliding Puzzle: 100 generated seeds per size (3x3 and 4x4) are solvable and never start solved", () => {
  for (const size of [3, 4] as const) {
    for (let seed = 1; seed <= 100; seed++) {
      const board = generateShuffledBoard(size, seed);
      assert.equal(isSolvedBoard(board), false, `Seed ${seed} (${size}x${size}) started solved`);
      assert.equal(isSolvableBoard(board, size), true, `Seed ${seed} (${size}x${size}) is unsolvable`);
    }
  }
});

test("Sliding Puzzle: Illegal diagonal moves are rejected and undo at initial state is a no-op", () => {
  const solved = createSolvedBoard(3);
  // Blank is at 8 (2,2). Tile 4 (1,1) is diagonal to (2,2).
  const state = {
    ...createSlidingPuzzleState(3, 1),
    board: [...solved],
  };
  const diag = moveSlidingTile(state, 4);
  assert.equal(diag.moved, false);
  assert.equal(diag.state.actions, 0);
  assert.equal(diag.state.timingStarted, false);

  // Undo at initial state does nothing
  const undoInit = undoSlidingMove(state);
  assert.equal(undoInit.undone, false);
  assert.equal(undoInit.state.actions, 0);
});

test("Sliding Puzzle: One-move win stops timing immediately, undo counts as action", () => {
  // 3x3 one move away from solved: [1,2,3,4,5,6,7,0,8]
  let state = {
    ...createSlidingPuzzleState(3, 5),
    board: [1, 2, 3, 4, 5, 6, 7, 0, 8],
  };

  // Timing has not started before first move
  state = tickSlidingPuzzle(state, 5000);
  assert.equal(state.elapsedMs, 0);

  // Move right tile (8) left into blank (index 7) via keyboard LEFT
  // Wait: if we move LEFT (slides tile right of blank -> index 8 into 7), that wins!
  // Let's test Undo first by sliding tile 7 RIGHT into blank (index 6 -> 7)
  const step1 = moveSlidingByDirection(state, "RIGHT");
  assert.equal(step1.moved, true);
  assert.equal(step1.solved, false);
  assert.equal(step1.state.timingStarted, true);
  assert.equal(step1.state.actions, 1);

  const timed = tickSlidingPuzzle(step1.state, 1200);
  assert.equal(timed.elapsedMs, 1200);

  const undone = undoSlidingMove(timed);
  assert.equal(undone.undone, true);
  assert.equal(undone.state.actions, 2); // undo counts as an action!
  assert.deepEqual(undone.state.board, [1, 2, 3, 4, 5, 6, 7, 0, 8]);

  // Now do the winning move: LEFT slides tile 8 from index 8 into blank index 7
  const win = moveSlidingByDirection(undone.state, "LEFT");
  assert.equal(win.moved, true);
  assert.equal(win.solved, true);
  assert.equal(win.state.phase, "finished");
  assert.equal(win.state.actions, 3);

  // Ticking after win does not advance elapsedMs
  const afterWin = tickSlidingPuzzle(win.state, 3000);
  assert.equal(afterWin.elapsedMs, 1200);

  // Ranking comparison: fewer actions wins, ties broken by lower timeMs
  assert.equal(
    isBetterSlidingRecord({ actions: 10, timeMs: 9000 }, { actions: 12, timeMs: 5000 }),
    true
  );
  assert.equal(
    isBetterSlidingRecord({ actions: 10, timeMs: 4000 }, { actions: 10, timeMs: 5000 }),
    true
  );
});
