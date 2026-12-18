"use client";

import { getTargetFps, reportFrameDelta } from "./performanceMode";

export interface GameLoopOptions {
  /** Called with clamped delta seconds (max 0.1s). Return false to stop loop cleanly. */
  onFrame: (dtSec: number, nowMs: number) => boolean | void;
  /** Optional external pause predicate checked every tick. */
  isPaused?: () => boolean;
  /** Optional visibility-hide callback when browser tab becomes hidden. */
  onHidden?: () => void;
  /** Override FPS cap (defaults to adaptive device performance tier 30 or 60 FPS). */
  targetFps?: number;
}

/**
 * Shared frame-rate-independent requestAnimationFrame loop with max-dt clamping,
 * adaptive FPS pacing, hidden-tab auto-throttling, and clean teardown.
 */
export function startAdaptiveGameLoop({
  onFrame,
  isPaused,
  onHidden,
  targetFps,
}: GameLoopOptions): () => void {
  if (typeof window === "undefined") return () => {};

  let rafId = 0;
  let stopped = false;
  let prevMs = performance.now();
  let lastDrawMs = prevMs;

  const onVisibilityChange = () => {
    if (document.hidden) {
      onHidden?.();
    } else {
      prevMs = performance.now();
      lastDrawMs = prevMs;
    }
  };

  document.addEventListener("visibilitychange", onVisibilityChange);

  const tick = (nowMs: number) => {
    if (stopped) return;
    rafId = window.requestAnimationFrame(tick);

    if (document.hidden || isPaused?.()) {
      prevMs = nowMs;
      return;
    }

    const rawDtMs = nowMs - lastDrawMs;
    const fps = targetFps ?? getTargetFps();
    const minFrameMs = fps <= 30 ? 31 : 0;
    if (rawDtMs < minFrameMs) {
      return;
    }

    const frameDeltaMs = nowMs - prevMs;
    prevMs = nowMs;
    lastDrawMs = nowMs;
    reportFrameDelta(frameDeltaMs);

    const clampedDtSec = Math.min(0.1, Math.max(0, frameDeltaMs / 1000));
    const keepGoing = onFrame(clampedDtSec, nowMs);
    if (keepGoing === false) {
      stop();
    }
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.cancelAnimationFrame(rafId);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };

  rafId = window.requestAnimationFrame(tick);
  return stop;
}
