"use client";

import { useEffect, useState } from "react";

export type PerformanceModePreference = "auto" | "performance" | "balanced" | "high";
export type EffectivePerformanceTier = "low" | "balanced" | "high";

const PERF_STORAGE_KEY = "bored.perf.mode.v1";

let currentPreference: PerformanceModePreference = "auto";
let runtimeDowngradedTier: EffectivePerformanceTier | null = null;
let initialized = false;
let slowFramesMs = 0;
let slowStreakFrames = 0;
const listeners = new Set<() => void>();

export function detectHardwareTier(): EffectivePerformanceTier {
  if (typeof window === "undefined") return "balanced";

  try {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };

    if (nav.connection?.saveData) return "low";

    const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 4;
    const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 4;

    if (cores <= 2 || mem <= 2) return "low";
    if (reduced || cores <= 4 || mem <= 4) return "balanced";
    return "high";
  } catch {
    return "balanced";
  }
}

function loadInitialPreference(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  try {
    const raw = window.localStorage.getItem(PERF_STORAGE_KEY);
    if (raw === "auto" || raw === "performance" || raw === "balanced" || raw === "high") {
      currentPreference = raw;
    }
  } catch {}
  syncPerformanceAttribute();
}

export function getPerformanceMode(): PerformanceModePreference {
  loadInitialPreference();
  return currentPreference;
}

export function getEffectivePerformanceTier(): EffectivePerformanceTier {
  loadInitialPreference();
  if (currentPreference === "performance") return "low";
  if (currentPreference === "balanced") return "balanced";
  if (currentPreference === "high") return "high";
  return runtimeDowngradedTier ?? detectHardwareTier();
}

export function setPerformanceMode(mode: PerformanceModePreference): void {
  currentPreference = mode;
  runtimeDowngradedTier = null;
  slowFramesMs = 0;
  slowStreakFrames = 0;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PERF_STORAGE_KEY, mode);
    } catch {}
  }
  syncPerformanceAttribute();
  listeners.forEach((cb) => cb());
}

export function syncPerformanceAttribute(): void {
  if (typeof document === "undefined") return;
  const tier = getEffectivePerformanceTier();
  document.documentElement.setAttribute("data-perf", tier);
}

/**
 * Runtime frame-time watchdog: if Auto mode experiences sustained <26 FPS (>38ms frames)
 * over ~1.5 seconds, step down one performance tier automatically.
 */
export function reportFrameDelta(dtMs: number): void {
  if (currentPreference !== "auto") return;
  if (dtMs > 38 && dtMs < 250) {
    slowFramesMs += dtMs;
    slowStreakFrames += 1;
    if (slowFramesMs >= 1500 && slowStreakFrames >= 25) {
      const cur = getEffectivePerformanceTier();
      if (cur === "high") {
        runtimeDowngradedTier = "balanced";
        syncPerformanceAttribute();
        listeners.forEach((cb) => cb());
      } else if (cur === "balanced") {
        runtimeDowngradedTier = "low";
        syncPerformanceAttribute();
        listeners.forEach((cb) => cb());
      }
      slowFramesMs = 0;
      slowStreakFrames = 0;
    }
  } else {
    slowFramesMs = Math.max(0, slowFramesMs - 16);
    slowStreakFrames = Math.max(0, slowStreakFrames - 1);
  }
}

export function getCanvasDprCap(): number {
  const tier = getEffectivePerformanceTier();
  if (tier === "low") return 1;
  if (tier === "balanced") return 1.5;
  return 2.25;
}

export function getTargetFps(): number {
  const tier = getEffectivePerformanceTier();
  return tier === "low" ? 30 : 60;
}

export function getShadowBlurScale(): number {
  const tier = getEffectivePerformanceTier();
  if (tier === "low") return 0;
  if (tier === "balanced") return 0.5;
  return 1;
}

export function getParticleScale(): number {
  const tier = getEffectivePerformanceTier();
  if (tier === "low") return 0.35;
  if (tier === "balanced") return 0.7;
  return 1;
}

export function subscribePerformanceMode(cb: () => void): () => void {
  loadInitialPreference();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function usePerformanceMode() {
  const [mode, setMode] = useState<PerformanceModePreference>(() => getPerformanceMode());
  const [tier, setTier] = useState<EffectivePerformanceTier>(() => getEffectivePerformanceTier());

  useEffect(() => {
    const sync = () => {
      setMode(getPerformanceMode());
      setTier(getEffectivePerformanceTier());
    };
    sync();
    return subscribePerformanceMode(sync);
  }, []);

  return {
    mode,
    tier,
    setMode: setPerformanceMode,
    dprCap: tier === "low" ? 1 : tier === "balanced" ? 1.5 : 2.25,
    targetFps: tier === "low" ? 30 : 60,
    shadowScale: tier === "low" ? 0 : tier === "balanced" ? 0.5 : 1,
    particleScale: tier === "low" ? 0.35 : tier === "balanced" ? 0.7 : 1,
  };
}
