import test from "node:test";
import assert from "node:assert/strict";
import {
  ALIEN_ESCAPE_ROOMS,
  createAlienEscapeState,
  findShortestPath,
  revealRoomHint,
  stepAlienEscape,
  tickAlienEscape,
  undoLastPush,
} from "../src/lib/games/alienEscape";

test("Alien Escape: All 8 authored rooms are solvable through actual state transitions", () => {
  assert.equal(ALIEN_ESCAPE_ROOMS.length, 8);

  for (let i = 0; i < ALIEN_ESCAPE_ROOMS.length; i++) {
    const def = ALIEN_ESCAPE_ROOMS[i];
    let state = createAlienEscapeState(i, "standard");
    assert.ok(def.solution.length > 0, `Room ${def.id} must have a solution`);

    for (const dir of def.solution) {
      const res = stepAlienEscape(state, dir);
      assert.equal(
        res.moved,
        true,
        `Room ${def.id} (${def.name}) failed to move ${dir} from (${state.player.x},${state.player.y})`
      );
      state = res.state;
    }

    const expectedPhase: string =
      i === ALIEN_ESCAPE_ROOMS.length - 1 ? "campaign_complete" : "room_cleared";
    assert.equal(state.phase, expectedPhase, `Room ${def.id} did not reach cleared state`);
    assert.equal(state.starsByRoom[i], 3, `Room ${def.id} solution should earn 3 stars`);
  }
});

test("Alien Escape: Key behind locked door, undo after push, and trapped block handling", () => {
  // Room 5 has gold key 'g' behind cyan door 'D'
  let state = createAlienEscapeState(4, "standard");
  // Try walking toward D without cyan key
  state = stepAlienEscape(state, "RIGHT").state;
  state = stepAlienEscape(state, "DOWN").state;
  state = stepAlienEscape(state, "RIGHT").state; // at (2,2) '.'
  const blockedDoor = stepAlienEscape(state, "RIGHT");
  // At (3,2) is '.', then (4,2) is 'D'
  state = blockedDoor.state;
  const tryDoor = stepAlienEscape(state, "RIGHT");
  assert.equal(tryDoor.moved, false);
  assert.ok(tryDoor.state.statusMessage.includes("Cyan Keycard"));

  // Room 3: push block into top wall corner -> trapped, then undo restores exact position
  let r3 = createAlienEscapeState(2, "standard");
  const startBlocks = r3.blocks.map((b) => ({ ...b }));
  // Move to (3,3)? No, (3,3) is '#'. Move to (3,1) above block at (3,2) -> wait (3,1) is '.', push DOWN? (3,3) is '#'!
  r3 = stepAlienEscape(r3, "RIGHT").state;
  r3 = stepAlienEscape(r3, "RIGHT").state; // (3,1)
  const blockedPush = stepAlienEscape(r3, "DOWN"); // tries pushing block at (3,2) into wall (3,3)
  assert.equal(blockedPush.moved, false);

  // Push block RIGHT from (3,2)->(4,2), then undo restores original block coordinate
  r3 = createAlienEscapeState(2, "standard");
  r3 = stepAlienEscape(r3, "DOWN").state;
  r3 = stepAlienEscape(r3, "RIGHT").state; // player at (2,2)
  r3 = stepAlienEscape(r3, "RIGHT").state; // pushes B from (3,2) -> (4,2)
  assert.deepEqual(r3.blocks[0], { x: 4, y: 2 });
  r3 = undoLastPush(r3);
  assert.deepEqual(r3.blocks[0], startBlocks[0]);
});

test("Alien Escape: Timeout at the exit and replay without duplicate stars", () => {
  let state = createAlienEscapeState(0, "standard", { 0: 3 });
  state = revealRoomHint(state); // hintUsed -> max 2 stars on this run
  state = tickAlienEscape(state, 90000); // exact timeout
  assert.equal(state.phase, "timeout");

  // Moving after timeout is rejected
  const afterTimeout = stepAlienEscape(state, "RIGHT");
  assert.equal(afterTimeout.moved, false);

  // Replay room 0 with hint used -> earns 2 stars, best remains 3 (no duplicate or downgrade)
  let replay = createAlienEscapeState(0, "standard", { 0: 3 });
  replay = revealRoomHint(replay);
  for (const dir of ALIEN_ESCAPE_ROOMS[0].solution) {
    replay = stepAlienEscape(replay, dir).state;
  }
  assert.equal(replay.lastStarsEarned, 2);
  assert.equal(replay.starsByRoom[0], 3);
});

test("Alien Escape: BFS tap-to-move finds valid reachable paths and rejects blocked tiles", () => {
  const state = createAlienEscapeState(0, "relaxed");
  const path = findShortestPath(state, 7, 1); // switch in room 1
  assert.ok(path && path.length > 0);
  const blocked = findShortestPath(state, 0, 0); // wall
  assert.equal(blocked, null);
});

test("Alien Escape: Endless procedural decks (Deck 09+) are generated with reachable switches and exits", () => {
  for (const roomIndex of [8, 9, 14, 24]) {
    let state = createAlienEscapeState(roomIndex, "standard");
    assert.equal(state.roomIndex, roomIndex);
    assert.ok(state.switches.length >= 1);
    const sw = state.switches[0];
    const pathToSwitch = findShortestPath(state, sw.x, sw.y);
    assert.ok(pathToSwitch && pathToSwitch.length > 0, `Deck ${roomIndex + 1} switch should be reachable`);
    for (const dir of pathToSwitch) {
      state = stepAlienEscape(state, dir).state;
    }
    assert.equal(state.activatedSwitches.length, 1);
  }
});
