import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceRps,
  chooseRps,
  createRps,
  decide,
  moves,
  pickBotRpsMove,
  RPS_REVEAL_MS,
} from "../src/lib/games/rps";
import {
  createRoom,
  joinRoom,
  getRoom,
  handleRoomAction,
  clearRoomTimer,
} from "../src/lib/multiplayerStore";

test("all nine pairings and timeout rules", () => {
  for (const [i, a] of moves.entries()) {
    for (const [j, b] of moves.entries()) {
      assert.equal(decide([a, b]), [[0, 2, 1], [1, 0, 2], [2, 1, 0]][i][j]);
    }
  }
  assert.equal(decide(["Paper", null]), 1);
  assert.equal(decide([null, "Rock"]), 2);
  const s = createRps(0);
  for (let i = 0; i < 3; i++) {
    assert.ok(!chooseRps(s, 1, s.id, s.round, "Paper", s.until));
    advanceRps(s, s.until);
    advanceRps(s, s.until);
  }
  assert.equal(s.phase, "done");
});

test("locked moves remain secret even across reconnect, stale actions rejected", () => {
  const { room, playerToken: a } = createRoom("rps-arena", "A", "0042");
  const b = joinRoom(room.code, "B").playerToken!;
  const r = getRoom(room.code).room!.rps!;
  const payload = { match: r.id, round: 1, move: "Scissors" };
  assert.ok(handleRoomAction(room.code, a, "choose", payload).success);
  assert.ok(!handleRoomAction(room.code, a, "choose", payload).success);
  for (const token of [a, b, undefined]) {
    const snap = getRoom(room.code, token).room!;
    assert.ok(snap.rps?.locked[0]);
    for (const secret of [a, b, "Scissors"]) {
      assert.ok(!JSON.stringify(snap).includes(secret));
    }
  }
  assert.ok(
    handleRoomAction(room.code, b, "choose", { ...payload, move: "Rock" }).success
  );
  const revealed = getRoom(room.code).room!;
  assert.equal(revealed.scores.p2, 1);
  assert.equal(revealed.rps?.phase, "reveal");
  assert.equal(revealed.rps?.history[0].moves[0], "Scissors");
  assert.equal(revealed.rps?.history[0].moves[1], "Rock");
  assert.ok(!handleRoomAction(room.code, a, "choose", payload).success);
  clearRoomTimer(room.code);
});

test("first to five, synchronized reveal duration, bot picker, no replay", () => {
  const s = createRps(1000);
  assert.equal(chooseRps(s, 1, s.id, 1, "Rock", 1200), true);
  assert.equal(chooseRps(s, 2, s.id, 1, "Scissors", 1300), true);
  assert.equal(s.phase, "reveal");
  assert.equal(s.until, 1300 + RPS_REVEAL_MS);
  assert.equal(advanceRps(s, 1300 + RPS_REVEAL_MS - 1), false);
  assert.equal(advanceRps(s, 1300 + RPS_REVEAL_MS), true);
  assert.equal(s.round, 2);

  for (let i = 2; i <= 5; i++) {
    chooseRps(s, 1, s.id, i, "Rock", s.until - 10);
    chooseRps(s, 2, s.id, i, "Scissors", s.until - 5);
    advanceRps(s, s.until);
  }
  assert.deepEqual(s.points, [5, 0]);
  assert.equal(s.phase, "done");
  const next = createRps(0);
  assert.equal(chooseRps(next, 1, s.id, 1, "Rock", 1), false);

  // Bot move helper always produces valid move
  for (let i = 0; i < 12; i++) {
    const bot = pickBotRpsMove(s.history, () => i / 12);
    assert.ok(moves.includes(bot));
  }
});
