"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, RotateCcw, Trophy } from "lucide-react";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

interface Racer {
  id: number;
  name: string;
  lane: number;
  pos: number;
  speed: number;
  lap: number;
  color: string;
  finishedRank: number | null;
}

const BOOST_PADS = [
  { lane: 0, pos: 240 },
  { lane: 2, pos: 460 },
  { lane: 1, pos: 710 },
  { lane: 3, pos: 870 },
];

export function SoloAlienRacing({ activitySlug = "alien-racing" }: { activitySlug?: string }) {
  const [raceKey, setRaceKey] = useState(1);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));
  const [hud, setHud] = useState({ lap: 1, boost: 100, elapsed: 0, place: 1, finished: false, score: 0 });
  const playerLaneRef = useRef(1);
  const boostFuelRef = useRef(100);
  const nitroTimerRef = useRef(0);

  useEffect(() => {
    const racers: Racer[] = [
      { id: 0, name: "You", lane: 1, pos: 0, speed: 175, lap: 1, color: "#BEF43E", finishedRank: null },
      { id: 1, name: "Zorg", lane: 0, pos: 0, speed: 168, lap: 1, color: "#38BDF8", finishedRank: null },
      { id: 2, name: "Nova", lane: 2, pos: 0, speed: 174, lap: 1, color: "#A78BFA", finishedRank: null },
      { id: 3, name: "Kip", lane: 3, pos: 0, speed: 163, lap: 1, color: "#FB7185", finishedRank: null },
    ];
    let finishedCount = 0;
    let raf = 0;
    let prev = performance.now();
    const startMs = prev;
    let submitted = false;
    let lastHudKey = "";

    const canvas = document.getElementById("solo-race-canvas") as HTMLCanvasElement | null;

    function tick(now: number) {
      if (document.hidden) {
        prev = now;
        if (!submitted) raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.04, Math.max(0.001, (now - prev) / 1000));
      prev = now;

      boostFuelRef.current = Math.min(100, boostFuelRef.current + dt * 12);
      if (nitroTimerRef.current > 0) nitroTimerRef.current = Math.max(0, nitroTimerRef.current - dt);

      for (const r of racers) {
        if (r.finishedRank !== null) continue;
        if (r.id === 0) {
          r.lane = playerLaneRef.current;
          r.speed = nitroTimerRef.current > 0 ? 315 : 190;
        } else {
          r.speed = 166 + r.id * 4 + Math.sin(now * 0.002 + r.id) * 18;
        }
        for (const pad of BOOST_PADS) {
          if (r.lane === pad.lane && Math.abs(r.pos - pad.pos) < 16) {
            r.speed = Math.max(r.speed, 285);
          }
        }
        r.pos += r.speed * dt;
        if (r.pos >= 1000) {
          r.pos -= 1000;
          if (r.lap >= 3) {
            finishedCount += 1;
            r.finishedRank = finishedCount;
          } else {
            r.lap += 1;
          }
        }
      }

      const me = racers[0];
      const standing = [...racers].sort(
        (a, b) =>
          (a.finishedRank ?? 99) - (b.finishedRank ?? 99) ||
          b.lap * 1000 + b.pos - (a.lap * 1000 + a.pos)
      );
      const place = standing.findIndex((r) => r.id === 0) + 1;
      const elapsed = (now - startMs) / 1000;

      if (me.finishedRank !== null && !submitted) {
        submitted = true;
        const pts = (5 - me.finishedRank) * 250 + Math.max(0, Math.round(200 - elapsed * 5));
        sound.playSuccess();
        setHud({ lap: 3, boost: Math.round(boostFuelRef.current), elapsed, place, finished: true, score: pts });
        void submitGameResultOnce({
          activitySlug,
          resultId: runId,
          score: pts,
          timeMs: Math.round(elapsed * 1000),
        });
      } else {
        const qBoost = Math.round(boostFuelRef.current / 5) * 5;
        const qElapsed = Math.floor(elapsed);
        const key = `${me.lap}-${qBoost}-${qElapsed}-${place}`;
        if (key !== lastHudKey) {
          lastHudKey = key;
          setHud({
            lap: me.lap,
            boost: qBoost,
            elapsed: qElapsed,
            place,
            finished: false,
            score: 0,
          });
        }
      }

      if (canvas) {
        const c = canvas.getContext("2d");
        if (c) {
          c.fillStyle = "#090e1a";
          c.fillRect(0, 0, 620, 220);
          for (let lane = 0; lane < 4; lane++) {
            c.fillStyle = lane % 2 === 0 ? "#121b2e" : "#0e1626";
            c.fillRect(10, 20 + lane * 46, 600, 40);
          }
          // Finish checkered line
          c.fillStyle = "#f8fafc";
          c.fillRect(584, 20, 6, 180);

          for (const pad of BOOST_PADS) {
            c.fillStyle = "#38bdf8";
            c.fillRect(20 + (pad.pos / 1000) * 560, 28 + pad.lane * 46, 24, 24);
          }

          for (const r of racers) {
            const x = 20 + (r.pos / 1000) * 560;
            const y = 40 + r.lane * 46;
            c.fillStyle = r.color;
            c.beginPath();
            c.roundRect(x - 15, y - 10, 30, 20, 6);
            c.fill();
            c.fillStyle = "#090d16";
            c.font = "bold 10px sans-serif";
            c.textAlign = "center";
            c.fillText(r.name, x, y + 3);
          }
        }
      }

      if (!submitted) raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [raceKey, activitySlug, runId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        playerLaneRef.current = Math.max(0, playerLaneRef.current - 1);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        playerLaneRef.current = Math.min(3, playerLaneRef.current + 1);
      } else if (e.code === "Space") {
        e.preventDefault();
        if (boostFuelRef.current >= 25) {
          boostFuelRef.current -= 25;
          nitroTimerRef.current = 0.85;
          sound.playClick();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function restart() {
    playerLaneRef.current = 1;
    boostFuelRef.current = 100;
    nitroTimerRef.current = 0;
    setRunId(createRunResultId(activitySlug));
    setRaceKey((k) => k + 1);
  }

  return (
    <div className="w-full min-h-full mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
        <span>Lap {hud.lap} / 3</span>
        <span className="text-lime-300">Position: #{hud.place} / 4</span>
        <span>Time: {hud.elapsed.toFixed(1)}s</span>
      </div>

      <canvas id="solo-race-canvas" width={620} height={220} className="w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-170px)] mx-auto block rounded-2xl border border-white/15" />

      {hud.finished ? (
        <div className="rounded-2xl bg-black/35 border border-lime-300/30 p-5 text-center space-y-3">
          <Trophy className="mx-auto text-lime-300" size={38} />
          <div className="text-xl font-black text-white">
            Finished #{hud.place} in {hud.elapsed.toFixed(1)}s · {hud.score} pts
          </div>
          <button
            onClick={restart}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5"
          >
            <RotateCcw size={16} /> Race Again
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              playerLaneRef.current = Math.max(0, playerLaneRef.current - 1);
            }}
            className="px-4 py-2.5 rounded-xl bg-white/10 font-bold text-white"
          >
            Lane ↑
          </button>
          <button
            type="button"
            onClick={() => {
              playerLaneRef.current = Math.min(3, playerLaneRef.current + 1);
            }}
            className="px-4 py-2.5 rounded-xl bg-white/10 font-bold text-white"
          >
            Lane ↓
          </button>
          <button
            type="button"
            onClick={() => {
              if (boostFuelRef.current >= 25) {
                boostFuelRef.current -= 25;
                nitroTimerRef.current = 0.85;
                sound.playClick();
              }
            }}
            className="px-5 py-2.5 rounded-xl bg-lime-300 text-black font-black inline-flex items-center gap-1.5"
          >
            <Flame size={16} /> Nitro Boost ({hud.boost}%)
          </button>
        </div>
      )}
    </div>
  );
}
