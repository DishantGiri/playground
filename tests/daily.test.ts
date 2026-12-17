import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWeeklyCalendar,
  computeLongestStreak,
  formatRemainingActivitiesText,
  getDailyResetIso,
  getUtcDateStr,
} from "../src/lib/daily";

test("Daily: Remaining activities grammar and completion messaging", () => {
  assert.equal(formatRemainingActivitiesText(3), "Complete 3 more activities today.");
  assert.equal(formatRemainingActivitiesText(2), "Complete 2 more activities today.");
  assert.equal(formatRemainingActivitiesText(1), "Complete 1 more activity today.");
  assert.equal(formatRemainingActivitiesText(0), "Today's challenge is complete!");
  assert.equal(formatRemainingActivitiesText(-1), "Today's challenge is complete!");
});

test("Daily: UTC date strings, reset countdown target, and weekly calendar states", () => {
  // Wednesday Dec 16, 2026 15:20:00Z
  const now = new Date("2026-12-16T15:20:00.000Z");
  assert.equal(getUtcDateStr(now), "2026-12-16");
  assert.equal(getDailyResetIso(now), "2026-12-17T00:00:00.000Z");

  const activeDates = new Set(["2026-12-14", "2026-12-15"]); // Mon, Tue done; Wed (today) not yet
  const cal = buildWeeklyCalendar(now, activeDates, false);

  assert.equal(cal.length, 7);
  assert.equal(cal[0].day, "Mon");
  assert.equal(cal[0].dateNum, 14);
  assert.equal(cal[0].state, "completed");

  assert.equal(cal[1].day, "Tue");
  assert.equal(cal[1].state, "completed");

  assert.equal(cal[2].day, "Wed");
  assert.equal(cal[2].isToday, true);
  assert.equal(cal[2].state, "today");

  assert.equal(cal[3].day, "Thu");
  assert.equal(cal[3].state, "upcoming");

  assert.equal(computeLongestStreak(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-10"], 1), 3);
});
