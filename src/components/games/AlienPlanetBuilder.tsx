"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Save, Sparkles } from "lucide-react";
import { sound } from "@/lib/audio";
import {
  evaluatePlanet,
  PLANET_GRID_SIZE,
  PLANET_TILES,
  type PlanetTileType,
} from "@/lib/games/alienPlanet";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BUILDABLE_TOOLS: PlanetTileType[] = ["atmo", "ocean", "flora", "crystal", "dome", "empty"];
const SAVE_KEY = "bored.planet_builder.save.v1";

function createBlankPlanet(): PlanetTileType[] {
  return Array.from({ length: PLANET_GRID_SIZE * PLANET_GRID_SIZE }, () => "empty" as PlanetTileType);
}

export function AlienPlanetBuilder({
  activitySlug = "alien-planet-builder",
}: {
  activitySlug?: string;
}) {
  const [grid, setGrid] = useState<PlanetTileType[]>(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(SAVE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 25) return parsed as PlanetTileType[];
      }
    } catch {}
    const initial = createBlankPlanet();
    initial[12] = "atmo";
    return initial;
  });

  const [selectedTool, setSelectedTool] = useState<PlanetTileType>("ocean");
  const [saveNote, setSaveNote] = useState<string>("");
  const runIdRef = useRef<string>(createRunResultId(activitySlug));
  const bestSubmittedRef = useRef<number>(0);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const metrics = useMemo(() => evaluatePlanet(grid), [grid]);

  const handlePlaceTile = (idx: number) => {
    sound.playClick();
    const next = [...grid];
    next[idx] = selectedTool;
    setGrid(next);

    const nextMetrics = evaluatePlanet(next);
    if (nextMetrics.habitabilityScore >= 85 && bestSubmittedRef.current < 85) {
      bestSubmittedRef.current = nextMetrics.habitabilityScore;
      sound.playWin();
      void submitGameResultOnce({
        resultId: runIdRef.current,
        activitySlug,
        score: nextMetrics.habitabilityScore,
        moves: next.filter((t) => t !== "empty").length,
      });
    }
  };

  const handleSavePlanet = () => {
    sound.playSuccess();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(grid));
      setSaveNote("Planet blueprint saved locally.");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => setSaveNote(""), 2400);
    } catch {}
  };

  const handleReset = () => {
    sound.playClick();
    runIdRef.current = createRunResultId(activitySlug);
    bestSubmittedRef.current = 0;
    const fresh = createBlankPlanet();
    fresh[12] = "atmo";
    setGrid(fresh);
  };

  const meterRows = [
    { label: "Oxygen", val: metrics.oxygen, color: "#38BDF8" },
    { label: "Energy", val: metrics.energy, color: "#FBBF24" },
    { label: "Biosphere", val: metrics.life, color: "#22C55E" },
    { label: "Tech", val: metrics.tech, color: "#A78BFA" },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start select-none">
      {/* Left: Circular Planet Terraform Grid */}
      <div className="lg:col-span-7 rounded-3xl border border-[#2C334B] bg-[#131726] p-5 flex flex-col items-center gap-4">
        <div className="w-full flex items-center justify-between text-xs">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#94A3B8]">
              Classification
            </span>
            <h2 className="font-display text-base sm:text-lg font-black text-[#BEF43E]">
              {metrics.tierName}
            </h2>
          </div>

          <div className="text-right">
            <span className="font-mono text-[10px] uppercase text-[#94A3B8] block">
              Synergies · Score
            </span>
            <span className="font-mono text-sm font-black text-white">
              +{metrics.synergies} Links · {metrics.habitabilityScore} PTS
            </span>
          </div>
        </div>

        {/* 5x5 Planet Sector Grid */}
        <div className="w-full max-w-[min(100%,calc(var(--play-height,calc(100dvh-100px))-215px),540px)] aspect-square rounded-full border-2 border-[#38BDF8]/40 bg-[radial-gradient(circle_at_center,#17253B_0%,#080C17_85%)] p-5 sm:p-7 flex items-center justify-center shadow-[0_0_50px_rgba(56,189,248,0.12)]">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 w-full h-full">
            {grid.map((cellType, idx) => {
              const spec = PLANET_TILES[cellType];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePlaceTile(idx)}
                  aria-label={`Sector ${idx + 1}: ${spec.label}`}
                  className="rounded-xl border border-white/15 flex flex-col items-center justify-center p-1 transition-transform hover:scale-105 cursor-pointer"
                  style={{
                    backgroundColor:
                      cellType === "empty" ? "rgba(255,255,255,0.04)" : `${spec.color}2e`,
                    borderColor: cellType === "empty" ? "rgba(255,255,255,0.1)" : spec.color,
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full"
                    style={{ backgroundColor: spec.color }}
                  />
                  <span className="mt-1 text-[8px] sm:text-[9px] font-mono font-bold text-white truncate max-w-full">
                    {cellType === "empty" ? "·" : spec.label.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-[#94A3B8] text-center">
          Place Bio Forests next to Liquid Basins, and Colony Domes next to Solar Crystals for synergy boosts.
        </p>
      </div>

      {/* Right: Terraforming Tools & Biosphere Meters */}
      <div className="lg:col-span-5 rounded-3xl border border-[#2C334B] bg-[#131726] p-5 space-y-4">
        <div className="space-y-2.5">
          {meterRows.map((m) => (
            <div key={m.label} className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-[#CBD5E1]">{m.label}</span>
                <span className="font-bold text-white">{m.val}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#090C14] overflow-hidden">
                <div
                  className="h-full transition-[width] duration-300 rounded-full"
                  style={{ width: `${m.val}%`, backgroundColor: m.color }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-white/10 space-y-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
            Select Module Brush
          </span>
          <div className="grid grid-cols-2 gap-2">
            {BUILDABLE_TOOLS.map((type) => {
              const t = PLANET_TILES[type];
              const active = selectedTool === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedTool(type);
                  }}
                  className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#BEF43E] bg-[#BEF43E]/15"
                      : "border-white/10 bg-[#1A2033] hover:border-white/30"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: t.color }}
                    />
                    <span className="font-display text-xs font-extrabold text-white">
                      {t.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-[#94A3B8] leading-snug">{t.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={handleSavePlanet}
            className="flex-1 min-h-[40px] rounded-xl bg-[#BEF43E] hover:bg-[#D0FC65] text-[#090B10] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save World</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#1A2033] border border-white/10 text-[#CBD5E1] hover:text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {saveNote && (
          <p className="text-center font-mono text-[11px] text-[#BEF43E] flex items-center justify-center gap-1">
            <Sparkles className="w-3 h-3" /> {saveNote}
          </p>
        )}
      </div>
    </div>
  );
}
