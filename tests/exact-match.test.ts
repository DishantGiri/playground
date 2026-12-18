import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  countExactPlaceMatches,
  createExactMatchState,
  handleExactMatchAction,
  isValidExactCode,
  pickBotExactGuess,
  sanitizeExactMatchForViewer,
} from "../src/lib/games/exactMatch";
import { createRoom, getRoom, handleRoomAction, joinRoom } from "../src/lib/multiplayerStore";

describe("Exact Match 1-5 Number Game", () => {
  it("validates 1-to-5 unique codes and counts strictly exact place matches only", () => {
    assert.equal(isValidExactCode([1, 2, 3, 4, 5]), true);
    assert.equal(isValidExactCode([5, 3, 1, 4, 2]), true);
    assert.equal(isValidExactCode([1, 1, 2, 3, 4]), false);
    assert.equal(isValidExactCode([1, 2, 3, 4, 6]), false);
    assert.equal(isValidExactCode([1, 2, 3]), false);

    // Wrong places (all 5 digits present but shifted) MUST return 0!
    assert.equal(countExactPlaceMatches([2, 3, 4, 5, 1], [1, 2, 3, 4, 5]), 0);
    // Exact index 0 and index 2 match
    assert.equal(countExactPlaceMatches([1, 5, 3, 2, 4], [1, 2, 3, 4, 5]), 2);
    // All 5 exact match
    assert.equal(countExactPlaceMatches([4, 2, 5, 1, 3], [4, 2, 5, 1, 3]), 5);
  });

  it("isolates opponent secret in server state and completes 1v1 match cleanly", () => {
    const state = createExactMatchState(1);
    assert.equal(handleExactMatchAction(state, 1, "lock_secret", [1, 2, 3, 4, 5]).ok, true);
    assert.equal(state.phase, "setup");
    assert.equal(handleExactMatchAction(state, 2, "lock_secret", [5, 4, 3, 2, 1]).ok, true);
    assert.equal(state.phase, "playing");

    // Viewer 1 sees only own secret; opponent's revealedSecrets remain null
    const v1 = sanitizeExactMatchForViewer(state, 1);
    assert.deepEqual(v1.mySecret, [1, 2, 3, 4, 5]);
    assert.equal(v1.revealedSecrets, null);

    // Out-of-turn blocked
    assert.equal(handleExactMatchAction(state, 2, "submit_guess", [1, 2, 3, 4, 5]).ok, false);

    // P1 guesses [5, 1, 3, 4, 2] vs [5, 4, 3, 2, 1] -> matches index 0 (5) and index 2 (3) = 2
    assert.equal(handleExactMatchAction(state, 1, "submit_guess", [5, 1, 3, 4, 2]).ok, true);
    assert.equal(state.history[0].exactMatches, 2);
    assert.equal(state.currentTurn, 2);

    // P2 cracks all 5 of P1's secret
    assert.equal(handleExactMatchAction(state, 2, "submit_guess", [1, 2, 3, 4, 5]).ok, true);
    assert.equal(state.phase, "done");
    assert.equal(state.winner, 2);

    const endView = sanitizeExactMatchForViewer(state, 1);
    assert.deepEqual(endView.revealedSecrets?.p2, [5, 4, 3, 2, 1]);
  });

  it("integrates into multiplayerStore rooms cleanly with rematch & score tracking", () => {
    const c = createRoom("exact-match", "P1");
    const code = c.room!.code;
    const j = joinRoom(code, "P2");
    assert.equal(j.success, true);

    handleRoomAction(code, c.playerToken!, "lock_secret", { code: [2, 4, 1, 5, 3] });
    handleRoomAction(code, j.playerToken!, "lock_secret", { code: [3, 1, 5, 2, 4] });

    const r1 = getRoom(code, c.playerToken!).room!;
    assert.equal(r1.exactMatch?.phase, "playing");
    assert.deepEqual(r1.exactMatch?.mySecret, [2, 4, 1, 5, 3]);

    const winRes = handleRoomAction(code, c.playerToken!, "submit_guess", { code: [3, 1, 5, 2, 4] });
    assert.equal(winRes.success, true);
    assert.equal(winRes.room?.status, "finished");
    assert.equal(winRes.room?.winner, 1);
    assert.equal(winRes.room?.scores.p1, 1);
  });

  it("bot solver narrows permutations using previous exact-match counts", () => {
    const guess = pickBotExactGuess([{ player: 2, guess: [1, 2, 3, 4, 5], exactMatches: 5, turn: 1, at: 0 }], 7);
    assert.deepEqual(guess, [1, 2, 3, 4, 5]);
  });
});
