import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  QUIZ_CATALOG,
  generateProceduralQuestions,
  getDynamicQuizMeta,
  sealDynamicRoundToken,
  stripAnswersForClient,
  verifyDynamicRoundToken,
} from "../src/lib/dynamicQuizzes";
import { GET as getCountriesRoute } from "../src/app/api/countries/route";
import { GET as getQuizQuestionsRoute } from "../src/app/api/quizzes/questions/route";

describe("Dynamic API & Library Quiz Engine (Zero DB Logic)", () => {
  it("defines catalog metadata for all 12 quiz routes cleanly", () => {
    assert.equal(QUIZ_CATALOG.length, 12);
    const expectedSlugs = [
      "general-knowledge-quiz",
      "flag-country-quiz",
      "science-quiz",
      "true-or-false",
      "general-knowledge-blitz",
      "impossible-quiz",
      "guess-the-country",
      "nostalgia-quiz",
      "science-wonders",
      "movie-buff",
      "bizarre-true-false",
      "gaming-legends",
    ];

    for (const slug of expectedSlugs) {
      assert.ok(getDynamicQuizMeta(slug), `Missing quiz metadata for ${slug}`);
    }
  });

  it("seals and verifies AES-256-GCM dynamic round tokens without leaking answer keys", () => {
    const meta = getDynamicQuizMeta("impossible-quiz")!;
    const generated = generateProceduralQuestions(meta, 6);
    assert.equal(generated.length, 6);

    const clientSafe = stripAnswersForClient(generated);
    for (const item of clientSafe) {
      assert.equal("correctAnswer" in item, false);
      assert.equal("explanation" in item, false);
    }

    const token = sealDynamicRoundToken("impossible-quiz", generated);
    const verified = verifyDynamicRoundToken(token, "impossible-quiz");
    assert.ok(verified);
    assert.equal(Object.keys(verified).length, 6);
    assert.equal(verified[generated[0].id]?.correctAnswer, generated[0].correctAnswer);

    // Reject tampered token and wrong slug
    assert.equal(verifyDynamicRoundToken(token, "science-quiz"), null);
    assert.equal(verifyDynamicRoundToken(`${token}tamper`, "impossible-quiz"), null);
  });

  it("generates dynamic procedural questions for boolean, countries, and multiple modes", () => {
    const boolMeta = getDynamicQuizMeta("true-or-false")!;
    const boolQs = generateProceduralQuestions(boolMeta, 5);
    assert.equal(boolQs.length, 5);
    assert.deepEqual(boolQs[0]?.options, ["True", "False"]);

    const countryMeta = getDynamicQuizMeta("flag-country-quiz")!;
    const countryQs = generateProceduralQuestions(countryMeta, 5);
    assert.equal(countryQs.length, 5);
    assert.equal(countryQs[0]?.options.length, 4);
    assert.ok(countryQs[0]?.countryCode);
  });

  it("serves GET /api/quizzes/questions and GET /api/countries cleanly", async () => {
    const qReq = new NextRequest(
      "http://localhost:3000/api/quizzes/questions?slug=science-wonders&amount=6"
    );
    const qRes = await getQuizQuestionsRoute(qReq);
    assert.equal(qRes.status, 200);
    const qBody = (await qRes.json()) as {
      questions: Array<{ id: string; options: string[] }>;
      roundToken: string;
    };
    assert.equal(qBody.questions.length, 6);
    assert.ok(qBody.roundToken.length > 20);
    assert.ok(verifyDynamicRoundToken(qBody.roundToken, "science-wonders"));

    const cRes = await getCountriesRoute();
    assert.equal(cRes.status, 200);
    const cBody = (await cRes.json()) as { countries: Array<{ code: string; name: string }> };
    assert.ok(cBody.countries.length >= 20);
  });

  it("verifies prisma/seed.ts contains zero static quiz questions or fake user/result data", () => {
    const seedSource = fs.readFileSync(
      path.join(process.cwd(), "prisma", "seed.ts"),
      "utf8"
    );
    assert.equal(seedSource.includes("prisma.question.create"), false);
    assert.equal(seedSource.includes("const usersData"), false);
    assert.equal(seedSource.includes("const quizzesData"), false);
    assert.equal(seedSource.includes("const gameResultsData"), false);
    assert.equal(seedSource.includes("const quizResultsData"), false);
    assert.equal(seedSource.includes("prisma.user.deleteMany"), false);
  });
});
