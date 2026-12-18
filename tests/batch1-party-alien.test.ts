import test from "node:test";
import assert from "node:assert/strict";
import { resolveWheelWinner, WHEEL_PRESETS } from "../src/lib/games/randomWheel";
import {
  adjustBillionItem,
  BILLION_CATALOG,
  computeBillionBudget,
  INITIAL_BILLION,
} from "../src/lib/games/spendBillion";
import { BUTTON_ENDINGS, BUTTON_STAGES } from "../src/lib/games/dontPress";
import {
  alienDodgeInput,
  createAlienDodge,
  stepAlienDodge,
} from "../src/lib/games/alienDodge";
import { evaluatePlanet, type PlanetTileType } from "../src/lib/games/alienPlanet";

test("Random Wheel resolves exact slice index across wrapped angles", () => {
  const slices = WHEEL_PRESETS[0].slices;
  assert.equal(resolveWheelWinner(0, slices), 0);
  assert.equal(resolveWheelWinner(360, slices), 0);
  const idx = resolveWheelWinner(22.5, slices);
  assert.ok(idx >= 0 && idx < slices.length);
  assert.equal(resolveWheelWinner(100, []), -1);
});

test("Spend a Billion enforces budget bounds and exact integer accounting", () => {
  let state = computeBillionBudget({});
  assert.equal(state.remaining, INITIAL_BILLION);
  const city = BILLION_CATALOG.find((x) => x.id === "city")!;
  state = adjustBillionItem(state.counts, city.id, 3);
  // $420M x 2 = $840M (3rd exceeds $1B so clamped to 2)
  assert.equal(state.counts[city.id], 2);
  assert.equal(state.spent, 840_000_000);
  assert.equal(state.remaining, 160_000_000);
  state = adjustBillionItem(state.counts, city.id, -5);
  assert.equal(state.counts[city.id], 0);
  assert.equal(state.remaining, INITIAL_BILLION);
});

test("Don't Press the Button defines 8 stages and 5 endings", () => {
  assert.equal(BUTTON_STAGES.length, 8);
  assert.equal(Object.keys(BUTTON_ENDINGS).length, 5);
});

test("Alien Dodge simulates hazards, waves, gem scoring, and life depletion cleanly", () => {
  const s = createAlienDodge(42);
  assert.equal(s.lives, 3);
  alienDodgeInput(s, "ArrowRight", true);
  for (let i = 0; i < 60; i++) {
    stepAlienDodge(s, 1 / 60);
  }
  alienDodgeInput(s, "ArrowRight", false);
  assert.ok(s.px > 270);
  assert.ok(s.score >= 3);

  // Direct rock collision after invulnerability expires reduces lives cleanly
  s.invuln = 0;
  s.hazards = [{ id: 99, x: s.px, y: s.py, vx: 0, vy: 0, r: 20, kind: "rock" }];
  stepAlienDodge(s, 1 / 60);
  assert.equal(s.lives, 2);
});

test("Alien Planet Builder awards adjacency synergy bonuses", () => {
  const base: PlanetTileType[] = Array(25).fill("empty");
  base[0] = "flora";
  const withoutSynergy = evaluatePlanet(base);

  const adjacent: PlanetTileType[] = [...base];
  adjacent[1] = "ocean";
  const withSynergy = evaluatePlanet(adjacent);

  assert.equal(withoutSynergy.synergies, 0);
  assert.equal(withSynergy.synergies, 1);
  assert.ok(withSynergy.habitabilityScore > withoutSynergy.habitabilityScore);
});
