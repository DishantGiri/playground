export interface CachedResultResponse {
  success: boolean;
  pointsEarned: number;
  user?: unknown;
  newUnlockedAchievements?: unknown[];
  dailyChallengeCompleted?: boolean;
  isGuest?: boolean;
  message?: string;
  casual?: boolean;
  createdAt: number;
}

declare global {
  var __processedGameResults: Map<string, CachedResultResponse> | undefined;
}

const processedResults: Map<string, CachedResultResponse> =
  globalThis.__processedGameResults ?? new Map<string, CachedResultResponse>();
globalThis.__processedGameResults = processedResults;

const MAX_CACHE_SIZE = 5000;

export function makeResultKey(scopeId: string, activitySlug: string, resultId: string): string {
  return `${scopeId}:${activitySlug}:${resultId}`;
}

export function getCachedGameResult(key: string): CachedResultResponse | undefined {
  return processedResults.get(key);
}

export function cacheGameResult(key: string, value: CachedResultResponse): void {
  if (processedResults.size >= MAX_CACHE_SIZE) {
    const oldestKey = processedResults.keys().next().value;
    if (oldestKey) processedResults.delete(oldestKey);
  }
  processedResults.set(key, value);
}

export function clearGameResultCacheForTests(): void {
  processedResults.clear();
}
