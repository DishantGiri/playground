import test from "node:test";
import assert from "node:assert/strict";
import {
  FLOOR_Y,
  GRAVITY_SAFE_OPENING_PX,
  GRAVITY_SHARD_POINTS,
  RUNNER_X,
  createGravitySwitchState,
  getSurfaceY,
  startGravitySwitch,
  stepGravitySwitch,
  triggerGravityFlip,
  validateGeneratedSeedPath,
} from "../src/lib/games/gravitySwitch";

test("Gravity Switch: Safe opening stretch and ignore extra flips while airborne", () => {
  let state = startGravitySwitch(101);
  // No hazard inside safe opening stretch
  assert.ok(state.hazards.every((h) => h.x >= RUNNER_X + GRAVITY_SAFE_OPENING_PX));

  // Flip at takeoff
  const flip1 = triggerGravityFlip(state);
  assert.equal(flip1.flipped, true);
  assert.equal(flip1.state.surface, "ceiling");
  assert.equal(flip1.state.attached, false);

  // Extra press during travel is ignored
  state = stepGravitySwitch(flip1.state, 32);
  assert.equal(state.attached, false);
  const flip2 = triggerGravityFlip(state);
  assert.equal(flip2.flipped, false);
  assert.equal(flip2.state.surface, "ceiling");

  // Complete travel to ceiling
  for (let i = 0; i < 20; i++) {
    state = stepGravitySwitch(state, 20);
  }
  assert.equal(state.attached, true);
  assert.equal(state.runnerY, getSurfaceY("ceiling"));
});

test("Gravity Switch: High-speed collision & frame drop substeps detect hazard impact accurately", () => {
  let state = startGravitySwitch(202);
  // Place a hazard directly ahead on floor and simulate a large 90ms frame drop
  state = {
    ...state,
    speed: 450,
    hazards: [{ id: 999, x: RUNNER_X + 20, width: 32, height: 50, surface: "floor" }],
    shards: [{ id: 888, x: RUNNER_X + 10, y: FLOOR_Y - 15, radius: 11, collected: false }],
  };

  state = stepGravitySwitch(state, 90);
  assert.equal(state.phase, "finished");
  assert.equal(state.endReason, "collision");
  assert.equal(state.shardsCollected, 1);
  assert.ok(state.score >= GRAVITY_SHARD_POINTS);
});

test("Gravity Switch: Path validation succeeds across 100 generated seeds", () => {
  for (let seed = 1; seed <= 100; seed++) {
    const valid = validateGeneratedSeedPath(seed, 320);
    assert.equal(valid, true, `Seed ${seed} generated an unpassable path`);
  }
  const preview = createGravitySwitchState(55);
  assert.equal(preview.phase, "ready");
});
