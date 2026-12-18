"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import {
  BF_H,
  BF_W,
  createBasketballState,
  launchBasketball,
  stepBasketball,
  type BasketballState,
} from "@/lib/games/basketballFlick";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

export function BasketballFlick({ activitySlug = "basketball-flick" }: { activitySlug?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<BasketballState>(createBasketballState(13));
  const dragRef = useRef<{ active: boolean; x0: number; y0: number; x1: number; y1: number }>({
    active: false,
    x0: 0,
    y0: 0,
    x1: 0,
    y1: 0,
  });

  const [angle, setAngle] = useState(50);
  const [power, setPower] = useState(66);
  const angleRef = useRef(angle);
  const powerRef = useRef(power);
  useEffect(() => {
    angleRef.current = angle;
    powerRef.current = power;
  }, [angle, power]);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));
  const [hud, setHud] = useState({
    shot: 1,
    maxShots: 10,
    score: 0,
    streak: 0,
    swishes: 0,
    wind: 0,
    lastOutcome: "Drag flick or Arrow keys + Space to shoot!",
    done: false,
  });

  function syncHud() {
    const s = stateRef.current;
    setHud({
      shot: s.shot,
      maxShots: s.maxShots,
      score: s.score,
      streak: s.streak,
      swishes: s.swishes,
      wind: s.wind,
      lastOutcome: s.lastOutcome,
      done: s.done,
    });
  }

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();
    let submitted = false;
    const t0 = prev;

    function tick(now: number) {
      if (document.hidden) {
        prev = now;
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.035, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const s = stateRef.current;
      const prevShot = s.shot;
      const prevScore = s.score;
      const wasDone = s.done;

      stepBasketball(s, dt, (now - t0) / 1000);

      if (s.shot !== prevShot || s.done !== wasDone) {
        if (s.score > prevScore) sound.playSuccess();
        else sound.playError();
        syncHud();
      }
      if (s.done && !submitted) {
        submitted = true;
        void submitGameResultOnce({ activitySlug, resultId: runId, score: s.score });
      }

      drawScene();
      raf = requestAnimationFrame(tick);
    }

    function drawScene() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const c = canvas.getContext("2d");
      if (!c) return;
      const s = stateRef.current;

      const grad = c.createLinearGradient(0, 0, 0, BF_H);
      grad.addColorStop(0, "#111633");
      grad.addColorStop(0.7, "#1e1b4b");
      grad.addColorStop(1, "#312e81");
      c.fillStyle = grad;
      c.fillRect(0, 0, BF_W, BF_H);

      // Court floor & moving depth shadow under ball
      const floorY = BF_H - 44;
      c.fillStyle = "#1f2937";
      c.fillRect(0, floorY, BF_W, 44);
      c.fillStyle = "#bef43e44";
      c.fillRect(0, floorY, BF_W, 3);

      const heightAboveFloor = Math.max(0, floorY - s.ballY);
      const shadowScale = Math.max(0.28, 1 - heightAboveFloor / (BF_H * 0.9));
      c.fillStyle = `rgba(0, 0, 0, ${(0.42 * shadowScale).toFixed(2)})`;
      c.beginPath();
      c.ellipse(s.ballX, floorY + 12, 18 * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
      c.fill();

      // Aim trajectory preview when ready
      if (!s.inFlight && !s.done) {
        const rad = (angleRef.current * Math.PI) / 180;
        const spd = 430 + powerRef.current * 5.2;
        const vx = Math.cos(rad) * spd;
        const vy = -Math.sin(rad) * spd;
        c.fillStyle = "rgba(190, 244, 62, 0.55)";
        for (let i = 1; i <= 7; i++) {
          const t = i * 0.055;
          const px = s.ballX + vx * t + 0.5 * s.wind * 0.45 * t * t;
          const py = s.ballY + vy * t + 0.5 * 640 * t * t;
          c.beginPath();
          c.arc(px, py, 3.2 - i * 0.25, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Drag line if flicking
      if (dragRef.current.active) {
        c.strokeStyle = "#bef43e";
        c.lineWidth = 2.5;
        c.setLineDash([5, 4]);
        c.beginPath();
        c.moveTo(dragRef.current.x0, dragRef.current.y0);
        c.lineTo(dragRef.current.x1, dragRef.current.y1);
        c.stroke();
        c.setLineDash([]);
      }

      // Backboard & pole
      c.fillStyle = "#475569";
      c.fillRect(s.hoopX + 34, s.hoopY - 20, 8, BF_H - (s.hoopY - 20) - 44);
      c.fillStyle = "#f8fafc";
      c.fillRect(s.hoopX + 28, s.hoopY - 58, 8, 66);

      // Net lines with subtle stretch on streak/flight close to hoop
      const nearHoop = Math.hypot(s.ballX - s.hoopX, s.ballY - (s.hoopY + 16)) < 36;
      const netSway = nearHoop && s.inFlight ? 6 : 0;
      c.strokeStyle = "#cbd5e1aa";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(s.hoopX - 22, s.hoopY);
      c.lineTo(s.hoopX - 13, s.hoopY + 34 + netSway);
      c.lineTo(s.hoopX + 13, s.hoopY + 34 + netSway);
      c.lineTo(s.hoopX + 22, s.hoopY);
      c.stroke();

      // Hoop rim
      c.strokeStyle = "#fb7185";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(s.hoopX - 24, s.hoopY);
      c.lineTo(s.hoopX + 24, s.hoopY);
      c.stroke();

      // Basketball with spinning seams
      const spinAngle = (s.ballX + s.ballY) * 0.04;
      c.save();
      c.translate(s.ballX, s.ballY);
      c.rotate(spinAngle);
      c.fillStyle = "#f97316";
      c.beginPath();
      c.arc(0, 0, 14, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#431407";
      c.lineWidth = 2;
      c.stroke();
      c.beginPath();
      c.moveTo(-13, 0);
      c.lineTo(13, 0);
      c.moveTo(0, -13);
      c.lineTo(0, 13);
      c.stroke();
      c.restore();
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activitySlug, runId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (stateRef.current.done) return;
      if (e.code === "ArrowUp") {
        e.preventDefault();
        setAngle((a) => Math.min(76, a + 2));
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setAngle((a) => Math.max(24, a - 2));
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        setPower((p) => Math.min(100, p + 3));
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        setPower((p) => Math.max(25, p - 3));
      } else if (e.code === "Space") {
        e.preventDefault();
        sound.playClick();
        launchBasketball(stateRef.current, angle, power);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [angle, power]);

  function toCanvas(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * BF_W,
      y: ((e.clientY - rect.top) / rect.height) * BF_H,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (stateRef.current.inFlight || stateRef.current.done) return;
    const p = toCanvas(e);
    dragRef.current = { active: true, x0: p.x, y0: p.y, x1: p.x, y1: p.y };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragRef.current.active) return;
    const p = toCanvas(e);
    dragRef.current.x1 = p.x;
    dragRef.current.y1 = p.y;
    const dx = Math.max(12, p.x - dragRef.current.x0);
    const dy = Math.max(10, dragRef.current.y0 - p.y);
    const deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    const pwr = Math.round(Math.min(100, Math.max(25, Math.hypot(dx, dy) * 0.55)));
    setAngle(Math.max(24, Math.min(76, deg)));
    setPower(pwr);
  }

  function handlePointerUp() {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    const dx = dragRef.current.x1 - dragRef.current.x0;
    const dy = dragRef.current.y0 - dragRef.current.y1;
    if (Math.hypot(dx, dy) > 18) {
      sound.playClick();
      launchBasketball(stateRef.current, angle, power);
    }
  }

  function restart() {
    stateRef.current = createBasketballState(Math.floor(Math.random() * 10000) + 1);
    setRunId(createRunResultId(activitySlug));
    syncHud();
  }

  return (
    <div className="w-full min-h-full mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
        <span>
          Shot {hud.shot} / {hud.maxShots}
        </span>
        <span>Wind: {hud.wind > 0 ? `+${Math.round(hud.wind)}→` : hud.wind < 0 ? `←${Math.abs(Math.round(hud.wind))}` : "Calm"}</span>
        <span className="text-amber-300">Streak: {hud.streak} · Swishes: {hud.swishes}</span>
        <span className="text-lime-300 text-sm">Score: {hud.score}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={BF_W}
        height={BF_H}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-165px)] aspect-[16/9] mx-auto block rounded-2xl border border-white/15 cursor-crosshair touch-none"
      />

      {hud.done ? (
        <div className="rounded-2xl bg-black/35 border border-lime-300/30 p-5 text-center space-y-3">
          <Trophy className="mx-auto text-lime-300" size={40} />
          <div className="text-xl font-black text-white">Final Score: {hud.score} pts</div>
          <p className="text-sm text-slate-300">Clean swishes: {hud.swishes} / 10</p>
          <button
            onClick={restart}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5"
          >
            <RotateCcw size={16} /> Play Again
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4 bg-black/25 rounded-2xl p-3.5 border border-white/10">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
            Angle {angle}°
            <input
              type="range"
              min={24}
              max={76}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="accent-lime-300"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
            Power {power}%
            <input
              type="range"
              min={25}
              max={100}
              value={power}
              onChange={(e) => setPower(Number(e.target.value))}
              className="accent-sky-400"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              launchBasketball(stateRef.current, angle, power);
            }}
            className="ml-auto rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5 text-sm"
          >
            Shoot (Space)
          </button>
        </div>
      )}

      <p role="status" className="text-center text-sm font-semibold text-lime-300">
        {hud.lastOutcome}
      </p>
    </div>
  );
}
