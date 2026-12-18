import test from "node:test";
import assert from "node:assert/strict";
import {
  clearRoomTimer,
  createRoom,
  handleRoomAction,
  joinRoom,
} from "../src/lib/multiplayerStore";

test("Connect Four rejects full column drops and detects diagonal wins cleanly", () => {
  const host = createRoom("connect-4", "HostC4", undefined, { lobbyMode: false });
  const code = host.room.code;
  const join = joinRoom(code, "GuestC4");
  assert.equal(join.success, true);

  const p1 = host.playerToken;
  const p2 = join.playerToken!;

  // Fill column 0 cleanly (6 discs alternating turns)
  for (let i = 0; i < 6; i++) {
    const actor = i % 2 === 0 ? p1 : p2;
    const res = handleRoomAction(code, actor, "drop_disc", { col: 0 });
    assert.equal(res.success, true);
  }

  // 7th disc into full col 0 must fail cleanly
  const overflow = handleRoomAction(code, p1, "drop_disc", { col: 0 });
  assert.equal(overflow.success, false);

  // Diagonal 4-in-a-row win setup on a fresh board
  const host2 = createRoom("connect-4", "DiagH", undefined, { lobbyMode: false });
  const c2 = host2.room.code;
  const join2 = joinRoom(c2, "DiagG");
  const h = host2.playerToken;
  const g = join2.playerToken!;

  // P1(col1)->0, P2(col2)->0, P1(col2)->1, P2(col3)->0, P1(col3)->1, P2(col4)->0
  // P1(col3)->2, P2(col4)->1, P1(col4)->2, P2(col5)->0, P1(col4)->3 => diagonal [36, 30, 24, 18]
  const moves: Array<[string, number]> = [
    [h, 1], [g, 2], [h, 2], [g, 3], [h, 3], [g, 4],
    [h, 3], [g, 4], [h, 4], [g, 6], [h, 4],
  ];
  let lastRes;
  for (const [tok, col] of moves) {
    lastRes = handleRoomAction(c2, tok, "drop_disc", { col });
    assert.equal(lastRes.success, true);
  }
  assert.equal(lastRes?.room?.status, "finished");
  assert.equal(lastRes?.room?.winner, 1);
  assert.equal((lastRes?.room?.connectFour?.winningCells?.length ?? 0) >= 4, true);

  clearRoomTimer(code);
  clearRoomTimer(c2);
});

test("Tic-Tac-Toe rejects occupied/out-of-turn clicks and awards diagonal victory", () => {
  const host = createRoom("tic-tac-toe", "TTTHost", undefined, { lobbyMode: false });
  const code = host.room.code;
  const join = joinRoom(code, "TTTGuest");
  const p1 = host.playerToken;
  const p2 = join.playerToken!;

  assert.equal(handleRoomAction(code, p1, "move", { index: 0 }).success, true);
  // Duplicate occupied click by P2 rejected
  assert.equal(handleRoomAction(code, p2, "move", { index: 0 }).success, false);
  // Out-of-turn click by P1 rejected
  assert.equal(handleRoomAction(code, p1, "move", { index: 4 }).success, false);

  assert.equal(handleRoomAction(code, p2, "move", { index: 1 }).success, true);
  assert.equal(handleRoomAction(code, p1, "move", { index: 4 }).success, true);
  assert.equal(handleRoomAction(code, p2, "move", { index: 2 }).success, true);
  const win = handleRoomAction(code, p1, "move", { index: 8 });
  assert.equal(win.success, true);
  assert.equal(win.room?.status, "finished");
  assert.equal(win.room?.winner, 1);
  assert.deepEqual(win.room?.ticTacToe?.winningLine, [0, 4, 8]);

  clearRoomTimer(code);
});

test("Dots & Boxes closes two boxes with one shared edge and preserves extra turn", () => {
  const host = createRoom("dots-and-boxes", "DBHost", undefined, {
    lobbyMode: false,
    dotsGridSize: 3, // 2x2 boxes
  });
  const code = host.room.code;
  const join = joinRoom(code, "DBGuest");
  const p1 = host.playerToken;
  const p2 = join.playerToken!;

  // Frame boxes (0,0) and (0,1) missing ONLY shared vertical edge v-0-1
  const setupEdges: Array<[string, string]> = [
    [p1, "h-0-0"],
    [p2, "v-0-0"],
    [p1, "h-1-0"],
    [p2, "h-0-1"],
    [p1, "v-0-2"],
    [p2, "h-1-1"],
  ];
  for (const [tok, edge] of setupEdges) {
    const r = handleRoomAction(code, tok, "claim_edge", { edge });
    assert.equal(r.success, true);
  }

  // Now P1 claims shared center edge "v-0-1" -> scores +2 boxes and keeps turn!
  const dbl = handleRoomAction(code, p1, "claim_edge", { edge: "v-0-1" });
  assert.equal(dbl.success, true);
  assert.equal(dbl.room?.dotsAndBoxes?.p1Score, 2);
  assert.equal(dbl.room?.dotsAndBoxes?.boxes["0-0"], 1);
  assert.equal(dbl.room?.dotsAndBoxes?.boxes["0-1"], 1);
  assert.equal(dbl.room?.dotsAndBoxes?.currentTurn, 1);

  clearRoomTimer(code);
});

test("Nine Men's Morris triggers millToClaim and non-mill piece removal cleanly", () => {
  const host = createRoom("nine-mens-morris", "NMMHost", undefined, { lobbyMode: false });
  const code = host.room.code;
  const join = joinRoom(code, "NMMGuest");
  const p1 = host.playerToken;
  const p2 = join.playerToken!;

  assert.equal(handleRoomAction(code, p1, "place_piece", { pos: 0 }).success, true);
  assert.equal(handleRoomAction(code, p2, "place_piece", { pos: 8 }).success, true);
  assert.equal(handleRoomAction(code, p1, "place_piece", { pos: 1 }).success, true);
  assert.equal(handleRoomAction(code, p2, "place_piece", { pos: 9 }).success, true);

  // P1 places pos 2 completing mill [0,1,2]
  const mill = handleRoomAction(code, p1, "place_piece", { pos: 2 });
  assert.equal(mill.success, true);
  assert.equal(mill.room?.nineMensMorris?.millToClaim, true);
  assert.equal(mill.room?.nineMensMorris?.currentTurn, 1);

  // P1 removes P2's piece at 8
  const removed = handleRoomAction(code, p1, "remove_piece", { pos: 8 });
  assert.equal(removed.success, true);
  assert.equal(removed.room?.nineMensMorris?.millToClaim, false);
  assert.equal(removed.room?.nineMensMorris?.board[8], null);
  assert.equal(removed.room?.nineMensMorris?.currentTurn, 2);

  clearRoomTimer(code);
});
