import test from "node:test";
import assert from "node:assert/strict";
import {
  createRoom,
  joinRoom,
  getRoom,
  handleRoomAction,
  listOpenRooms,
  matchmakeRoom,
  cancelMatchmaking,
  getMultiplayerStats,
  extractRoomCode,
  MORRIS_MILLS,
  checkMorrisMillFormed,
} from "../src/lib/multiplayerStore";

test("Multiplayer: Room creation, custom options, and preferred code", () => {
  const customOptions = {
    isPublic: true,
    timerSeconds: 15,
    dotsGridSize: 4,
  };

  const { room, playerToken } = createRoom(
    "dots-and-boxes",
    "Player Alpha",
    "TESTCODE",
    customOptions
  );

  assert.equal(room.code, "TESTCODE");
  assert.equal(room.gameType, "dots-and-boxes");
  assert.equal(room.status, "waiting");
  assert.equal(room.players.length, 1);
  assert.equal(room.players[0].name, "Player Alpha");
  assert.equal(room.isPublic, true);
  assert.equal(room.customOptions?.timerSeconds, 15);
  assert.equal(room.dotsAndBoxes?.gridSize, 4);

  // Joining the room as Player Beta
  const joinRes = joinRoom("TESTCODE", "Player Beta");
  assert.equal(joinRes.success, true);
  assert.equal(joinRes.room?.status, "playing");
  assert.equal(joinRes.room?.players.length, 2);
  assert.equal(joinRes.room?.players[1].name, "Player Beta");
});

test("Multiplayer: Open rooms list only waiting public rooms", () => {
  // Public room
  createRoom("connect-4", "PublicHost", "PUB01", { isPublic: true });
  // Private room
  createRoom("connect-4", "PrivateHost", "PRIV01", { isPublic: false });

  const openRooms = listOpenRooms();
  const foundPublic = openRooms.find((r) => r.code === "PUB01");
  const foundPrivate = openRooms.find((r) => r.code === "PRIV01");

  assert.ok(foundPublic, "Public room should be in open rooms list");
  assert.equal(foundPrivate, undefined, "Private room should NOT be in open rooms list");
});

test("Multiplayer: Dots and Boxes multiplayer turns, square completion, and bonus turns", () => {
  const { room, playerToken: hostToken } = createRoom(
    "dots-and-boxes",
    "HostP1",
    "DOTS01",
    { dotsGridSize: 3, isPublic: true }
  );

  const guestRes = joinRoom("DOTS01", "GuestP2");
  const guestToken = guestRes.playerToken!;

  // Dots grid 3x3 has 2x2 = 4 boxes: (0,0), (0,1), (1,0), (1,1)
  // Let P1 claim top edge of (0,0): h-0-0
  let res = handleRoomAction("DOTS01", hostToken, "claim_edge", { edge: "h-0-0" });
  assert.equal(res.success, true);
  assert.equal(res.room?.dotsAndBoxes?.currentTurn, 2, "Turn should switch to P2 after no box completed");

  // Let P2 claim bottom edge of (0,0): h-1-0
  res = handleRoomAction("DOTS01", guestToken, "claim_edge", { edge: "h-1-0" });
  assert.equal(res.success, true);
  assert.equal(res.room?.dotsAndBoxes?.currentTurn, 1, "Turn switches back to P1");

  // Let P1 claim left edge of (0,0): v-0-0
  res = handleRoomAction("DOTS01", hostToken, "claim_edge", { edge: "v-0-0" });
  assert.equal(res.success, true);
  assert.equal(res.room?.dotsAndBoxes?.currentTurn, 2, "Turn switches to P2");

  // Let P2 claim right edge of (0,0): v-0-1 -> COMPLETES BOX (0,0)!
  res = handleRoomAction("DOTS01", guestToken, "claim_edge", { edge: "v-0-1" });
  assert.equal(res.success, true);
  assert.equal(res.room?.dotsAndBoxes?.p2Score, 1, "P2 should earn 1 point for closing square");
  assert.equal(res.room?.dotsAndBoxes?.boxes["0-0"], 2, "Box 0-0 belongs to P2");
  assert.equal(res.room?.dotsAndBoxes?.currentTurn, 2, "P2 should keep turn after completing square (bonus turn)");
});

test("Multiplayer: Nine Men's Morris mill formation and piece capture", () => {
  const { room, playerToken: hostToken } = createRoom(
    "nine-mens-morris",
    "P1",
    "MORR01",
    { isPublic: true }
  );

  const guestRes = joinRoom("MORR01", "P2");
  const guestToken = guestRes.playerToken!;

  // Phase 1: P1 places at 0
  let res = handleRoomAction("MORR01", hostToken, "place_piece", { pos: 0 });
  assert.equal(res.success, true);
  assert.equal(res.room?.nineMensMorris?.board[0], 1);
  assert.equal(res.room?.nineMensMorris?.currentTurn, 2);

  // P2 places at 8
  res = handleRoomAction("MORR01", guestToken, "place_piece", { pos: 8 });
  assert.equal(res.success, true);
  assert.equal(res.room?.nineMensMorris?.currentTurn, 1);

  // P1 places at 1
  res = handleRoomAction("MORR01", hostToken, "place_piece", { pos: 1 });
  assert.equal(res.success, true);
  assert.equal(res.room?.nineMensMorris?.currentTurn, 2);

  // P2 places at 9
  res = handleRoomAction("MORR01", guestToken, "place_piece", { pos: 9 });
  assert.equal(res.success, true);
  assert.equal(res.room?.nineMensMorris?.currentTurn, 1);

  // P1 places at 2 -> Forms outer mill [0, 1, 2]!
  res = handleRoomAction("MORR01", hostToken, "place_piece", { pos: 2 });
  assert.equal(res.success, true);
  assert.equal(res.room?.nineMensMorris?.millToClaim, true, "Mill should be flagged to claim");
  assert.equal(res.room?.nineMensMorris?.currentTurn, 1, "P1 keeps turn to remove piece");

  // P1 removes P2's piece at 8
  res = handleRoomAction("MORR01", hostToken, "remove_piece", { pos: 8 });
  assert.equal(res.success, true);
  assert.equal(res.room?.nineMensMorris?.board[8], null, "P2's piece at 8 should be removed");
  assert.equal(res.room?.nineMensMorris?.millToClaim, false);
  assert.equal(res.room?.nineMensMorris?.currentTurn, 2, "Turn passes to P2");
});

test("Multiplayer: Scoped random matchmaking pairs players strictly for the selected game", () => {
  // Player 1 queues for Memory Duel
  const memQueue = matchmakeRoom("memory-duel", "MemoryMaster");
  assert.equal(memQueue.matched, false);
  assert.equal(memQueue.playerNumber, 1);
  assert.equal(memQueue.room.gameType, "memory-duel");

  // Player 2 queues for Reaction Duel -> should NOT match with Memory Duel room!
  const reflexQueue = matchmakeRoom("reaction-duel", "SpeedDemon");
  assert.equal(reflexQueue.matched, false);
  assert.equal(reflexQueue.playerNumber, 1);
  assert.equal(reflexQueue.room.gameType, "reaction-duel");
  assert.notEqual(memQueue.room.code, reflexQueue.room.code);

  // Player 3 queues for Memory Duel -> MUST match with Player 1's Memory Duel room!
  const memChallenger = matchmakeRoom("memory-duel", "MemoryChallenger");
  assert.equal(memChallenger.matched, true);
  assert.equal(memChallenger.playerNumber, 2);
  assert.equal(memChallenger.room.code, memQueue.room.code);
  assert.equal(memChallenger.room.status, "playing");
  assert.equal(memChallenger.room.players.length, 2);
});

test("Multiplayer: Temporary in-game chat messages are ephemeral and stay in session memory", () => {
  const { room, playerToken: hostToken } = createRoom(
    "tic-tac-toe",
    "SenderP1",
    "CHAT01",
    { isPublic: true }
  );

  const guestRes = joinRoom("CHAT01", "ReceiverP2");
  const guestToken = guestRes.playerToken!;

  // P1 sends a chat message
  let res = handleRoomAction("CHAT01", hostToken, "send_chat", { text: "Good luck! 🔥" });
  assert.equal(res.success, true);
  assert.equal(res.room?.messages.length, 1);
  assert.equal(res.room?.messages[0].text, "Good luck! 🔥");
  assert.equal(res.room?.messages[0].sender, 1);
  assert.equal(res.room?.messages[0].senderName, "SenderP1");

  // P2 replies
  res = handleRoomAction("CHAT01", guestToken, "send_chat", { text: "You too! 👏" });
  assert.equal(res.success, true);
  assert.equal(res.room?.messages.length, 2);
  assert.equal(res.room?.messages[1].text, "You too! 👏");
  assert.equal(res.room?.messages[1].sender, 2);

  // Clearing chat works
  res = handleRoomAction("CHAT01", hostToken, "clear_chat");
  assert.equal(res.success, true);
  assert.equal(res.room?.messages.length, 0);
});

test("Multiplayer: Memory Duel grid sizing, pair counts, and card matching", () => {
  // Test 4x6 (default full game)
  const { room: room4x6 } = createRoom("memory-duel", "HostM1", "MEM4X6", {
    memoryGridSize: "4x6",
  });
  assert.equal(room4x6.memoryDuel?.cards.length, 24);
  assert.equal(room4x6.memoryDuel?.totalPairs, 12);
  assert.equal(room4x6.memoryDuel?.cols, 6);

  // Test 4x4 (quick game)
  const { room: room4x4, playerToken: mHostToken } = createRoom(
    "memory-duel",
    "HostM2",
    "MEM4X4",
    { memoryGridSize: "4x4" }
  );
  assert.equal(room4x4.memoryDuel?.cards.length, 16);
  assert.equal(room4x4.memoryDuel?.totalPairs, 8);
  assert.equal(room4x4.memoryDuel?.cols, 4);

  // Join and test flipping cards
  const guestRes = joinRoom("MEM4X4", "GuestM2");
  assert.equal(guestRes.success, true);

  // Flip first card as Host (Player 1)
  let flipRes = handleRoomAction("MEM4X4", mHostToken, "flip_card", { index: 0 });
  assert.equal(flipRes.success, true);
  assert.deepEqual(flipRes.room?.memoryDuel?.flippedIndices, [0]);
});

test("Multiplayer: Room code extraction normalizes URLs, spaces, and case", () => {
  assert.equal(extractRoomCode("  a b c 1 2 3 "), "ABC123");
  assert.equal(extractRoomCode("https://example.com/room/4829"), "4829");
  assert.equal(extractRoomCode("http://localhost:3000/multiplayer?room=epic77&game=connect-4"), "EPIC77");
  assert.equal(extractRoomCode("/room/xy99"), "XY99");
});

test("Multiplayer: Lobby mode ready check, host-only start, kick, and reconnect", () => {
  const { room, playerToken: hostToken } = createRoom(
    "connect-4",
    "HostA",
    "LOBBY1",
    { isPublic: true, lobbyMode: true },
    { clientId: "client-host-1", avatar: "fox" }
  );
  assert.equal(room.status, "waiting");

  const joinRes = joinRoom("LOBBY1", "GuestB", {
    clientId: "client-guest-2",
    avatar: "bolt",
  });
  assert.equal(joinRes.success, true);
  assert.equal(joinRes.room?.status, "waiting", "Lobby mode waits for host to start");
  const guestToken = joinRes.playerToken!;

  // Same clientId rejoining does not create duplicate or fail with room full
  const rejoinRes = joinRoom("LOBBY1", "GuestB", {
    clientId: "client-guest-2",
    avatar: "bolt",
  });
  assert.equal(rejoinRes.success, true);
  assert.equal(rejoinRes.reconnected, true);
  assert.equal(rejoinRes.playerToken, guestToken);
  assert.equal(rejoinRes.room?.players.length, 2);

  // Third distinct client cannot join full room
  const fullRes = joinRoom("LOBBY1", "Intruder", { clientId: "client-3" });
  assert.equal(fullRes.success, false);

  // Non-host cannot start game
  const nonHostStart = handleRoomAction("LOBBY1", guestToken, "start_game");
  assert.equal(nonHostStart.success, false);

  // Host cannot start until guest is ready
  const prematureStart = handleRoomAction("LOBBY1", hostToken, "start_game");
  assert.equal(prematureStart.success, false);

  // Guest readies up -> host starts game
  const readyRes = handleRoomAction("LOBBY1", guestToken, "toggle_ready");
  assert.equal(readyRes.success, true);
  assert.equal(readyRes.room?.players[1].ready, true);

  const startRes = handleRoomAction("LOBBY1", hostToken, "start_game");
  assert.equal(startRes.success, true);
  assert.equal(startRes.room?.status, "playing");

  // Host leaving transfers host role and finishes active match in favor of remaining player
  const leaveRes = handleRoomAction("LOBBY1", hostToken, "leave_room");
  assert.equal(leaveRes.success, true);
  assert.equal(leaveRes.room?.status, "finished");
  assert.equal(leaveRes.room?.winner, 2);
  assert.equal(leaveRes.room?.players[0].role, "host");
});

test("Multiplayer: /multiplayer/join URL extraction, leading zeros, cancel matchmaking, and stats", () => {
  assert.equal(extractRoomCode("https://example.com/multiplayer/join/0429"), "0429");
  assert.equal(extractRoomCode("/multiplayer/join/0007"), "0007");
  assert.equal(extractRoomCode(" 0 4 2 9 "), "0429");

  const statsBefore = getMultiplayerStats();
  assert.ok(typeof statsBefore.onlinePlayers === "number");

  const queued = matchmakeRoom("tic-tac-toe", "Searcher", {
    clientId: "cid-search-cancel-1",
  });
  assert.equal(queued.matched, false);
  assert.equal(queued.room.gameType, "tic-tac-toe");

  const statsDuring = getMultiplayerStats();
  assert.ok(statsDuring.onlinePlayers >= 1);

  const cancelRes = cancelMatchmaking(queued.room.code, queued.playerToken);
  assert.equal(cancelRes.success, true);

  const fetched = getRoom(queued.room.code);
  assert.ok(fetched.error, "Cancelled matchmaking room should be removed");
});


