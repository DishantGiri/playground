import test from "node:test";
import assert from "node:assert/strict";
import {
  COLOR_SWITCH_CENTER_BONUS,
  COLOR_SWITCH_CROSS_PTS,
  COLOR_SWITCH_MAX_MISSES,
  createColorSwitchState,
  launchColorOrb,
  normalizeAngleDeg,
  segmentAtRelAngle,
  startColorSwitch,
  stepColorSwitch,
} from "../src/lib/games/colorSwitchChallenge";

test("Color Switch: 0 deg wrap and segment-edge ownership", () => {
  assert.equal(normalizeAngleDeg(-1), 359);
  assert.equal(normalizeAngleDeg(360), 0);

  // [0,90) -> 0, [90,180) -> 1, [180,270) -> 2, [270,360) -> 3
  assert.equal(segmentAtRelAngle(0).segment, 0);
  assert.equal(segmentAtRelAngle(89.9).segment, 0);
  assert.equal(segmentAtRelAngle(90).segment, 1);
  assert.equal(segmentAtRelAngle(180).segment, 2);
  assert.equal(segmentAtRelAngle(270).segment, 3);
  assert.equal(segmentAtRelAngle(359.9).segment, 3);
});

test("Color Switch: Accidental double launches are ignored while orb is in flight", () => {
  const st = startColorSwitch(false, 123);
  const first = launchColorOrb(st);
  assert.equal(first.launched, true);
  assert.equal(first.state.inFlight, true);

  const second = launchColorOrb(first.state);
  assert.equal(second.launched, false);
});

test("Color Switch: Center hit awards +5 bonus and 3 misses end run with matched vs actual gate", () => {
  // Target segment 0 is centered at relAngle 45 deg -> gateAngleDeg = 90 - 45 = 45
  let state = startColorSwitch(true, 10); // shape-first (color removed) mode!
  assert.equal(state.shapeFirst, true);

  state = {
    ...state,
    targetSegment: 0,
    gateAngleDeg: 45,
    angularSpeedDeg: 0,
  };
  state = launchColorOrb(state).state;

  let hitEvent: string | null = null;
  for (let i = 0; i < 20; i++) {
    const res = stepColorSwitch(state, 16);
    state = res.state;
    if (res.event) {
      hitEvent = res.event;
      break;
    }
  }
  assert.equal(hitEvent, "center");
  assert.equal(state.score, COLOR_SWITCH_CROSS_PTS + COLOR_SWITCH_CENTER_BONUS);

  // Now force 3 misses (target 0, gateAngleDeg = 225 -> relAngle = 90-225 = -135 = 225 -> seg 2)
  for (let m = 1; m <= COLOR_SWITCH_MAX_MISSES; m++) {
    state = {
      ...state,
      targetSegment: 0,
      gateAngleDeg: 225,
      angularSpeedDeg: 0,
    };
    state = launchColorOrb(state).state;
    for (let i = 0; i < 20; i++) {
      const res = stepColorSwitch(state, 16);
      state = res.state;
      if (res.event) break;
    }
    assert.equal(state.misses, m);
    assert.equal(state.lastOutcome?.hit, false);
    assert.equal(state.lastOutcome?.expectedSeg, 0);
    assert.equal(state.lastOutcome?.actualSeg, 2);
  }
  assert.equal(state.phase, "finished");
  assert.equal(createColorSwitchState(true, 10).shapeFirst, true);
});

test("contact just before a segment boundary is independent of frame rate", () => {
  const shot = { ...startColorSwitch(), inFlight: true, targetSegment: 0 as const, gateAngleDeg: 88, angularSpeedDeg: 100, orbY: 262.6 };
  assert.equal(stepColorSwitch(shot, 50).event, "hit");
  assert.equal(stepColorSwitch(shot, 12).event, "hit");
});
