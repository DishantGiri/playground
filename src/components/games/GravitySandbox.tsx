"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import {
  createGravityPreset,
  GS_H,
  GS_W,
  stepGravityBodies,
  type GravityBody,
  type GravityPreset,
} from "@/lib/games/gravitySandbox";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { getShadowBlurScale } from "@/lib/performanceMode";
import { sound } from "@/lib/audio";

const ORBIT_COLORS = ["#38BDF8", "#BEF43E", "#A78BFA", "#FB7185", "#FBBF24"];

export function GravitySandbox({ activitySlug = "gravity-sandbox" }: { activitySlug?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bodiesRef = useRef<GravityBody[]>(createGravityPreset("solar"));
  const dragRef = useRef<{ active: boolean; x0: number; y0: number; x1: number; y1: number }>({
    active: false,
    x0: 0,
    y0: 0,
    x1: 0,
    y1: 0,
  });

  const [preset, setPreset] = useState<GravityPreset["id"]>("solar");
  const [paused, setPaused] = useState(false);
  const [spawnMass, setSpawnMass] = useState(8);
  const [orbitTimer, setOrbitTimer] = useState(0);
  const [missionCleared, setMissionCleared] = useState(false);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));

  const nextIdRef = useRef(10);

  function loadPreset(next: GravityPreset["id"]) {
    sound.playClick();
    setPreset(next);
    bodiesRef.current = createGravityPreset(next);
    setOrbitTimer(0);
    setMissionCleared(false);
    setPaused(false);
    if (next === "mission") setRunId(createRunResultId(activitySlug));
  }

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();
    let missionSec = 0;
    let lastWholeSec = -1;
    let cleared = false;

    function tick(now: number) {
      if (document.hidden) {
        prev = now;
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.03, Math.max(0.001, (now - prev) / 1000));
      prev = now;

      if (!paused) {
        bodiesRef.current = stepGravityBodies(bodiesRef.current, dt);
        if (preset === "mission" && !cleared) {
          const satellites = bodiesRef.current.filter((b) => !b.fixed);
          if (satellites.length > 0) {
            missionSec += dt;
            const whole = Math.floor(missionSec);
            if (whole !== lastWholeSec) {
              lastWholeSec = whole;
              setOrbitTimer(whole);
            }
            if (missionSec >= 20) {
              cleared = true;
              setMissionCleared(true);
              sound.playSuccess();
              void submitGameResultOnce({
                activitySlug,
                resultId: runId,
                score: 200 + satellites.length * 50,
              });
            }
          } else if (missionSec > 0) {
            missionSec = 0;
            setOrbitTimer(0);
          }
        }
      }

      draw();
      raf = requestAnimationFrame(tick);
    }

    function draw() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const c = canvas.getContext("2d");
      if (!c) return;

      c.fillStyle = "#060914";
      c.fillRect(0, 0, GS_W, GS_H);

      // Stars backdrop
      c.fillStyle = "#ffffff55";
      for (let i = 0; i < 40; i++) {
        c.fillRect((i * 137) % GS_W, (i * 89) % GS_H, 1.5, 1.5);
      }

      // Trails & bodies
      for (const b of bodiesRef.current) {
        if (b.trail.length > 1) {
          c.strokeStyle = `${b.color}66`;
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(b.trail[0].x, b.trail[0].y);
          for (const pt of b.trail) c.lineTo(pt.x, pt.y);
          c.stroke();
        }
        const blurScale = getShadowBlurScale();
        c.shadowColor = b.color;
        c.shadowBlur = (b.mass > 100 ? 22 : 10) * blurScale;
        c.fillStyle = b.color;
        c.beginPath();
        c.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;
      }

      // Slingshot launch vector
      if (dragRef.current.active) {
        c.strokeStyle = "#bef43e";
        c.lineWidth = 2;
        c.setLineDash([4, 4]);
        c.beginPath();
        c.moveTo(dragRef.current.x0, dragRef.current.y0);
        c.lineTo(dragRef.current.x1, dragRef.current.y1);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#bef43e";
        c.beginPath();
        c.arc(dragRef.current.x0, dragRef.current.y0, 6, 0, Math.PI * 2);
        c.fill();
      }
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, preset, activitySlug, runId]);

  function toCanvas(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * GS_W,
      y: ((e.clientY - rect.top) / rect.height) * GS_H,
    };
  }

  function handleDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const pt = toCanvas(e);
    dragRef.current = { active: true, x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
  }

  function handleMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragRef.current.active) return;
    const pt = toCanvas(e);
    dragRef.current.x1 = pt.x;
    dragRef.current.y1 = pt.y;
  }

  function handleUp() {
    if (!dragRef.current.active) return;
    const { x0, y0, x1, y1 } = dragRef.current;
    dragRef.current.active = false;
    const vx = (x1 - x0) * 1.45;
    const vy = (y1 - y0) * 1.45;
    const id = nextIdRef.current++;
    sound.playClick();
    bodiesRef.current = [
      ...bodiesRef.current,
      {
        id,
        x: x0,
        y: y0,
        vx,
        vy,
        mass: spawnMass,
        radius: Math.max(6, Math.min(16, 4 + Math.sqrt(spawnMass))),
        color: ORBIT_COLORS[id % ORBIT_COLORS.length],
        trail: [],
      },
    ];
  }

  return (
    <div className="w-full min-h-full mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
        <div className="flex gap-2">
          {(["solar", "binary", "mission"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => loadPreset(id)}
              className={`px-3 py-1.5 rounded-lg border ${
                preset === id
                  ? "border-lime-300 bg-lime-300/15 text-lime-300"
                  : "border-white/10 bg-black/30 text-slate-300"
              }`}
            >
              {id === "solar" ? "Solar Waltz" : id === "binary" ? "Binary Suns" : "20s Orbit Mission"}
            </button>
          ))}
        </div>
        {preset === "mission" && (
          <span className="text-lime-300">
            {missionCleared ? "MISSION CLEARED!" : `Stable Orbit: ${orbitTimer.toFixed(1)}s / 20s`}
          </span>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={GS_W}
        height={GS_H}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        className="w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-155px)] aspect-[16/10] mx-auto block rounded-2xl border border-white/15 cursor-crosshair touch-none"
      />

      <div className="flex flex-wrap items-center gap-4 bg-black/25 rounded-2xl p-3.5 border border-white/10">
        <span className="text-xs text-slate-300 flex items-center gap-1">
          <Sparkles size={14} className="text-lime-300" /> Drag & release anywhere on canvas to slingshot a planet!
        </span>
        <label className="text-xs font-bold text-slate-300 flex items-center gap-2 ml-auto">
          Mass: {spawnMass}
          <input
            type="range"
            min={4}
            max={40}
            value={spawnMass}
            onChange={(e) => setSpawnMass(Number(e.target.value))}
            className="accent-lime-300"
          />
        </label>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-bold text-white inline-flex items-center gap-1"
        >
          {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          onClick={() => loadPreset(preset)}
          className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1"
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>
    </div>
  );
}
