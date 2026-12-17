import test from "node:test";
import assert from "node:assert/strict";
import {
  TRAFFIC_COUNTDOWN_MS,
  TRAFFIC_LANE_COUNT,
  TRAFFIC_PLAYER_Y,
  getLaneCenterX,
  isTrafficSpawnSafe,
  requestLaneChange,
  startTrafficEscape,
  stepTrafficEscape,
} from "../src/lib/games/trafficEscape";

test("Traffic Escape: Countdown has no collisions, and road edge clamps cleanly", () => {
  let state = startTrafficEscape(303);
  assert.equal(state.phase, "countdown");
  assert.equal(state.currentLane, 1);

  // Move left to lane 0, then attempt hitting left road edge
  state = requestLaneChange(state, -1).state;
  for (let i = 0; i < 15; i++) state = stepTrafficEscape(state, 16);
  assert.equal(state.currentLane, 0);

  const edgeAttempt = requestLaneChange(state, -1);
  assert.equal(edgeAttempt.accepted, false);
  assert.equal(edgeAttempt.state.targetLane, 0);

  // Even if a vehicle were near player during countdown, no crash occurs
  const withObstacle = {
    ...edgeAttempt.state,
    vehicles: [
      { id: 1, lane: 0, y: TRAFFIC_PLAYER_Y - 20, width: 44, height: 70, speed: 50, color: "#fff" },
    ],
  };
  const duringCountdown = stepTrafficEscape(withObstacle, 16);
  assert.equal(duringCountdown.phase, "countdown");

  // Advance past countdown
  let active = startTrafficEscape(303);
  for (let ms = 0; ms < TRAFFIC_COUNTDOWN_MS + 50; ms += 50) {
    active = stepTrafficEscape(active, 50);
  }
  assert.equal(active.phase, "active");
});

test("Traffic Escape: Simultaneous swipes queue at most one lane change", () => {
  let state = startTrafficEscape(404);
  for (let ms = 0; ms < TRAFFIC_COUNTDOWN_MS + 50; ms += 50) {
    state = stepTrafficEscape(state, 50);
  }
  assert.equal(state.phase, "active");
  assert.equal(state.currentLane, 1);

  // Start move right (1 -> 2), step partway, queue one more right (2 -> 3), ignore third
  const m1 = requestLaneChange(state, 1);
  assert.equal(m1.accepted, true);
  state = stepTrafficEscape(m1.state, 40);
  assert.notEqual(state.playerX, getLaneCenterX(2));

  const m2 = requestLaneChange(state, 1);
  assert.equal(m2.accepted, true);
  assert.equal(m2.state.queuedDelta, 1);

  const m3 = requestLaneChange(m2.state, -1);
  assert.equal(m3.accepted, false);
  assert.equal(m3.state.queuedDelta, 1);

  // Finish both lane changes smoothly
  state = m3.state;
  for (let i = 0; i < 30; i++) state = stepTrafficEscape(state, 16);
  assert.equal(state.currentLane, 3);
});

test("Traffic Escape: Midway collision and slow frame substeps detect crashes accurately", () => {
  let state = startTrafficEscape(505);
  for (let ms = 0; ms < TRAFFIC_COUNTDOWN_MS + 50; ms += 50) {
    state = stepTrafficEscape(state, 50);
  }
  assert.equal(state.phase, "active");
  state = {
    ...state,
    vehicles: [
      { id: 99, lane: 1, y: TRAFFIC_PLAYER_Y - 120, width: 44, height: 70, speed: 60, color: "#fff" },
    ],
  };

  // Large slow frame (100ms) -> substeps catch overlap cleanly
  for (let i = 0; i < 8; i++) {
    state = stepTrafficEscape(state, 100);
    if (state.phase === "finished") break;
  }
  assert.equal(state.phase, "finished");
  assert.equal(state.endReason, "crash");
});

test("Traffic Escape: All-lanes blockade is rejected by spawner safety check", () => {
  assert.equal(TRAFFIC_LANE_COUNT, 4);
  assert.equal(isTrafficSpawnSafe([0, 1, 2, 3], [], 1, 300, 80), false);
  assert.equal(isTrafficSpawnSafe([0, 2, 3], [], 1, 300, 80), true);
});
