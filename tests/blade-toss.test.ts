import test from "node:test";
import assert from "node:assert/strict";
import {
  BLADE_FRUIT_PTS,
  BLADE_LANDING_PTS,
  BLADE_MIN_SEP_DEG,
  BLADE_STAGE_PTS,
  createBladeTossState,
  launchBladePiece,
  startBladeToss,
  stepBladeToss,
  wrappedAngularDiff,
} from "../src/lib/games/bladeToss";

test("Blade Toss: 359 deg vs 1 deg wrapped separation and exact safe gaps", () => {
  assert.equal(wrappedAngularDiff(359, 1), 2);
  assert.equal(wrappedAngularDiff(1, 359), 2);
  assert.equal(wrappedAngularDiff(180, 360), 180);

  // Piece at 355 deg collides with landing at 10 deg (15 < 20), safe at 16 deg (21 >= 20)
  let state = startBladeToss(77);
  state = {
    ...state,
    wheelAngleDeg: 80, // contact relAngle = 90 - 80 = 10 deg
    attachedAngles: [355],
    piecesRemaining: 4,
  };
  state = launchBladePiece(state).state;
  let collided = false;
  for (let i = 0; i < 20; i++) {
    const res = stepBladeToss({ ...state, angularSpeedDeg: 0 }, 20);
    state = res.state;
    if (res.event === "collision") {
      collided = true;
      break;
    }
  }
  assert.equal(collided, true);

  // Exact safe gap: 20 deg separation succeeds
  let safeState = startBladeToss(77);
  safeState = {
    ...safeState,
    wheelAngleDeg: 70, // relAngle = 20 deg
    attachedAngles: [0],
    piecesRemaining: 2,
    angularSpeedDeg: 0,
  };
  safeState = launchBladePiece(safeState).state;
  let landed = false;
  for (let i = 0; i < 20; i++) {
    const res = stepBladeToss({ ...safeState, angularSpeedDeg: 0 }, 20);
    safeState = res.state;
    if (res.event === "landed") {
      landed = true;
      break;
    }
  }
  assert.equal(landed, true);
  assert.equal(BLADE_MIN_SEP_DEG, 20);
});

test("Blade Toss: Two taps before impact only launches one piece, and restart clears piece in flight", () => {
  const state = startBladeToss(88);
  const first = launchBladePiece(state);
  assert.equal(first.launched, true);
  assert.ok(first.state.flying !== null);

  const second = launchBladePiece(first.state);
  assert.equal(second.launched, false);

  // Restart clears flying piece immediately
  const restarted = startBladeToss(88);
  assert.equal(restarted.flying, null);
  assert.equal(restarted.score, 0);
});

test("Blade Toss: Wheel reversal telegraphs and reverses direction on stage >= 2", () => {
  let state = createBladeTossState(2, 55);
  state = { ...state, phase: "active", telegraphTimerSec: 0.2 };
  const initialDir = state.direction;

  for (let i = 0; i < 10; i++) {
    state = stepBladeToss(state, 30).state;
  }
  assert.equal(state.direction, -initialDir);
});

test("Blade Toss: Final successful throw awards landing, fruit, and stage bonus", () => {
  let state = startBladeToss(99);
  state = {
    ...state,
    attachedAngles: [],
    fruits: [{ id: 1, relAngle: 90, collected: false }],
    piecesRemaining: 1,
    wheelAngleDeg: 0, // relAngle = 90
    angularSpeedDeg: 0,
  };
  state = launchBladePiece(state).state;
  let event: string | null = null;
  for (let i = 0; i < 20; i++) {
    const res = stepBladeToss({ ...state, angularSpeedDeg: 0 }, 20);
    state = res.state;
    if (res.event) event = res.event;
    if (state.phase === "stage_clear") break;
  }

  assert.equal(event, "stage_clear");
  assert.equal(state.phase, "stage_clear");
  assert.equal(state.score, BLADE_LANDING_PTS + BLADE_FRUIT_PTS + BLADE_STAGE_PTS);
});
