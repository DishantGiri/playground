"use client";

import { idbGet, idbSet } from "./idbStorage";
import { getEffectivePerformanceTier, getParticleScale } from "./performanceMode";

/**
 * Unbiased Fisher-Yates shuffle returning a new array.
 */
export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Checks OS prefers-reduced-motion and GameShell's in-game reduce-motion toggle.
 */
export function prefersReducedGameMotion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return true;
    }
    const shell = document.querySelector(".game-shell");
    if (shell?.getAttribute("data-reduce") === "true") {
      return true;
    }
  } catch {
    // Ignore DOM/matchMedia failures
  }
  return false;
}

type ConfettiOptions = {
  particleCount?: number;
  spread?: number;
  origin?: { x?: number; y?: number };
  angle?: number;
  startVelocity?: number;
  ticks?: number;
};

/**
 * Dynamically loads canvas-confetti only when needed and skips bursts under reduced motion.
 */
export async function celebrateConfetti(options?: ConfettiOptions): Promise<void> {
  if (typeof window === "undefined" || prefersReducedGameMotion()) return;
  const tier = getEffectivePerformanceTier();
  const scale = getParticleScale();
  try {
    const mod = await import("canvas-confetti");
    const confettiFn = mod.default;
    if (typeof confettiFn === "function") {
      const baseCount = options?.particleCount ?? 65;
      confettiFn({
        spread: 60,
        origin: { y: 0.62 },
        disableForReducedMotion: true,
        ...options,
        particleCount: Math.max(12, Math.round(baseCount * (tier === "low" ? 0.35 : scale))),
      });
    }
  } catch {
    // Optional celebratory visual; never interrupt gameplay
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MEMORY_FETCH_CACHE = new Map<string, CacheEntry<unknown>>();
const IN_FLIGHT_FETCHES = new Map<string, Promise<unknown>>();

/**
 * Caches read-only game asset / question JSON responses in memory and sessionStorage
 * while deduplicating concurrent requests.
 */
export async function cachedFetchJson<T>(
  cacheKey: string,
  url: string,
  ttlMs = 15 * 60 * 1000
): Promise<T | null> {
  const now = Date.now();
  const mem = MEMORY_FETCH_CACHE.get(cacheKey);
  if (mem && mem.expiresAt > now) {
    return mem.value as T;
  }

  if (typeof window !== "undefined") {
    try {
      const stored = window.sessionStorage.getItem(`bored.cache.${cacheKey}`);
      if (stored) {
        const parsed = JSON.parse(stored) as CacheEntry<T>;
        if (parsed && parsed.expiresAt > now && parsed.value !== undefined) {
          MEMORY_FETCH_CACHE.set(cacheKey, parsed);
          return parsed.value;
        }
      }
      const idbHit = await idbGet<CacheEntry<T>>(`fetch.${cacheKey}`, 1);
      if (idbHit && idbHit.expiresAt > now && idbHit.value !== undefined) {
        MEMORY_FETCH_CACHE.set(cacheKey, idbHit);
        return idbHit.value;
      }
    } catch {
      // Ignore storage access or parse errors
    }
  }

  const pending = IN_FLIGHT_FETCHES.get(cacheKey);
  if (pending) {
    return (await pending) as T | null;
  }

  const req = (async (): Promise<T | null> => {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = (await res.json()) as T;
      const entry: CacheEntry<T> = { value: data, expiresAt: Date.now() + ttlMs };
      MEMORY_FETCH_CACHE.set(cacheKey, entry);
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(`bored.cache.${cacheKey}`, JSON.stringify(entry));
        } catch {
          // Ignore storage quota errors
        }
        void idbSet(`fetch.${cacheKey}`, entry, 1);
      }
      return data;
    } catch {
      return null;
    } finally {
      IN_FLIGHT_FETCHES.delete(cacheKey);
    }
  })();

  IN_FLIGHT_FETCHES.set(cacheKey, req);
  return req;
}
