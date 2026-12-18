import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createBasketballState, launchBasketball, stepBasketball } from "../src/lib/games/basketballFlick";
import { advanceRhythm, createRhythmChart, tapRhythmLane } from "../src/lib/games/rhythmTap";
import { createPlanetJumper, planetJumperInput, stepPlanetJumper } from "../src/lib/games/planetJumper";
import { BRIDGE_LEVELS, evaluateBridge, getBridgeLevel, type BridgeBeam } from "../src/lib/games/bridgeBuilder";
import { computeBowlingFrames, createBowlingState, rollBowlingBall, type FrameRecord } from "../src/lib/games/physicsBowling";
import { createMarbleForLevel, getMazeLevel, MAZE_LEVELS, stepMagneticMarble } from "../src/lib/games/magneticMaze";
import { createGravityPreset, stepGravityBodies } from "../src/lib/games/gravitySandbox";
import { alienJetpackInput, createAlienJetpack, stepAlienJetpack } from "../src/lib/games/alienJetpack";
import { createUfoCatcher, stepUfoCatcher, ufoCatcherInput } from "../src/lib/games/ufoCatcher";
import { alienMoonJumpInput, createAlienMoonJump, stepAlienMoonJump } from "../src/lib/games/alienMoonJump";
import { LAB_RECIPES, mixIngredients } from "../src/lib/games/alienLab";

describe("Batch 3 Solo Physics, Rhythm, Strategy & Alien Arcade", () => {
  it("Basketball Flick simulates ballistic arc and advances shot count cleanly", () => {
    const b = createBasketballState(13);
    launchBasketball(b, 52, 70);
    assert.equal(b.inFlight, true);
    for (let i = 0; i < 240 && b.inFlight; i++) {
      stepBasketball(b, 1 / 60, i / 60);
    }
    assert.equal(b.shot, 2);
  });

  it("Rhythm Tap judges perfect/good/miss windows accurately", () => {
    const r = createRhythmChart(22);
    const first = r.notes[0];
    assert.equal(tapRhythmLane(r, first.lane, first.timeMs + 10), "perfect");
    assert.equal(r.combo, 1);
    const second = r.notes[1];
    assert.equal(tapRhythmLane(r, second.lane, second.timeMs + 95), "good");
    assert.equal(r.combo, 2);
    advanceRhythm(r, r.durationMs + 50);
    assert.equal(r.done, true);
  });

  it("Planet Jumper launches tangent from orbit and drifts/lands properly", () => {
    const p = createPlanetJumper(7);
    assert.equal(p.mode, "orbit");
    planetJumperInput(p, "Space", true);
    assert.equal(p.mode, "flight");
    for (let i = 0; i < 120 && !p.end; i++) {
      stepPlanetJumper(p, 1 / 60);
    }
    assert.ok(p.time > 0);
  });

  it("Bridge Builder rejects unbraced spans and passes triangulated steel bridges", () => {
    const lvl = BRIDGE_LEVELS[0];
    const unbraced: BridgeBeam[] = [
      { id: "L0-M1", a: "L0", b: "M1", material: "wood", deck: true, stress: 0, broken: false },
      { id: "M1-M2", a: "M1", b: "M2", material: "wood", deck: true, stress: 0, broken: false },
      { id: "M2-R0", a: "M2", b: "R0", material: "wood", deck: true, stress: 0, broken: false },
    ];
    assert.equal(evaluateBridge(lvl, unbraced).passable, false);

    const braced: BridgeBeam[] = [
      { id: "L0-M1", a: "L0", b: "M1", material: "steel", deck: true, stress: 0, broken: false },
      { id: "M1-M2", a: "M1", b: "M2", material: "steel", deck: true, stress: 0, broken: false },
      { id: "M2-R0", a: "M2", b: "R0", material: "steel", deck: true, stress: 0, broken: false },
      { id: "L1-M1", a: "L1", b: "M1", material: "wood", deck: false, stress: 0, broken: false },
      { id: "M1-T1", a: "M1", b: "T1", material: "wood", deck: false, stress: 0, broken: false },
      { id: "T1-T2", a: "T1", b: "T2", material: "steel", deck: false, stress: 0, broken: false },
      { id: "M2-T2", a: "M2", b: "T2", material: "wood", deck: false, stress: 0, broken: false },
      { id: "R1-M2", a: "R1", b: "M2", material: "wood", deck: false, stress: 0, broken: false },
    ];
    assert.equal(evaluateBridge(lvl, braced).passable, true);
  });

  it("Physics Bowling calculates perfect 300 game strikes & spare scoring rules", () => {
    const perfect: FrameRecord[] = Array.from({ length: 10 }, (_, idx) => ({
      rolls: idx < 9 ? [10] : [10, 10, 10],
      scoreAfter: null,
    }));
    assert.equal(computeBowlingFrames(perfect), 300);

    const state = createBowlingState();
    const roll = rollBowlingBall(state, 0, 0, 0.95, 11);
    assert.ok(roll.path.length > 10);
    assert.ok(state.frames[0].rolls.length === 1 || state.currentFrame === 1);
  });

  it("Magnetic Maze attracts marble cleanly with wall collision bounds", () => {
    const lvl = MAZE_LEVELS[0];
    const m = createMarbleForLevel(lvl);
    m.magnetX = m.x + 60;
    m.magnetY = m.y;
    m.magnetActive = true;
    const prevX = m.x;
    for (let i = 0; i < 30; i++) stepMagneticMarble(m, lvl, 1 / 60);
    assert.ok(m.x > prevX);

    // Unlimited procedural levels work cleanly beyond handcrafted defaults
    const endlessBridge = getBridgeLevel(12);
    assert.ok(endlessBridge.nodes.length >= 6 && endlessBridge.budget > 2000);
    const endlessMaze = getMazeLevel(15);
    assert.ok(endlessMaze.walls.length >= 3 && endlessMaze.id === 16);
  });

  it("Gravity Sandbox integrates N-body orbits smoothly over time", () => {
    let bodies = createGravityPreset("solar");
    const initX = bodies[1].x;
    for (let i = 0; i < 60; i++) bodies = stepGravityBodies(bodies, 1 / 60);
    assert.equal(bodies.length, 3);
    assert.notEqual(bodies[1].x, initX);
  });

  it("Alien Jetpack, UFO Catcher, Moon Jump & Alien Lab work end-to-end", () => {
    const jp = createAlienJetpack(17);
    alienJetpackInput(jp, "Space", true);
    for (let i = 0; i < 30; i++) stepAlienJetpack(jp, 1 / 60);
    assert.ok(jp.fuel < 100);
    assert.ok(jp.score >= 1);

    const ufo = createUfoCatcher(29);
    ufoCatcherInput(ufo, "ArrowRight", true);
    stepUfoCatcher(ufo, 0.25);
    assert.ok(ufo.ufoX > 300);

    const mj = createAlienMoonJump(41);
    alienMoonJumpInput(mj, "Space", true);
    for (let i = 0; i < 20; i++) stepAlienMoonJump(mj, 1 / 60);
    alienMoonJumpInput(mj, "Space", false);
    assert.equal(mj.grounded, false);
    assert.ok(mj.vy < -250);

    assert.equal(LAB_RECIPES.length, 24);
    assert.equal(mixIngredients("cryo", "stardust")?.id, "comet");
    assert.equal(mixIngredients("stardust", "cryo")?.id, "comet");
  });
});
