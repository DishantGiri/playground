import test from "node:test";
import assert from "node:assert/strict";
import { fisherYatesShuffle } from "../src/lib/clientGameUtils";
import {
  CURATED_5_LETTER_POOL,
  CURATED_HANGMAN_POOL,
  buildWordChoiceOptions,
  drawNextWordFromPool,
  getDailyTargetWord,
  isValidWord,
  resetWordPool,
} from "../src/lib/wordGameDictionary";

test("Curated 5-letter and Hangman dictionaries contain unique, valid entries", () => {
  const fiveWords = CURATED_5_LETTER_POOL.map((e) => e.word);
  assert.equal(new Set(fiveWords).size, fiveWords.length, "5-letter target pool has duplicates");
  assert.ok(fiveWords.length >= 60, `Expected rich 5-letter pool, got ${fiveWords.length}`);
  for (const entry of CURATED_5_LETTER_POOL) {
    assert.match(entry.word, /^[A-Z]{5}$/);
    assert.ok(entry.category.length > 0 && entry.hint.length > 5);
    assert.equal(isValidWord(entry.word), true);
  }
  assert.equal(isValidWord("ZZZZZ"), false);
  assert.equal(isValidWord("CAT"), false);
  assert.match(getDailyTargetWord(new Date("2026-12-18T12:00:00Z")), /^[A-Z]{5}$/);

  const hangmanWords = CURATED_HANGMAN_POOL.map((e) => e.word);
  assert.equal(new Set(hangmanWords).size, hangmanWords.length, "Hangman pool has duplicates");
  assert.ok(hangmanWords.length >= 30);
});

test("Non-repeating word pool exhausts all entries before cycling gracefully", () => {
  const key = "test-non-repeating-pool";
  resetWordPool(key);
  const samplePool = CURATED_5_LETTER_POOL.slice(0, 8);
  const seenFirstCycle = new Set<string>();

  for (let i = 0; i < samplePool.length; i += 1) {
    const drawn = drawNextWordFromPool(key, samplePool, (e) => e.word);
    assert.equal(seenFirstCycle.has(drawn.item.word), false, `Repeated word early: ${drawn.item.word}`);
    seenFirstCycle.add(drawn.item.word);
    assert.equal(drawn.remainingInPool, samplePool.length - i - 1);
  }
  assert.equal(seenFirstCycle.size, samplePool.length);

  // Next draw rolls cleanly into a fresh cycle without repeating the last word immediately
  const lastDrawnWord = Array.from(seenFirstCycle).at(-1);
  const wrapDraw = drawNextWordFromPool(key, samplePool, (e) => e.word, lastDrawnWord);
  assert.equal(wrapDraw.cycleCompleted, true);
  assert.notEqual(wrapDraw.item.word, lastDrawnWord);

  resetWordPool(key);
});

test("Multiple choice builder returns 3 distinct, fairly shuffled options containing the target", () => {
  const target = CURATED_5_LETTER_POOL[0].word;
  const firstSlotCounts = new Map<string, number>();

  for (let i = 0; i < 60; i += 1) {
    const choices = buildWordChoiceOptions(target, CURATED_5_LETTER_POOL, 3);
    assert.equal(choices.length, 3);
    assert.equal(new Set(choices).size, 3, `Duplicate choice detected: ${JSON.stringify(choices)}`);
    assert.ok(choices.includes(target), "Target word missing from 3 choices");
    firstSlotCounts.set(choices[0], (firstSlotCounts.get(choices[0]) ?? 0) + 1);
  }

  // With 60 fair shuffles, target should neither sit at index 0 always nor never
  const targetFirstHits = firstSlotCounts.get(target) ?? 0;
  assert.ok(targetFirstHits > 0 && targetFirstHits < 60, `Suspicious choice position distribution: ${targetFirstHits}/60`);
});

test("Fisher-Yates shuffle preserves exact elements without mutating input", () => {
  const original = [1, 2, 3, 4, 5, 6, 7, 8];
  const snapshot = [...original];
  const shuffled = fisherYatesShuffle(original);
  assert.deepEqual(original, snapshot, "Input array must not be mutated");
  assert.deepEqual([...shuffled].sort((a, b) => a - b), original);
});
