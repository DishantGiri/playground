import test from "node:test";
import assert from "node:assert/strict";
import {
  REACTION_GO_WINDOW_MS,
  REACTION_MAX_DELAY_MS,
  REACTION_MIN_DELAY_MS,
  REACTION_TIE_WINDOW_MS,
  advanceReactionDuelClock,
  computeGoDelayMs,
  createReactionDuelState,
  readyUpReactionRound,
  submitReactionTap,
} from "../src/lib/games/reactionDuel";
import {
  createRoom,
  handleRoomAction,
  joinRoom,
} from "../src/lib/multiplayerStore";

test("Reaction Duel: Delay stays in [1500, 4000) ms and both players must ready up", () => {
  assert.equal(computeGoDelayMs(0), REACTION_MIN_DELAY_MS);
  const maxDelay = computeGoDelayMs(0.999999);
  assert.ok(maxDelay >= REACTION_MIN_DELAY_MS && maxDelay < REACTION_MAX_DELAY_MS);

  const state = createReactionDuelState(3);
  const r1 = readyUpReactionRound(state, 1, 1000, 0.5);
  assert.equal(r1.started, false);
  assert.equal(r1.state.phase, "waiting");

  // Duplicate ready from P1 does not start
  const r1Dup = readyUpReactionRound(r1.state, 1, 1050, 0.5);
  assert.equal(r1Dup.started, false);

  const r2 = readyUpReactionRound(r1Dup.state, 2, 1100, 0.4); // 1500 + 1000 = 2500ms
  assert.equal(r2.started, true);
  assert.equal(r2.state.phase, "ready");
  assert.equal(r2.state.scheduledGoTime, 1100 + 2500);
});

test("Reaction Duel: False start forfeits round and awards opponent", () => {
  let state = createReactionDuelState(3);
  state = readyUpReactionRound(state, 1, 1000, 0).state;
  state = readyUpReactionRound(state, 2, 1000, 0).state;
  assert.equal(state.phase, "ready");

  // P1 taps 500ms before GO
  const res = submitReactionTap(state, { p1: 0, p2: 0 }, 1, 2000, {
    playerNames: { p1: "Alice", p2: "Bob" },
  });
  assert.equal(res.state.phase, "round-over");
  assert.equal(res.state.p1TapTime, -1);
  assert.equal(res.state.roundWinner, 2);
  assert.deepEqual(res.scores, { p1: 0, p2: 1 });
});

test("Reaction Duel: Simultaneous taps within 35ms replay round without scoring", () => {
  let state = createReactionDuelState(3);
  state = readyUpReactionRound(state, 1, 0, 0).state;
  state = readyUpReactionRound(state, 2, 0, 0).state; // GO at 1500

  // P1 taps at 1700 (200ms)
  const tap1 = submitReactionTap(state, { p1: 1, p2: 0 }, 1, 1700);
  assert.equal(tap1.state.phase, "go"); // still open for 35ms tie window!

  // P2 taps at 1730 (30ms later <= 35ms) -> Replay!
  const tap2 = submitReactionTap(tap1.state, tap1.scores, 2, 1730);
  assert.equal(tap2.state.phase, "round-over");
  assert.equal(tap2.state.roundWinner, "draw");
  assert.deepEqual(tap2.scores, { p1: 1, p2: 0 });

  // Boundary: 36ms apart -> P1 wins
  let s2 = readyUpReactionRound(tap2.state, 1, 2000, 0).state;
  s2 = readyUpReactionRound(s2, 2, 2000, 0).state; // GO at 3500
  const t1 = submitReactionTap(s2, { p1: 1, p2: 0 }, 1, 3700);
  const t2 = submitReactionTap(t1.state, t1.scores, 2, 3700 + REACTION_TIE_WINDOW_MS + 1);
  assert.equal(t2.state.roundWinner, 1);
  assert.deepEqual(t2.scores, { p1: 2, p2: 0 });
});

test("Reaction Duel: Repeated input by same player is ignored and one tap beats no tap", () => {
  let state = createReactionDuelState(3);
  state = readyUpReactionRound(state, 1, 0, 0).state;
  state = readyUpReactionRound(state, 2, 0, 0).state; // GO at 1500

  const first = submitReactionTap(state, { p1: 0, p2: 0 }, 1, 1700);
  const dup = submitReactionTap(first.state, first.scores, 1, 1710);
  assert.equal(dup.state.p1TapTime, 200);
  assert.equal(dup.state.phase, "go");

  // After 35ms window closes without P2 tapping, P1 wins round
  const closed = advanceReactionDuelClock(dup.state, dup.scores, 1736);
  assert.equal(closed.state.phase, "round-over");
  assert.equal(closed.state.roundWinner, 1);
  assert.deepEqual(closed.scores, { p1: 1, p2: 0 });
});

test("Reaction Duel: Two timeouts replay and 3 consecutive empty rounds end idle session", () => {
  let state = createReactionDuelState(3);
  let scores = { p1: 1, p2: 0 };

  for (let i = 1; i <= 3; i++) {
    state = readyUpReactionRound(state, 1, i * 10000, 0).state;
    state = readyUpReactionRound(state, 2, i * 10000, 0).state;
    const goAt = state.scheduledGoTime!;
    const afterGo = advanceReactionDuelClock(state, scores, goAt);
    assert.equal(afterGo.state.phase, "go");

    const expired = advanceReactionDuelClock(
      afterGo.state,
      afterGo.scores,
      goAt + REACTION_GO_WINDOW_MS
    );
    state = expired.state;
    scores = expired.scores;
    assert.equal(state.phase, "round-over");
    assert.equal(state.roundWinner, "draw");
    assert.equal(state.consecutiveEmptyRounds, i);
    assert.equal(expired.matchEnded, i === 3);
  }
});

test("Reaction Duel Room: Leading-zero room code, hidden scheduledGoTime, and rematch reset", () => {
  const { room, playerToken: p1Tok } = createRoom(
    "reaction-duel",
    "Speedy",
    "0042",
    { isPublic: false, lobbyMode: false }
  );
  assert.equal(room.code, "0042");

  const joinRes = joinRoom("0042", "Blink");
  assert.equal(joinRes.success, true);
  const p2Tok = joinRes.playerToken!;

  // Both ready up
  handleRoomAction("0042", p1Tok, "ready_round");
  const r2 = handleRoomAction("0042", p2Tok, "ready_round");
  assert.equal(r2.success, true);
  assert.equal(r2.room?.reactionDuel?.phase, "ready");
  // Secret scheduledGoTime must NOT be exposed to clients during ready phase
  assert.equal(r2.room?.reactionDuel?.scheduledGoTime, null);

  // False start by P1 gives P2 a point
  const fs = handleRoomAction("0042", p1Tok, "tap");
  assert.equal(fs.room?.scores.p2, 1);

  // Rematch resets scores and phase cleanly
  const rematchRes = handleRoomAction("0042", p1Tok, "rematch");
  assert.equal(rematchRes.success, true);
  assert.deepEqual(rematchRes.room?.scores, { p1: 0, p2: 0 });
  assert.equal(rematchRes.room?.reactionDuel?.phase, "waiting");
});
