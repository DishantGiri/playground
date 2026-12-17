import test from "node:test";
import assert from "node:assert/strict";
import {
  getPeriodBounds,
  rankPlayersWithTies,
  RawPlayerStat,
} from "../src/lib/leaderboard";

test("Leaderboard: Weekly & monthly UTC boundaries and reset timestamps", () => {
  // Wednesday, 2026-12-16T14:30:00Z
  const sampleNow = new Date("2026-12-16T14:30:00.000Z");

  const global = getPeriodBounds("global", sampleNow);
  assert.equal(global.start, null);
  assert.equal(global.resetsAt, null);

  const weekly = getPeriodBounds("weekly", sampleNow);
  // Monday of that week is 2026-12-14 00:00 UTC, resets 2026-12-21 00:00 UTC
  assert.equal(weekly.start?.toISOString(), "2026-12-14T00:00:00.000Z");
  assert.equal(weekly.resetsAt, "2026-12-21T00:00:00.000Z");

  const monthly = getPeriodBounds("monthly", sampleNow);
  assert.equal(monthly.start?.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(monthly.resetsAt, "2027-01-01T00:00:00.000Z");
});

test("Leaderboard: Competition ranking ties, deterministic sort, and XP gap calculation", () => {
  const players: RawPlayerStat[] = [
    { id: "u4", name: "Fourth", image: null, points: 500, totalPoints: 1200, level: 2, streak: 1 },
    { id: "u2", name: "TieAlpha", image: null, points: 1000, totalPoints: 3000, level: 5, streak: 3 },
    { id: "u3", name: "TieBeta", image: null, points: 1000, totalPoints: 3000, level: 5, streak: 7 },
    { id: "u1", name: "Leader", image: null, points: 1500, totalPoints: 4200, level: 7, streak: 5 },
  ];

  const ranked = rankPlayersWithTies(players, "u4");
  assert.equal(ranked.length, 4);

  // Rank #1 Leader
  assert.equal(ranked[0].id, "u1");
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].xpToNextRank, null);

  // Ranks #2 & #2 tied (TieBeta first due to higher streak), followed by #4
  assert.equal(ranked[1].id, "u3");
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[1].xpToNextRank, 500);
  assert.equal(ranked[1].nextRankNumber, 1);

  assert.equal(ranked[2].id, "u2");
  assert.equal(ranked[2].rank, 2);
  assert.equal(ranked[2].xpToNextRank, 500);
  assert.equal(ranked[2].nextRankNumber, 1);

  assert.equal(ranked[3].id, "u4");
  assert.equal(ranked[3].rank, 4);
  assert.equal(ranked[3].isCurrentUser, true);
  assert.equal(ranked[3].xpToNextRank, 500);
  assert.equal(ranked[3].nextRankNumber, 2);
});
