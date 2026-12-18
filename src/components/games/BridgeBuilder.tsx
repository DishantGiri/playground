"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Trash2, Trophy } from "lucide-react";
import {
  BEAM_COST,
  beamSpentCost,
  evaluateBridge,
  getBridgeLevel,
  type BeamMaterial,
  type BridgeBeam,
} from "@/lib/games/bridgeBuilder";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

export function BridgeBuilder({ activitySlug = "bridge-builder" }: { activitySlug?: string }) {
  const [lvlIdx, setLvlIdx] = useState(0);
  const [material, setMaterial] = useState<BeamMaterial>("wood");
  const [beams, setBeams] = useState<BridgeBeam[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [truckX, setTruckX] = useState(60);
  const [truckDropY, setTruckDropY] = useState(0);
  const [statusMsg, setStatusMsg] = useState("Click two nodes to build beams. Connect L0→R0 + trusses!");
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));
  const nextLvlTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (nextLvlTimerRef.current) clearTimeout(nextLvlTimerRef.current);
    };
  }, []);

  const level = getBridgeLevel(lvlIdx);
  const spent = beamSpentCost(beams);
  const remaining = level.budget - spent;

  function clickNode(nodeId: string) {
    if (testing || done) return;
    if (!selectedNode) {
      setSelectedNode(nodeId);
      return;
    }
    if (selectedNode === nodeId) {
      setSelectedNode(null);
      return;
    }

    const existsIdx = beams.findIndex(
      (b) => (b.a === selectedNode && b.b === nodeId) || (b.a === nodeId && b.b === selectedNode)
    );
    if (existsIdx !== -1) {
      sound.playClick();
      setBeams((prev) => prev.filter((_, i) => i !== existsIdx));
      setSelectedNode(null);
      return;
    }

    const nA = level.nodes.find((n) => n.id === selectedNode)!;
    const nB = level.nodes.find((n) => n.id === nodeId)!;
    const dist = Math.hypot(nA.x - nB.x, nA.y - nB.y);
    if (dist > 165) {
      sound.playError();
      setStatusMsg("Span too long for a single beam! Pick closer nodes.");
      setSelectedNode(null);
      return;
    }

    if (spent + BEAM_COST[material] > level.budget) {
      sound.playError();
      setStatusMsg("Over budget! Remove a beam or switch to wood.");
      setSelectedNode(null);
      return;
    }

    sound.playClick();
    setBeams((prev) => [
      ...prev,
      {
        id: `${selectedNode}-${nodeId}`,
        a: selectedNode,
        b: nodeId,
        material,
        deck: Math.abs(nA.y - level.deckY) <= 4 && Math.abs(nB.y - level.deckY) <= 4,
        stress: 0,
        broken: false,
      },
    ]);
    setSelectedNode(null);
  }

  useEffect(() => {
    if (!testing) return;
    const evalRes = evaluateBridge(level, beams);
    let x = 60;
    let drop = 0;
    let raf = 0;
    let prev = 0;

    function step(now: number) {
      if (!prev) prev = now;
      const dt = Math.min(0.04, (now - prev) / 1000);
      prev = now;

      if (!evalRes.passable && evalRes.failX !== null && x >= evalRes.failX) {
        drop += 220 * dt;
        setTruckDropY(drop);
        if (drop > 110) {
          sound.playError();
          setBeams(evalRes.updatedBeams);
          setStatusMsg(evalRes.reason);
          setTesting(false);
          return;
        }
      } else {
        x += 135 * dt;
        setTruckX(x);
      }

      if (x >= 530) {
        sound.playSuccess();
        const levelPts = 300 + Math.max(0, Math.round(remaining / 4));
        const nextScore = score + levelPts;
        setScore(nextScore);
        setBeams(evalRes.updatedBeams);
        setTesting(false);
        setStatusMsg(`${level.title} cleared (+${levelPts})! Loading endless span #${lvlIdx + 2}...`);
        if (nextLvlTimerRef.current) clearTimeout(nextLvlTimerRef.current);
        nextLvlTimerRef.current = setTimeout(() => {
          setLvlIdx((i) => i + 1);
          setBeams([]);
          setTruckX(60);
          setTruckDropY(0);
          setSelectedNode(null);
        }, 900);
        return;
      }

      raf = requestAnimationFrame(step);
    }

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [testing, level, beams, remaining, score, lvlIdx, activitySlug, runId]);

  function startTest() {
    if (testing || done) return;
    setTruckX(60);
    setTruckDropY(0);
    setStatusMsg("Testing cargo load...");
    setTesting(true);
  }

  function resetAll() {
    if (nextLvlTimerRef.current) {
      clearTimeout(nextLvlTimerRef.current);
      nextLvlTimerRef.current = null;
    }
    setLvlIdx(0);
    setBeams([]);
    setSelectedNode(null);
    setTesting(false);
    setTruckX(60);
    setTruckDropY(0);
    setScore(0);
    setDone(false);
    setRunId(createRunResultId(activitySlug));
    setStatusMsg("Click two nodes to build beams. Connect L0→R0 + trusses!");
  }

  return (
    <div className="w-full min-h-full mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
        <span>
          Span {lvlIdx + 1} (∞ Endless): {level.title}
        </span>
        <span className={remaining < 300 ? "text-amber-300" : "text-sky-300"}>
          Budget Left: ${remaining} / ${level.budget}
        </span>
        <span className="text-lime-300">Score: {score}</span>
      </div>

      <svg
        viewBox="0 0 600 340"
        className="w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-175px)] mx-auto block rounded-2xl border border-white/15 bg-gradient-to-b from-[#0b1326] to-[#13223b]"
      >
        {/* River water */}
        <rect x={level.gapStartX} y="275" width={level.gapEndX - level.gapStartX} height="65" fill="#0369a1" opacity="0.7" />
        {/* Left & Right Canyon Banks */}
        <rect x="0" y={level.deckY} width={level.gapStartX} height="120" fill="#1e293b" />
        <rect x="0" y={level.deckY} width={level.gapStartX} height="8" fill="#475569" />
        <rect x={level.gapEndX} y={level.deckY} width={600 - level.gapEndX} height="120" fill="#1e293b" />
        <rect x={level.gapEndX} y={level.deckY} width={600 - level.gapEndX} height="8" fill="#475569" />

        {/* Beams */}
        {beams.map((b) => {
          const nA = level.nodes.find((n) => n.id === b.a)!;
          const nB = level.nodes.find((n) => n.id === b.b)!;
          const color = b.broken
            ? "#f43f5e"
            : b.material === "steel"
              ? "#38bdf8"
              : "#d97706";
          return (
            <line
              key={b.id}
              x1={nA.x}
              y1={nA.y}
              x2={nB.x}
              y2={nB.y}
              stroke={color}
              strokeWidth={b.material === "steel" ? 7 : 5}
              strokeLinecap="round"
              strokeDasharray={b.broken ? "6 6" : undefined}
            />
          );
        })}

        {/* Joint Nodes */}
        {level.nodes.map((n) => {
          const active = selectedNode === n.id;
          return (
            <g
              key={n.id}
              transform={`translate(${n.x}, ${n.y})`}
              onClick={() => clickNode(n.id)}
              className="cursor-pointer"
            >
              <circle r="13" fill="transparent" />
              <circle
                r={active ? 9 : 7}
                fill={active ? "#bef43e" : n.anchor ? "#fb7185" : "#e2e8f0"}
                stroke="#0f172a"
                strokeWidth="2.5"
              />
            </g>
          );
        })}

        {/* Test Cargo Truck */}
        <g transform={`translate(${truckX}, ${level.deckY - 22 + truckDropY})`}>
          <rect x="-24" y="0" width="48" height="16" rx="4" fill="#bef43e" />
          <rect x="6" y="-8" width="16" height="10" rx="2" fill="#38bdf8" />
          <circle cx="-14" cy="18" r="5" fill="#0f172a" />
          <circle cx="14" cy="18" r="5" fill="#0f172a" />
        </g>
      </svg>

      {done ? (
        <div className="rounded-2xl bg-black/35 border border-lime-300/30 p-5 text-center space-y-3">
          <Trophy className="mx-auto text-lime-300" size={38} />
          <div className="text-xl font-black text-white">Master Engineer! {score} pts</div>
          <button
            onClick={resetAll}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5"
          >
            <RotateCcw size={16} /> Build Again
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={testing}
            onClick={() => setMaterial("wood")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
              material === "wood"
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-white/10 bg-black/30 text-slate-300"
            }`}
          >
            Wood Beam ($120)
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={() => setMaterial("steel")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
              material === "steel"
                ? "border-sky-400 bg-sky-500/20 text-sky-200"
                : "border-white/10 bg-black/30 text-slate-300"
            }`}
          >
            Steel Truss ($240)
          </button>
          <button
            type="button"
            disabled={testing || beams.length === 0}
            onClick={() => setBeams([])}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-white/5 text-slate-300 hover:bg-white/10 inline-flex items-center gap-1"
          >
            <Trash2 size={14} /> Clear
          </button>
          <button
            type="button"
            disabled={testing || score === 0}
            onClick={() => {
              setDone(true);
              void submitGameResultOnce({ activitySlug, resultId: runId, score });
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 text-lime-300 hover:bg-white/15 disabled:opacity-40"
          >
            Finish & Save
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={startTest}
            className="ml-auto rounded-xl bg-lime-300 text-black font-black px-5 py-2.5 text-sm inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Play size={15} /> Test Crossing
          </button>
        </div>
      )}

      <p role="status" className="text-center text-sm font-semibold text-lime-300">
        {statusMsg}
      </p>
    </div>
  );
}
