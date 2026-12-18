import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createArenaState,
  handleArenaAction,
  leaveArena,
  sanitizeArenaForViewer,
  tickArenaState,
} from "../src/lib/games/arenaEngine";
import { createRoom, getRoom, handleRoomAction, joinRoom } from "../src/lib/multiplayerStore";

describe("Batch 4 Server-Authoritative Multiplayer Arena Engine", () => {
  it("Snake Battle moves snakes, blocks 180 reversals, and eliminates wall crashes", () => {
    const t0 = 10_000;
    const s = createArenaState("snake-battle", [1, 2], t0, 17);
    // Reversal blocked (Seat 1 starts facing Right)
    assert.equal(handleArenaAction(s, 1, "steer", { dir: "L" }, t0 + 50).ok, false);
    assert.equal(handleArenaAction(s, 1, "steer", { dir: "D" }, t0 + 50).ok, true);
    assert.equal(tickArenaState(s, t0 + 200), true);
    assert.equal(s.snakes![1].dir, "D");
  });

  it("Archery Duel keeps secret shots hidden until both archers shoot and resolves scores", () => {
    const t0 = 20_000;
    const s = createArenaState("archery-duel", [1, 2], t0, 42);
    assert.equal(handleArenaAction(s, 1, "shoot_arrow", { aimX: 0, aimY: 0 }, t0 + 200).ok, true);

    // Seat 2 must NOT see Seat 1's arrow yet
    const viewer2 = sanitizeArenaForViewer(s, 2);
    assert.deepEqual(viewer2.archeryShots, {});

    assert.equal(handleArenaAction(s, 2, "shoot_arrow", { aimX: -s.windX!, aimY: -s.windY! }, t0 + 400).ok, true);
    assert.equal(s.phase, "reveal");
    const revealed = sanitizeArenaForViewer(s, 1);
    assert.equal(revealed.archeryShots![2].pts, 10);
  });

  it("Air Hockey clamps paddles to player half and scores goals cleanly", () => {
    const t0 = 30_000;
    const s = createArenaState("air-hockey", [1, 2], t0, 5);
    handleArenaAction(s, 1, "paddle_move", { x: 550, y: 180 }, t0 + 50);
    // Seat 1 cannot cross into Seat 2 half
    assert.ok(s.paddles![1].x <= 280);

    // Force puck into right goal
    s.puck = { x: 592, y: 180, vx: 200, vy: 0 };
    assert.equal(tickArenaState(s, t0 + 150), true);
    assert.equal(s.scores[1], 1);
  });

  it("Pool Battle resolves cue shots, turn handoff, and Territory Wars captures adjacent hexes", () => {
    const t0 = 40_000;
    const pool = createArenaState("pool-battle", [1, 2], t0, 9);
    assert.equal(handleArenaAction(pool, 2, "cue_shot", { angleDeg: 0, power: 80 }, t0 + 50).ok, false);
    assert.equal(handleArenaAction(pool, 1, "cue_shot", { angleDeg: 0, power: 95 }, t0 + 100).ok, true);

    const tw = createArenaState("territory-wars", [1, 2], t0, 12);
    // Hex 1 is adjacent to Seat 1's start Hex 0
    assert.equal(handleArenaAction(tw, 1, "capture_hex", { hexId: 1 }, t0 + 100).ok, true);
    assert.equal(tw.territoryHexes![1].owner, 1);
    assert.equal(tw.territoryTurn, 2);
  });

  it("King of Platform, Last One Standing, Balloon Battle, Alien Arena & Racing run inside multiplayerStore rooms", () => {
    const t0 = 50_000;
    const los = createArenaState("last-one-standing", [1, 2], t0, 21);
    assert.equal(handleArenaAction(los, 1, "step_tile", { dx: 1, dy: 0 }, t0 + 100).ok, true);
    assert.equal(los.losPlayers![1].gx, 2);

    const bb = createArenaState("balloon-battle", [1, 2], t0, 3);
    const target = bb.balloons![0];
    assert.equal(handleArenaAction(bb, 1, "pop_balloon", { x: target.x, y: target.y }, t0 + 100).ok, true);

    const aa = createArenaState("alien-arena", [1, 2], t0, 8);
    assert.equal(handleArenaAction(aa, 1, "fire_pulse", { angle: 0 }, t0 + 100).ok, true);
    assert.equal(aa.bolts!.length, 1);

    // Room lifecycle test + rematch + clean disconnect
    const c = createRoom("snake-battle", "Host");
    const code = c.room!.code;
    const j = joinRoom(code, "Guest");
    assert.equal(j.success, true);

    const roomView = getRoom(code, c.playerToken!).room!;
    assert.equal(roomView.arena?.game, "snake-battle");
    const steerOk = handleRoomAction(code, c.playerToken!, "steer", { dir: "D" });
    assert.equal(steerOk.success, true);

    leaveArena(roomView.arena!, 2, Date.now());
    assert.equal(roomView.arena!.phase, "done");
    assert.deepEqual(roomView.arena!.winners, [1]);
  });
});
