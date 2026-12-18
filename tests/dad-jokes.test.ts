import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  CURATED_DAD_JOKES,
  fetchIcanHazDadJokeBatch,
  fetchJokeBatch,
  fetchOfficialJokeBatch,
  normalizeIcanHazDadJoke,
  normalizeOfficialJoke,
  splitJokeSetupAndPunchline,
} from "../src/lib/dadJokes";
import { GET } from "../src/app/api/jokes/route";

describe("Dad Jokes Normalization & API Batching", () => {
  it("normalizes Official Joke API entries and ignores empty setups", () => {
    const valid = normalizeOfficialJoke({
      id: 42,
      type: "programming",
      setup: "Why do Java programmers wear glasses?",
      punchline: "Because they don't C#.",
    });

    assert.deepEqual(valid, {
      id: "official-42",
      setup: "Why do Java programmers wear glasses?",
      punchline: "Because they don't C#.",
      category: "TECH",
      source: "official-joke-api",
    });

    assert.equal(normalizeOfficialJoke({ id: 9, type: "general", setup: "   " }), null);
  });

  it("splits Q&A and multiline dad jokes while preserving one-liners cleanly", () => {
    assert.deepEqual(
      splitJokeSetupAndPunchline("Why don't eggs tell jokes? They'd crack each other up!"),
      {
        setup: "Why don't eggs tell jokes?",
        punchline: "They'd crack each other up!",
      }
    );

    assert.deepEqual(
      splitJokeSetupAndPunchline("Line one setup\nLine two punchline"),
      {
        setup: "Line one setup",
        punchline: "Line two punchline",
      }
    );

    assert.deepEqual(
      splitJokeSetupAndPunchline("I'm reading a book about anti-gravity. I can't put it down."),
      {
        setup: "I'm reading a book about anti-gravity. I can't put it down.",
        punchline: null,
      }
    );

    const dadNormalized = normalizeIcanHazDadJoke({
      id: "R7UfaahVfFd",
      joke: "My dog used to chase people on a bike a lot. It got so bad I had to take his bike away.",
    });
    assert.equal(dadNormalized?.id, "dadjoke-R7UfaahVfFd");
    assert.equal(dadNormalized?.source, "icanhazdadjoke");
    assert.equal(dadNormalized?.punchline, null);
  });

  it("fetches 10-joke batch from Official Joke API /jokes/ten", async () => {
    let requestedUrl = "";
    const mockBatch = Array.from({ length: 10 }, (_, idx) => ({
      id: idx + 100,
      type: idx % 2 === 0 ? "general" : "programming",
      setup: `Setup ${idx + 1}?`,
      punchline: `Punchline ${idx + 1}!`,
    }));

    const fakeFetch = (async (input: RequestInfo | URL) => {
      requestedUrl = String(input);
      return new Response(JSON.stringify(mockBatch), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const jokes = await fetchOfficialJokeBatch(fakeFetch);
    assert.equal(requestedUrl, "https://official-joke-api.appspot.com/jokes/ten");
    assert.equal(jokes.length, 10);
    assert.equal(jokes[0]?.source, "official-joke-api");
    assert.equal(jokes[1]?.category, "TECH");
  });

  it("sends Accept: application/json header to icanhazdadjoke.com and deduplicates seen jokes", async () => {
    const capturedHeaders: Record<string, string>[] = [];
    const fakeFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const h = (init?.headers ?? {}) as Record<string, string>;
      capturedHeaders.push(h);
      return new Response(
        JSON.stringify({
          results: [
            { id: "d1", joke: "What do you call a belt made of watches? A waist of time." },
            { id: "d2", joke: "I used to play piano by ear, now I use my hands." },
          ],
          total_pages: 5,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    const batch = await fetchJokeBatch("dadjoke", {
      fetchImpl: fakeFetch,
      page: 2,
      excludeIds: ["dadjoke-d1"],
    });

    assert.equal(capturedHeaders[0]?.Accept, "application/json");
    assert.equal(batch.fallback, false);
    assert.equal(batch.provider, "icanhazdadjoke");
    assert.equal(batch.jokes.length, 1);
    assert.equal(batch.jokes[0]?.id, "dadjoke-d2");
  });

  it("falls back to single icanhazdadjoke endpoint if search returns empty", async () => {
    const urls: string[] = [];
    const fakeFetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("/search")) {
        return new Response(JSON.stringify({ results: [] }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ id: "solo1", joke: "Why did the tomato blush? It saw the salad dressing!", status: 200 }),
        { status: 200 }
      );
    }) as typeof fetch;

    const jokes = await fetchIcanHazDadJokeBatch(fakeFetch, 1);
    assert.equal(urls.some((u) => u === "https://icanhazdadjoke.com/"), true);
    assert.equal(jokes[0]?.id, "dadjoke-solo1");
    assert.equal(jokes[0]?.punchline, "It saw the salad dressing!");
  });

  it("falls back gracefully to curated jokes when upstream network fails", async () => {
    const failingFetch = (async () => {
      throw new Error("Network down");
    }) as typeof fetch;

    const res = await fetchJokeBatch("official", { fetchImpl: failingFetch });
    assert.equal(res.fallback, true);
    assert.equal(res.provider, "curated");
    assert.equal(res.jokes.length, 10);
    assert.ok(CURATED_DAD_JOKES.length >= 75);
  });

  it("serves GET /api/jokes?source=curated with HTTP 200", async () => {
    const req = new NextRequest("http://localhost:3000/api/jokes?source=curated");
    const response = await GET(req);
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      jokes: Array<{ id: string }>;
      source: string;
      provider: string;
    };
    assert.equal(body.source, "curated");
    assert.equal(body.provider, "curated");
    assert.ok(body.jokes.length >= 10);
  });
});
