"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Music, Play, RotateCcw, Trophy } from "lucide-react";
import {
  advanceRhythm,
  createRhythmChart,
  tapRhythmLane,
  type Judgement,
  type RhythmState,
} from "@/lib/games/rhythmTap";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

const LANE_KEYS = ["KeyD", "KeyF", "KeyJ", "KeyK"];
const LANE_LABELS = ["D", "F", "J", "K"];
const LANE_COLORS = ["#38BDF8", "#BEF43E", "#FB7185", "#A78BFA"];
const LANE_FREQS = [261.63, 329.63, 392.0, 523.25];

export function RhythmTap({ activitySlug = "rhythm-tap" }: { activitySlug?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<RhythmState>(createRhythmChart(22));
  const startTimeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [started, setStarted] = useState(false);
  const [calibrationMs, setCalibrationMs] = useState(0);
  const [timingHint, setTimingHint] = useState<"EARLY" | "LATE" | "ON BEAT" | null>(null);
  const laneFlashRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));
  const [hud, setHud] = useState<{
    score: number;
    combo: number;
    maxCombo: number;
    perfects: number;
    goods: number;
    misses: number;
    lastJudgement: Judgement | null;
    done: boolean;
  }>({
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    lastJudgement: null,
    done: false,
  });

  function playSynthTone(lane: number, hit: boolean) {
    if (sound.isMuted()) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current && Ctx) {
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = hit ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(hit ? LANE_FREQS[lane] : 110, ctx.currentTime);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (hit ? 0.18 : 0.1));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.19);
    } catch {
      // Ignore audio block in restricted contexts
    }
  }

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, []);

  const syncHud = useCallback(() => {
    const s = stateRef.current;
    setHud({
      score: s.score,
      combo: s.combo,
      maxCombo: s.maxCombo,
      perfects: s.perfects,
      goods: s.goods,
      misses: s.misses,
      lastJudgement: s.lastJudgement,
      done: s.done,
    });
  }, []);

  const handleLaneHit = useCallback(
    (lane: 0 | 1 | 2 | 3) => {
      if (!started || stateRef.current.done) return;
      const now = performance.now();
      const elapsed = now - startTimeRef.current - calibrationMs;
      laneFlashRef.current[lane] = now;
      const pending = stateRef.current.notes.find(
        (n) => n.lane === lane && n.state === "pending"
      );
      const judge = tapRhythmLane(stateRef.current, lane, elapsed);
      if (pending && judge !== "miss") {
        const diff = elapsed - pending.timeMs;
        setTimingHint(Math.abs(diff) <= 35 ? "ON BEAT" : diff < 0 ? "EARLY" : "LATE");
      } else if (judge === "miss") {
        setTimingHint(null);
      }
      playSynthTone(lane, judge !== "miss");
      syncHud();
    },
    [calibrationMs, started, syncHud]
  );

  const handleLaneHitRef = useRef(handleLaneHit);
  useEffect(() => {
    handleLaneHitRef.current = handleLaneHit;
  }, [handleLaneHit]);

  useEffect(() => {
    if (!started) return;
    let raf = 0;
    let submitted = false;
    let hiddenSince: number | null = null;

    function onVisibilityChange() {
      if (document.hidden) {
        hiddenSince = performance.now();
      } else if (hiddenSince !== null) {
        startTimeRef.current += performance.now() - hiddenSince;
        hiddenSince = null;
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    function loop(now: number) {
      if (document.hidden) {
        if (!submitted) raf = requestAnimationFrame(loop);
        return;
      }
      const elapsed = now - startTimeRef.current - calibrationMs;
      const s = stateRef.current;
      const prevMiss = s.misses;
      advanceRhythm(s, elapsed);
      if (s.misses !== prevMiss || s.done) {
        syncHud();
      }
      if (s.done && !submitted) {
        submitted = true;
        void submitGameResultOnce({ activitySlug, resultId: runId, score: s.score });
      }
      drawHighway(elapsed);
      if (!s.done) {
        raf = requestAnimationFrame(loop);
      }
    }

    function drawHighway(elapsedMs: number) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const c = canvas.getContext("2d");
      if (!c) return;
      const W = 520;
      const H = 380;
      const HIT_Y = 320;
      const SPEED = 0.28; // px per ms

      c.fillStyle = "#0b0f1c";
      c.fillRect(0, 0, W, H);

      const laneW = W / 4;
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i % 2 === 0 ? "#11182b" : "#0e1424";
        c.fillRect(i * laneW, 0, laneW, H);
        c.strokeStyle = "#1e293b";
        c.beginPath();
        c.moveTo(i * laneW, 0);
        c.lineTo(i * laneW, H);
        c.stroke();

        // Receptor ring + press flash pulse
        const flashAge = performance.now() - laneFlashRef.current[i];
        const flashAlpha = Math.max(0, 1 - flashAge / 140);
        if (flashAlpha > 0) {
          c.fillStyle = LANE_COLORS[i] + Math.round(flashAlpha * 90).toString(16).padStart(2, "0");
          c.beginPath();
          c.arc(i * laneW + laneW / 2, HIT_Y, 26, 0, Math.PI * 2);
          c.fill();
        }
        c.strokeStyle = LANE_COLORS[i];
        c.lineWidth = flashAlpha > 0 ? 4.5 : 3;
        c.beginPath();
        c.arc(i * laneW + laneW / 2, HIT_Y, 22, 0, Math.PI * 2);
        c.stroke();

        c.fillStyle = "#94a3b8";
        c.font = "bold 14px monospace";
        c.textAlign = "center";
        c.fillText(LANE_LABELS[i], i * laneW + laneW / 2, HIT_Y + 46);
      }

      // Target bar
      c.strokeStyle = "#ffffff33";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, HIT_Y);
      c.lineTo(W, HIT_Y);
      c.stroke();

      // Notes
      for (const n of stateRef.current.notes) {
        if (n.state === "perfect" || n.state === "good") continue;
        const y = HIT_Y - (n.timeMs - elapsedMs) * SPEED;
        if (y < -25 || y > H + 25) continue;
        const x = n.lane * laneW + laneW / 2;
        c.fillStyle = n.state === "miss" ? "#475569" : LANE_COLORS[n.lane];
        c.beginPath();
        c.roundRect(x - 28, y - 11, 56, 22, 9);
        c.fill();
      }
    }

    raf = requestAnimationFrame(loop);
      return () => {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      };
  }, [started, activitySlug, runId, syncHud, calibrationMs]);

  useEffect(() => {
    if (!started) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.repeat) return;
      const idx = LANE_KEYS.indexOf(e.code);
      if (idx !== -1) {
        e.preventDefault();
        handleLaneHitRef.current(idx as 0 | 1 | 2 | 3);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [started]);

  function startTrack() {
    stateRef.current = createRhythmChart(Math.floor(Math.random() * 10000) + 22);
    startTimeRef.current = performance.now();
    setRunId(createRunResultId(activitySlug));
    setStarted(true);
    syncHud();
  }

  return (
    <div className="w-full min-h-full mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
        <span className="flex items-center gap-1.5 text-lime-300">
          <Music size={15} /> Score: {hud.score}
        </span>
        <span className="text-amber-300">Combo: {hud.combo}x</span>
        <span>
          {hud.lastJudgement ? hud.lastJudgement.toUpperCase() : "READY"}
          {timingHint ? ` · ${timingHint}` : ""}
        </span>
      </div>

      <div className="flex items-center justify-end gap-2 text-[11px] font-mono text-slate-400">
        <span>Offset: {calibrationMs >= 0 ? `+${calibrationMs}` : calibrationMs}ms</span>
        <button
          type="button"
          onClick={() => setCalibrationMs((v) => Math.max(-80, v - 10))}
          className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-white"
        >
          -10ms
        </button>
        <button
          type="button"
          onClick={() => setCalibrationMs((v) => Math.min(80, v + 10))}
          className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-white"
        >
          +10ms
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={520}
        height={380}
        className="w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-170px)] mx-auto block rounded-2xl border border-white/15 bg-[#0b0f1c]"
      />

      {!started ? (
        <div className="text-center">
          <button
            onClick={startTrack}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-6 py-3"
          >
            <Play size={16} /> Start Track (D F J K)
          </button>
        </div>
      ) : hud.done ? (
        <div className="rounded-2xl bg-black/35 border border-lime-300/30 p-5 text-center space-y-3">
          <Trophy className="mx-auto text-lime-300" size={38} />
          <div className="text-xl font-black text-white">Track Complete! {hud.score} pts</div>
          <p className="text-xs text-slate-300">
            Perfect: {hud.perfects} · Good: {hud.goods} · Miss: {hud.misses} · Max Combo: {hud.maxCombo}x
          </p>
          <button
            onClick={startTrack}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5"
          >
            <RotateCcw size={16} /> Replay Track
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {LANE_LABELS.map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              onPointerDown={() => handleLaneHit(idx as 0 | 1 | 2 | 3)}
              style={{ borderColor: LANE_COLORS[idx], color: LANE_COLORS[idx] }}
              className="h-14 rounded-2xl border-2 bg-black/35 font-black text-lg active:scale-95 transition"
            >
              {lbl}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
