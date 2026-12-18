"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import {
  createBowlingState,
  rollBowlingBall,
  type BowlingState,
} from "@/lib/games/physicsBowling";
import {
  GamePop,
  ScorePulse,
  VictoryCallout,
  useGameReducedMotion,
} from "@/components/game/GameMotion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

export function PhysicsBowling({ activitySlug = "physics-bowling" }: { activitySlug?: string }) {
  const [game, setGame] = useState<BowlingState>(() => createBowlingState());
  const [aimX, setAimX] = useState(0);
  const [spin, setSpin] = useState(0);
  const [power, setPower] = useState(0.85);
  const [lastPath, setLastPath] = useState<Array<{ x: number; y: number }>>([]);
  const [ballPos, setBallPos] = useState<{ x: number; y: number } | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [impactFlash, setImpactFlash] = useState(false);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));
  const rafRef = useRef<number | null>(null);
  const impactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduced = useGameReducedMotion();

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (impactTimerRef.current) clearTimeout(impactTimerRef.current);
    };
  }, []);

  function handleRoll() {
    if (game.done || isRolling) return;
    const clone: BowlingState = {
      ...game,
      frames: game.frames.map((f) => ({ rolls: [...f.rolls], scoreAfter: f.scoreAfter })),
      pins: game.pins.map((p) => ({ ...p })),
    };
    const res = rollBowlingBall(clone, aimX, spin, power, 100 + game.currentFrame * 7);

    setLastPath(res.path);

    if (reduced || res.path.length < 2) {
      if (res.knocked >= 8) sound.playSuccess();
      else if (res.knocked === 0) sound.playError();
      else sound.playClick();
      setGame(clone);
      if (clone.done) {
        void submitGameResultOnce({ activitySlug, resultId: runId, score: clone.totalScore });
      }
      return;
    }

    setIsRolling(true);
    sound.playClick();
    const startTime = performance.now();
    const duration = 360;

    const animateRoll = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const idx = Math.min(res.path.length - 1, Math.floor(t * (res.path.length - 1)));
      setBallPos(res.path[idx]);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(animateRoll);
      } else {
        rafRef.current = null;
        setBallPos(null);
        setIsRolling(false);
        setGame(clone);
        if (res.knocked >= 8) {
          sound.playSuccess();
          setImpactFlash(true);
          if (impactTimerRef.current) clearTimeout(impactTimerRef.current);
          impactTimerRef.current = setTimeout(() => setImpactFlash(false), 360);
        } else if (res.knocked === 0) {
          sound.playError();
        }
        if (clone.done) {
          void submitGameResultOnce({ activitySlug, resultId: runId, score: clone.totalScore });
        }
      }
    };

    rafRef.current = requestAnimationFrame(animateRoll);
  }

  function restart() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsRolling(false);
    setBallPos(null);
    setImpactFlash(false);
    setGame(createBowlingState());
    setLastPath([]);
    setRunId(createRunResultId(activitySlug));
  }

  return (
    <div className="w-full min-h-full mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-5 flex flex-col justify-between gap-4">
      {/* 10-frame scoreboard */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 text-center text-[11px] font-mono">
        {game.frames.map((f, idx) => (
          <div
            key={idx}
            className={`rounded-lg border p-1.5 ${
              idx === game.currentFrame && !game.done
                ? "border-lime-300 bg-lime-300/10"
                : "border-white/10 bg-black/30"
            }`}
          >
            <div className="text-slate-400">F{idx + 1}</div>
            <div className="font-bold text-white min-h-4">
              {f.rolls
                .map((r, ri) =>
                  r === 10 && (idx === 9 || ri === 0)
                    ? "X"
                    : ri === 1 && (f.rolls[0] ?? 0) + r === 10 && f.rolls[0] !== 10
                      ? "/"
                      : String(r)
                )
                .join(" ")}
            </div>
            <div className="text-lime-300 font-bold">{f.scoreAfter ?? "-"}</div>
          </div>
        ))}
      </div>

      {/* Overhead Bowling Lane SVG */}
      <svg
        viewBox="-95 0 190 360"
        className="w-auto h-[clamp(280px,calc(var(--play-height,calc(100dvh-100px))-235px),740px)] max-w-full mx-auto block rounded-2xl border border-white/15 bg-[#0b101d]"
      >
        {/* Gutters */}
        <rect x="-78" y="0" width="16" height="360" fill="#1e293b" />
        <rect x="62" y="0" width="16" height="360" fill="#1e293b" />
        {/* Wood lane */}
        <rect x="-62" y="0" width="124" height="360" fill="#3a2718" />
        {[-36, -12, 12, 36].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="360" stroke="#523722" strokeWidth="1" />
        ))}

        {/* Aim preview */}
        {!game.done && (
          <line
            x1={aimX}
            y1="335"
            x2={aimX + spin * 22}
            y2="90"
            stroke="#bef43e66"
            strokeDasharray="5 5"
            strokeWidth="2"
          />
        )}

        {/* Last ball trajectory */}
        {lastPath.length > 1 && (
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
            points={lastPath.map((p) => `${p.x},${p.y}`).join(" ")}
          />
        )}

        {/* 10 Pins with scatter transition & impact ring */}
        {impactFlash && !reduced && (
          <circle cx="0" cy="70" r="46" fill="none" stroke="#bef43e" strokeWidth="3" opacity="0.65" />
        )}
        {game.pins.map((p) => (
          <g
            key={p.id}
            transform={`translate(${p.x + (p.standing ? 0 : (p.id % 2 === 0 ? 5 : -5))}, ${p.y + (p.standing ? 0 : -4)}) rotate(${p.standing ? 0 : (p.id % 2 === 0 ? 28 : -28)})`}
            style={{ transition: "opacity 220ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          >
            <circle
              r="7.5"
              fill={p.standing ? "#f8fafc" : "#475569"}
              opacity={p.standing ? 1 : 0.25}
              stroke={p.standing ? "#ef4444" : "none"}
              strokeWidth="2"
            />
          </g>
        ))}

        {/* Bowler Ball Shadow & Ball */}
        <ellipse
          cx={ballPos ? ballPos.x + 2 : aimX + 2}
          cy={(ballPos ? ballPos.y : 336) + 5}
          rx="11"
          ry="5"
          fill="rgba(0,0,0,0.45)"
        />
        <circle
          cx={ballPos ? ballPos.x : aimX}
          cy={ballPos ? ballPos.y : 336}
          r="11"
          fill="#38bdf8"
          stroke="#0f172a"
          strokeWidth="2"
        />
      </svg>

      {game.done ? (
        <VictoryCallout className="rounded-2xl bg-black/35 border border-lime-300/30 p-5 text-center space-y-3">
          <Trophy className="mx-auto text-lime-300" size={38} />
          <div className="text-xl font-black text-white">Final Score: {game.totalScore}</div>
          <button
            onClick={restart}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5 cursor-pointer"
          >
            <RotateCcw size={16} /> Bowl Again
          </button>
        </VictoryCallout>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-black/25 rounded-2xl p-4 border border-white/10">
          <label className="text-xs font-bold text-slate-300 space-y-1">
            <div>Aim Position ({aimX})</div>
            <input
              type="range"
              min={-50}
              max={50}
              value={aimX}
              onChange={(e) => setAimX(Number(e.target.value))}
              className="w-full accent-lime-300"
            />
          </label>
          <label className="text-xs font-bold text-slate-300 space-y-1">
            <div>Hook Spin ({spin.toFixed(1)})</div>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.1}
              value={spin}
              onChange={(e) => setSpin(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </label>
          <label className="text-xs font-bold text-slate-300 space-y-1">
            <div>Speed ({Math.round(power * 100)}%)</div>
            <input
              type="range"
              min={0.5}
              max={1}
              step={0.05}
              value={power}
              onChange={(e) => setPower(Number(e.target.value))}
              className="w-full accent-violet-400"
            />
          </label>
          <button
            type="button"
            disabled={isRolling}
            onClick={handleRoll}
            className="sm:col-span-3 rounded-xl bg-lime-300 text-black font-black py-3 hover:bg-lime-200 disabled:opacity-60 transition-transform active:scale-[0.99] cursor-pointer"
          >
            {isRolling ? "Rolling..." : `Roll Ball — Frame ${game.currentFrame + 1}`}
          </button>
        </div>
      )}

      <GamePop key={game.lastCall}>
        <p role="status" className="text-center text-sm font-bold text-lime-300">
          {game.lastCall} · Total:{" "}
          <ScorePulse value={game.totalScore}>{game.totalScore}</ScorePulse>
        </p>
      </GamePop>
    </div>
  );
}
