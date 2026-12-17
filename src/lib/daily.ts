export type CalendarDayState = "completed" | "today" | "missed" | "upcoming";

export interface CalendarDayEntry {
  day: string;
  dateNum: number;
  dateStr: string;
  state: CalendarDayState;
  isToday: boolean;
  isDone: boolean;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function getUtcDateStr(date: Date = new Date()): string {
  return date.toISOString().split("T")[0];
}

export function getDailyResetIso(now: Date = new Date()): string {
  const nextMidnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0)
  );
  return nextMidnight.toISOString();
}

export function formatRemainingActivitiesText(remaining: number): string {
  if (remaining <= 0) return "Today's challenge is complete!";
  if (remaining === 1) return "Complete 1 more activity today.";
  return `Complete ${remaining} more activities today.`;
}

/**
 * Computes longest consecutive day run from sorted YYYY-MM-DD strings.
 */
export function computeLongestStreak(activeDateStrs: Iterable<string>, currentStreak = 0): number {
  const uniqueDates = Array.from(new Set(activeDateStrs)).sort();
  let best = currentStreak;
  let run = 0;
  let prevDayMs: number | null = null;

  for (const d of uniqueDates) {
    const ms = Date.parse(`${d}T00:00:00.000Z`);
    if (Number.isNaN(ms)) continue;
    if (prevDayMs !== null && ms - prevDayMs === 86400000) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevDayMs = ms;
  }

  return best;
}

/**
 * Builds UTC Monday..Sunday calendar entries using real active date history + today completion.
 */
export function buildWeeklyCalendar(
  now: Date,
  activeDateStrs: Set<string>,
  todayHasActivity: boolean
): CalendarDayEntry[] {
  const todayUtcDay = now.getUTCDay(); // 0=Sun..6=Sat
  const todayIndex = (todayUtcDay + 6) % 7; // 0=Mon..6=Sun
  const mondayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - todayIndex, 0, 0, 0, 0)
  );

  return WEEKDAYS.map((day, idx) => {
    const d = new Date(mondayUtc);
    d.setUTCDate(mondayUtc.getUTCDate() + idx);
    const dateStr = getUtcDateStr(d);
    const dateNum = d.getUTCDate();
    const isToday = idx === todayIndex;
    const isPast = idx < todayIndex;
    const isDone = isToday ? todayHasActivity || activeDateStrs.has(dateStr) : activeDateStrs.has(dateStr);

    let state: CalendarDayState;
    if (isDone) {
      state = "completed";
    } else if (isToday) {
      state = "today";
    } else if (isPast) {
      state = "missed";
    } else {
      state = "upcoming";
    }

    return {
      day,
      dateNum,
      dateStr,
      state,
      isToday,
      isDone,
    };
  });
}
