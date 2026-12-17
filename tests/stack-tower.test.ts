import test from "node:test";
import assert from "node:assert/strict";
import {
  STACK_BASE_SIZE,
  STACK_SLAB_HEIGHT,
  dropStackSlab,
  startStackTower,
  stepStackTower,
} from "../src/lib/games/stackTower";

test("Stack Tower: Alternating X and Z axes and exact overlap perfect snap", () => {
  let state = startStackTower();
  assert.equal(state.moving?.axis, "x");

  // Align within 3% tolerance (within 4.2 px of 140)
  state = {
    ...state,
    moving: { ...state.moving!, x: 2.5 },
  };
  const drop1 = dropStackSlab(state);
  assert.equal(drop1.placed, true);
  assert.equal(drop1.perfect, true);
  assert.equal(drop1.state.score, 2);
  assert.equal(drop1.state.perfectStreak, 1);
  assert.equal(drop1.state.blocks[1].w, STACK_BASE_SIZE);
  assert.equal(drop1.state.moving?.axis, "z");

  // Drop on Z axis within 3%
  const zPerfect = {
    ...drop1.state,
    moving: { ...drop1.state.moving!, z: -2 },
  };
  const drop2 = dropStackSlab(zPerfect);
  assert.equal(drop2.placed, true);
  assert.equal(drop2.perfect, true);
  assert.equal(drop2.state.score, 4);
  assert.equal(drop2.state.perfectStreak, 2);
  assert.equal(drop2.state.moving?.axis, "x");
});

test("Stack Tower: Partial overlap from both positive and negative directions slices overhang", () => {
  let state = startStackTower();
  // Positive X offset by +40 (> 3%): overlap = 140 - 40 = 100, new center = +20
  state = {
    ...state,
    moving: { ...state.moving!, x: 40 },
  };
  const d1 = dropStackSlab(state);
  assert.equal(d1.placed, true);
  assert.equal(d1.perfect, false);
  assert.equal(d1.state.blocks[1].w, 100);
  assert.equal(d1.state.blocks[1].x, 20);
  assert.equal(d1.state.overhangs.length, 1);
  assert.equal(d1.state.score, 1);

  // Negative Z offset by -30: overlap = 140 - 30 = 110, new center = -15
  const s2 = {
    ...d1.state,
    moving: { ...d1.state.moving!, z: -30 },
  };
  const d2 = dropStackSlab(s2);
  assert.equal(d2.placed, true);
  assert.equal(d2.state.blocks[2].d, 110);
  assert.equal(d2.state.blocks[2].z, -15);
  assert.equal(d2.state.overhangs.length, 2);
});

test("Stack Tower: Touching edges (zero overlap) ends the run", () => {
  let state = startStackTower();
  // Touching edge: x = STACK_BASE_SIZE (overlap = 0)
  state = {
    ...state,
    moving: { ...state.moving!, x: STACK_BASE_SIZE },
  };
  const res = dropStackSlab(state);
  assert.equal(res.placed, false);
  assert.equal(res.state.phase, "finished");
  assert.equal(res.state.endReason, "missed");
});

test("Stack Tower: Camera advances upward above 4 layers and duplicate layer drop is rejected", () => {
  let state = startStackTower();
  for (let i = 1; i <= 6; i++) {
    const m = state.moving!;
    state = {
      ...state,
      moving: {
        ...m,
        x: m.axis === "x" ? state.blocks[state.blocks.length - 1].x : m.x,
        z: m.axis === "z" ? state.blocks[state.blocks.length - 1].z : m.z,
      },
    };
    state = dropStackSlab(state, i).state;
  }
  assert.equal(state.layers, 6);
  assert.equal(state.targetCameraY, (7 - 4) * STACK_SLAB_HEIGHT);
  const stepped = stepStackTower(state, 50);
  assert.ok(stepped.cameraY > 0);

  // Repeated drop with stale expectedLayer in same frame is ignored
  const dup = dropStackSlab(state, 6);
  assert.equal(dup.placed, false);
  assert.equal(dup.state.layers, 6);
});
