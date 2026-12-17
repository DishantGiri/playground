import test from "node:test";
import assert from "node:assert/strict";
import {
  AIM_COUNTDOWN_MS,
  AIM_FAST_BONUS_POINTS,
  AIM_HIT_POINTS,
  AIM_HUD_TOP_RESERVE_PX,
  AIM_MAX_DIAMETER_PX,
  AIM_MIN_DIAMETER_PX,
  AIM_RUN_DURATION_MS,
  AIM_TARGET_LIFETIME_MS,
  clientToArenaPoint,
  computeAimSummary,
  createAimTrainerState,
  endPracticeRun,
  handleAimTap,
  pauseAimTrainer,
  resumeAimTrainer,
  startAimTrainerRun,
  tickAimTrainer,
} from "../src/lib/games/aimTrainer";
import {
  cacheGameResult,
  clearGameResultCacheForTests,
  getCachedGameResult,
  makeResultKey,
} from "../src/lib/resultIdempotency";

test("Aim Trainer: 3s countdown transitions to active and spawns valid target away from HUD", () => {
  const init = createAimTrainerState("standard", { width: 800, height: 500 }, 42);
  let state = startAimTrainerRun(init, 1000);
  assert.equal(state.phase, "countdown");
  assert.equal(state.currentTarget, null);

  // Input during countdown is ignored
  const earlyTap = handleAimTap(state, 400, 250, 1500);
  assert.equal(earlyTap.state.totalTaps, 0);

  // Advance to countdown end
  state = tickAimTrainer(state, 1000 + AIM_COUNTDOWN_MS);
  assert.equal(state.phase, "active");
  assert.ok(state.currentTarget);
  const t = state.currentTarget!;
  assert.equal(t.expiresAtMs - t.spawnedAtMs, AIM_TARGET_LIFETIME_MS);
  assert.ok(t.radius * 2 >= AIM_MIN_DIAMETER_PX && t.radius * 2 <= AIM_MAX_DIAMETER_PX);
  assert.ok(t.y - t.radius >= AIM_HUD_TOP_RESERVE_PX);
  assert.ok(t.x - t.radius >= 0 && t.x + t.radius <= 800);
  assert.ok(t.y + t.radius <= 500);
});

test("Aim Trainer: Rim boundary hit, miss outside rim, and fast bonus <= 450ms", () => {
  let state = createAimTrainerState("standard", { width: 800, height: 500 }, 77);
  state = startAimTrainerRun(state, 0);
  state = tickAimTrainer(state, AIM_COUNTDOWN_MS);
  const t1 = state.currentTarget!;

  // Pointer exactly on rim (x + radius, y) at +300ms (fast bonus)
  const hitRes = handleAimTap(state, t1.x + t1.radius, t1.y, AIM_COUNTDOWN_MS + 300, t1.id);
  assert.equal(hitRes.hit, true);
  assert.equal(hitRes.fastBonus, true);
  assert.equal(hitRes.state.score, AIM_HIT_POINTS + AIM_FAST_BONUS_POINTS);
  assert.equal(hitRes.state.hits, 1);
  assert.notEqual(hitRes.state.currentTarget?.id, t1.id);

  // Pointer just outside rim on next target
  const t2 = hitRes.state.currentTarget!;
  const missRes = handleAimTap(
    hitRes.state,
    t2.x + t2.radius + 0.5,
    t2.y,
    AIM_COUNTDOWN_MS + 500
  );
  assert.equal(missRes.hit, false);
  assert.equal(missRes.state.misses, 1);
  assert.equal(missRes.state.totalTaps, 2);
  assert.equal(missRes.state.currentTarget?.id, t2.id);
});

test("Aim Trainer: Double tap guard prevents hitting the same target twice", () => {
  let state = createAimTrainerState("standard", { width: 800, height: 500 }, 99);
  state = startAimTrainerRun(state, 0);
  state = tickAimTrainer(state, AIM_COUNTDOWN_MS);
  const target = state.currentTarget!;

  const first = handleAimTap(state, target.x, target.y, AIM_COUNTDOWN_MS + 200, target.id);
  assert.equal(first.hit, true);

  // Second tap referencing stale target.id in same frame is ignored
  const second = handleAimTap(
    first.state,
    target.x,
    target.y,
    AIM_COUNTDOWN_MS + 201,
    target.id
  );
  assert.equal(second.hit, false);
  assert.equal(second.state.hits, 1);
  assert.equal(second.state.totalTaps, 1);
});

test("Aim Trainer: No input shows em dash for accuracy and median reaction and counts expired targets", () => {
  let state = createAimTrainerState("standard", { width: 800, height: 500 }, 11);
  state = startAimTrainerRun(state, 0);
  state = tickAimTrainer(state, AIM_COUNTDOWN_MS);

  // Step through entire 30s run with no input
  for (let ms = AIM_COUNTDOWN_MS + 100; ms <= AIM_COUNTDOWN_MS + AIM_RUN_DURATION_MS + 50; ms += 100) {
    state = tickAimTrainer(state, ms);
  }

  assert.equal(state.phase, "finished");
  assert.equal(state.hits, 0);
  assert.equal(state.misses, 0);
  assert.ok(state.expiredTargets >= 23, `expected >= 23 expired targets, got ${state.expiredTargets}`);

  const summary = computeAimSummary(state);
  assert.equal(summary.accuracyLabel, "—");
  assert.equal(summary.medianReactionLabel, "—");
  assert.equal(summary.accuracyPercent, null);
  assert.equal(summary.medianReactionMs, null);
});

test("Aim Trainer: Final-frame hit succeeds just before run end and fails after expiry", () => {
  let state = createAimTrainerState("standard", { width: 800, height: 500 }, 55);
  state = startAimTrainerRun(state, 0);
  state = tickAimTrainer(state, AIM_COUNTDOWN_MS);

  const runEnd = AIM_COUNTDOWN_MS + AIM_RUN_DURATION_MS;
  // Advance to 50ms before end so a fresh target is active
  state = tickAimTrainer(state, runEnd - 50);
  const finalTarget = state.currentTarget!;
  const beforeEnd = handleAimTap(state, finalTarget.x, finalTarget.y, runEnd - 10);
  assert.equal(beforeEnd.hit, true);
  assert.equal(beforeEnd.state.hits, 1);

  // Tap strictly after runEnd transitions to finished without scoring
  const afterEnd = handleAimTap(
    beforeEnd.state,
    beforeEnd.state.currentTarget!.x,
    beforeEnd.state.currentTarget!.y,
    runEnd + 20
  );
  assert.equal(afterEnd.hit, false);
  assert.equal(afterEnd.state.phase, "finished");
  assert.equal(afterEnd.state.hits, 1);
});

test("Aim Trainer: Pause on blur freezes timers and target lifetime cleanly", () => {
  let state = createAimTrainerState("standard", { width: 800, height: 500 }, 19);
  state = startAimTrainerRun(state, 0);
  state = tickAimTrainer(state, AIM_COUNTDOWN_MS);
  const t = state.currentTarget!;

  // Pause 400ms after target spawn
  state = pauseAimTrainer(state, AIM_COUNTDOWN_MS + 400);
  assert.equal(state.phase, "paused");

  // Ticks and taps while paused do nothing
  const whilePaused = tickAimTrainer(state, AIM_COUNTDOWN_MS + 5000);
  assert.equal(whilePaused.phase, "paused");
  assert.equal(whilePaused.expiredTargets, 0);

  // Resume 10 seconds later; target should still have ~850ms left
  state = resumeAimTrainer(whilePaused, AIM_COUNTDOWN_MS + 10400);
  assert.equal(state.phase, "active");
  assert.equal(state.currentTarget?.id, t.id);

  // Hit 200ms after resume -> total reaction time is 400 + 200 = 600ms (no fast bonus)
  const res = handleAimTap(state, t.x, t.y, AIM_COUNTDOWN_MS + 10600);
  assert.equal(res.hit, true);
  assert.equal(res.reactionMs, 600);
  assert.equal(res.fastBonus, false);
});

test("Aim Trainer: Display scaling maps scaled CSS rectangle to world coordinates accurately", () => {
  const pt = clientToArenaPoint(
    250,
    150,
    { left: 50, top: 50, width: 400, height: 250 },
    800,
    500
  );
  assert.equal(pt.x, 400);
  assert.equal(pt.y, 200);
});

test("Aim Trainer: Practice mode allows untimed play and clean manual end", () => {
  let state = createAimTrainerState("practice", { width: 800, height: 500 }, 21);
  state = startAimTrainerRun(state, 0);
  assert.equal(state.phase, "active");
  assert.ok(state.currentTarget);

  state = tickAimTrainer(state, 60000);
  assert.equal(state.phase, "active");

  state = endPracticeRun(state);
  assert.equal(state.phase, "finished");
  assert.equal(state.endReason, "ended_practice");
});

test("Result idempotency cache prevents duplicate XP awards on repeated submission", () => {
  clearGameResultCacheForTests();
  const key = makeResultKey("user-1", "aim-trainer", "res-abc-123");
  assert.equal(getCachedGameResult(key), undefined);

  cacheGameResult(key, {
    success: true,
    pointsEarned: 30,
    createdAt: Date.now(),
  });
  const hit = getCachedGameResult(key);
  assert.ok(hit);
  assert.equal(hit?.pointsEarned, 30);
});
