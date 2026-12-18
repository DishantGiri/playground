import test from "node:test";
import assert from "node:assert/strict";
import {
  CURATED_GK_BANK,
  fetchGkQuestions,
  getCuratedGkQuestions,
  GK_CATEGORIES,
  normalizeOpenTdbQuestion,
} from "../src/lib/gkTrivia";
import { GET as getGkQuestionsRoute } from "../src/app/api/gk/questions/route";

test("GK categories map to expected Open Trivia DB category IDs", () => {
  const byKey = new Map(GK_CATEGORIES.map((c) => [c.key, c.openTdbId]));
  assert.equal(byKey.get("general"), 9);
  assert.equal(byKey.get("movies"), 11);
  assert.equal(byKey.get("music"), 12);
  assert.equal(byKey.get("games"), 15);
  assert.equal(byKey.get("science"), 17);
  assert.equal(byKey.get("computers"), 18);
  assert.equal(byKey.get("math"), 19);
  assert.equal(byKey.get("sports"), 21);
  assert.equal(byKey.get("geography"), 22);
  assert.equal(byKey.get("history"), 23);
  assert.equal(byKey.get("animals"), 27);
  assert.equal(byKey.get("vehicles"), 28);
});

test("Easy, Medium, and Hard difficulty modes filter curated GK pool accurately", () => {
  for (const diff of ["easy", "medium", "hard"] as const) {
    const pool = CURATED_GK_BANK.filter((q) => q.difficulty === diff);
    assert.ok(pool.length >= 10, `Expected at least 10 curated ${diff} questions`);

    const items = getCuratedGkQuestions({ difficulty: diff, category: "all", amount: 10 });
    assert.equal(items.length, 10);
    for (const item of items) {
      assert.equal(item.difficulty, diff);
      assert.equal(item.options.length, 4);
      assert.ok(item.correctAnswer >= 0 && item.correctAnswer < 4);
    }
  }

  const mixed = getCuratedGkQuestions({ difficulty: "mixed", category: "all", amount: 15 });
  assert.equal(mixed.length, 15);
});

test("normalizeOpenTdbQuestion shuffles options while preserving exact answer index", () => {
  const sampleRaw = {
    value: "What is the chemical symbol for gold?",
    category: { id: 17, name: "Science & Nature", getData: async () => ({}) as never },
    type: "multiple" as const,
    difficulty: "easy" as const,
    correctAnswer: "Au",
    incorrectAnswers: ["Ag", "Gd", "Go"] as [string, string, string],
    allAnswers: ["Au", "Ag", "Gd", "Go"] as [string, string, string, string],
    checkAnswer: (ans: string) => ans === "Au",
  };

  for (let i = 0; i < 6; i++) {
    const normalized = normalizeOpenTdbQuestion(sampleRaw, () => ((i * 37) % 100) / 100);
    assert.equal(normalized.difficulty, "easy");
    assert.equal(normalized.source, "opentdb");
    assert.equal(normalized.options[normalized.correctAnswer], "Au");
    assert.deepEqual([...normalized.options].sort(), ["Ag", "Au", "Gd", "Go"]);
  }
});

test("GET /api/gk/questions validates params and returns difficulty-matched GK questions", async () => {
  const badRes = await getGkQuestionsRoute(
    new Request("http://localhost/api/gk/questions?difficulty=impossible")
  );
  assert.equal(badRes.status, 400);

  for (const diff of ["easy", "medium", "hard"] as const) {
    const res = await fetchGkQuestions({ difficulty: diff, category: "all", amount: 10 });
    assert.equal(res.questions.length, 10);
    for (const q of res.questions) {
      assert.equal(q.difficulty, diff);
      assert.equal(q.options.length, 4);
    }
  }
});
