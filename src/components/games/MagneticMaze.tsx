"use client";

import React, { useEffect, useRef, useState } from "react";
import { Magnet, RotateCcw, Trophy } from "lucide-react";
import {
  createMarbleForLevel,
  getMazeLevel,
  MAZE_H,
  MAZE_W,
  stepMagneticMarble,
  type MarbleState,
} from "@/lib/games/magneticMaze";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { getShadowBlurScale } from "@/lib/performanceMode";
import { sound } from "@/lib/audio";

export function MagneticMaze({ activitySlug = "magnetic-maze" }: { activitySlug?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lvlIdx, setLvlIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [polarity, setPolarity] = useState<"attract" | "repel">("attract");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [falls, setFalls] = useState(0);
  const [done, setDone] = useState(false);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));

  const marbleRef = useRef<MarbleState>(createMarbleForLevel(getMazeLevel(0)));
  const startMsRef = useRef<number>(0);
  const polarityRef = useRef<"attract" | "repel">(polarity);

  useEffect(() => {
    if (done) return;
    const lvl = getMazeLevel(lvlIdx);
    marbleRef.current = createMarbleForLevel(lvl);
    marbleRef.current.polarity = polarityRef.current;
    if (lvlIdx === 0) startMsRef.current = performance.now();

    let raf = 0;
    let prev = performance.now();
    let lastWholeSec = -1;

    function frame(now: number) {
      if (document.hidden) {
        prev = now;
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.035, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const m = marbleRef.current;
      const res = stepMagneticMarble(m, lvl, dt);

      const elapsed = (now - startMsRef.current) / 1000;
      const wholeSec = Math.floor(elapsed);
      if (wholeSec !== lastWholeSec) {
        lastWholeSec = wholeSec;
        setElapsedSec(wholeSec);
      }

      if (res === "hazard") {
        sound.playError();
        setFalls((f) => f + 1);
      } else if (res === "goal") {
        sound.playSuccess();
        setScore((prevScore) => prevScore + 250);
        setLvlIdx((i) => i + 1);
        return;
      }

      draw();
      raf = requestAnimationFrame(frame);
    }

    function draw() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const c = canvas.getContext("2d");
      if (!c) return;
      const m = marbleRef.current;

      c.fillStyle = "#0b101d";
      c.fillRect(0, 0, MAZE_W, MAZE_H);

      // Grid lines
      c.strokeStyle = "#172033";
      c.lineWidth = 1;
      for (let x = 40; x < MAZE_W; x += 40) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, MAZE_H);
        c.stroke();
      }
      for (let y = 40; y < MAZE_H; y += 40) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(MAZE_W, y);
        c.stroke();
      }

      // Goal portal
      c.shadowColor = "#bef43e";
      c.shadowBlur = 16 * getShadowBlurScale();
      c.fillStyle = "#bef43e44";
      c.beginPath();
      c.arc(lvl.goal.x, lvl.goal.y, lvl.goal.r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#bef43e";
      c.lineWidth = 2.5;
      c.stroke();
      c.shadowBlur = 0;

      // Hazards
      for (const h of lvl.hazards) {
        c.fillStyle = "#be123c";
        c.beginPath();
        c.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#fda4af";
        c.lineWidth = 2;
        c.stroke();
      }

      // Walls
      for (const w of lvl.walls) {
        c.fillStyle = "#334155";
        c.beginPath();
        c.roundRect(w.x, w.y, w.w, w.h, 5);
        c.fill();
      }

      // Active Magnet field ring
      if (m.magnetActive) {
        c.strokeStyle = m.polarity === "attract" ? "#38bdf888" : "#fb718588";
        c.lineWidth = 2;
        c.setLineDash([4, 4]);
        c.beginPath();
        c.arc(m.magnetX, m.magnetY, 34, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = m.polarity === "attract" ? "#38bdf8" : "#fb7185";
        c.beginPath();
        c.arc(m.magnetX, m.magnetY, 7, 0, Math.PI * 2);
        c.fill();
      }

      // Steel Marble
      const grad = c.createRadialGradient(m.x - 4, m.y - 4, 2, m.x, m.y, 12);
      grad.addColorStop(0, "#f8fafc");
      grad.addColorStop(1, "#64748b");
      c.fillStyle = grad;
      c.beginPath();
      c.arc(m.x, m.y, 12, 0, Math.PI * 2);
      c.fill();
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [lvlIdx, done, activitySlug, runId]);

  // Keep marble polarity synced without resetting position
  useEffect(() => {
    polarityRef.current = polarity;
    marbleRef.current.polarity = polarity;
  }, [polarity]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "KeyR") {
        e.preventDefault();
        setPolarity((p) => (p === "attract" ? "repel" : "attract"));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function updatePointer(e: React.PointerEvent<HTMLCanvasElement>, active?: boolean) {
    const rect = canvasRef.current!.getBoundingClientRect();
    marbleRef.current.magnetX = ((e.clientX - rect.left) / rect.width) * MAZE_W;
    marbleRef.current.magnetY = ((e.clientY - rect.top) / rect.height) * MAZE_H;
    if (active !== undefined) marbleRef.current.magnetActive = active;
  }

  function restart() {
    setLvlIdx(0);
    setScore(0);
    setFalls(0);
    setElapsedSec(0);
    setDone(false);
    setRunId(createRunResultId(activitySlug));
    startMsRef.current = performance.now();
  }

  function finishAndSave() {
    const finalScore = Math.max(score, lvlIdx * 250);
    setDone(true);
    void submitGameResultOnce({
      activitySlug,
      resultId: runId,
      score: finalScore,
      timeMs: Math.round(elapsedSec * 1000),
    });
  }

  return (
    <div className="w-full min-h-full mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
        <span>
          Maze {lvlIdx + 1} (∞ Endless): {getMazeLevel(lvlIdx).title}
        </span>
        <span className="text-lime-300">Score: {score}</span>
        <span>Time: {elapsedSec.toFixed(1)}s</span>
        <span className="text-rose-300">Falls: {falls}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={MAZE_W}
        height={MAZE_H}
        onPointerDown={(e) => updatePointer(e, true)}
        onPointerMove={(e) => updatePointer(e)}
        onPointerUp={(e) => updatePointer(e, false)}
        onPointerLeave={(e) => updatePointer(e, false)}
        className="w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-155px)] mx-auto block rounded-2xl border border-white/15 cursor-crosshair touch-none"
      />

      {done ? (
        <div className="rounded-2xl bg-black/35 border border-lime-300/30 p-5 text-center space-y-3">
          <Trophy className="mx-auto text-lime-300" size={38} />
          <div className="text-xl font-black text-white">
            Cleared {lvlIdx} Mazes ({score} pts) in {elapsedSec.toFixed(1)}s!
          </div>
          <button
            onClick={restart}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5"
          >
            <RotateCcw size={16} /> Play Again
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">Hold & drag magnet near the steel marble to pull or push it!</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={score === 0}
              onClick={finishAndSave}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 text-lime-300 hover:bg-white/15 disabled:opacity-40"
            >
              Finish & Save
            </button>
            <button
              type="button"
              onClick={() => setPolarity((p) => (p === "attract" ? "repel" : "attract"))}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
                polarity === "attract"
                  ? "border-sky-400 bg-sky-500/20 text-sky-200"
                  : "border-rose-400 bg-rose-500/20 text-rose-200"
              }`}
            >
              <Magnet size={15} /> Polarity: {polarity === "attract" ? "ATTRACT (+)" : "REPEL (-)"} (Space)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
