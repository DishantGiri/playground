"use client";

import React, { useState } from "react";
import { FlaskConical, RotateCcw, Sparkles } from "lucide-react";
import {
  LAB_INGREDIENTS,
  LAB_RECIPES,
  mixIngredients,
  type LabDiscovery,
} from "@/lib/games/alienLab";
import {
  GamePop,
  GameShake,
  ScorePulse,
} from "@/components/game/GameMotion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

export function AlienLab({ activitySlug = "alien-lab" }: { activitySlug?: string }) {
  const [slotA, setSlotA] = useState<string | null>(null);
  const [slotB, setSlotB] = useState<string | null>(null);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [latest, setLatest] = useState<LabDiscovery | null>(null);
  const [notice, setNotice] = useState("Pick 2 space ingredients to synthesize new formulas!");
  const [failShake, setFailShake] = useState(0);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));

  function pickIngredient(id: string) {
    sound.playClick();
    if (!slotA) setSlotA(id);
    else if (!slotB) setSlotB(id);
    else {
      setSlotA(id);
      setSlotB(null);
    }
  }

  function handleMix() {
    if (!slotA || !slotB) return;
    const match = mixIngredients(slotA, slotB);
    if (!match) {
      sound.playError();
      setLatest(null);
      setFailShake((c) => c + 1);
      setNotice("No reaction! Try another cosmic pairing.");
      setSlotA(null);
      setSlotB(null);
      return;
    }

    sound.playSuccess();
    setLatest(match);
    if (!discoveredIds.includes(match.id)) {
      const next = [...discoveredIds, match.id];
      setDiscoveredIds(next);
      setNotice(`NEW DISCOVERY: ${match.name} (${match.rarity})!`);
      if (next.length % 6 === 0 || next.length === LAB_RECIPES.length) {
        void submitGameResultOnce({
          activitySlug,
          resultId: runId,
          score: next.length * 50,
        });
      }
    } else {
      setNotice(`Re-synthesized ${match.name}. Already logged!`);
    }
    setSlotA(null);
    setSlotB(null);
  }

  function resetLab() {
    setSlotA(null);
    setSlotB(null);
    setDiscoveredIds([]);
    setLatest(null);
    setRunId(createRunResultId(activitySlug));
    setNotice("Lab reset. Discover all 24 formulas!");
  }

  const ingName = (id: string | null) =>
    LAB_INGREDIENTS.find((i) => i.id === id);

  return (
    <div className="max-w-3xl mx-auto rounded-3xl border border-white/10 bg-[#141824] p-5 space-y-5">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
        <span className="flex items-center gap-1.5 text-lime-300">
          <FlaskConical size={16} /> Discoveries:{" "}
          <ScorePulse value={discoveredIds.length}>
            {discoveredIds.length} / {LAB_RECIPES.length}
          </ScorePulse>
        </span>
        <button
          type="button"
          onClick={resetLab}
          className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      {/* Mixer Chamber */}
      <GameShake shakeKey={failShake}>
        <div className="rounded-2xl bg-black/35 border border-white/10 p-5 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setSlotA(null)}
            className={`w-36 h-20 rounded-2xl border-2 grid place-items-center text-sm font-bold text-slate-200 transition-all cursor-pointer ${
              slotA
                ? "border-lime-300/60 bg-lime-300/10 animate-game-pop"
                : "border-dashed border-white/20 bg-black/30"
            }`}
          >
            {ingName(slotA) ? (
              <span key={slotA} className="animate-game-pop">
                {ingName(slotA)!.symbol} {ingName(slotA)!.name}
              </span>
            ) : (
              "Slot A"
            )}
          </button>
          <span className="text-xl font-black text-lime-300">+</span>
          <button
            type="button"
            onClick={() => setSlotB(null)}
            className={`w-36 h-20 rounded-2xl border-2 grid place-items-center text-sm font-bold text-slate-200 transition-all cursor-pointer ${
              slotB
                ? "border-sky-400/60 bg-sky-400/10 animate-game-pop"
                : "border-dashed border-white/20 bg-black/30"
            }`}
          >
            {ingName(slotB) ? (
              <span key={slotB} className="animate-game-pop">
                {ingName(slotB)!.symbol} {ingName(slotB)!.name}
              </span>
            ) : (
              "Slot B"
            )}
          </button>
          <button
            type="button"
            disabled={!slotA || !slotB}
            onClick={handleMix}
            className={`rounded-xl bg-lime-300 text-black font-black px-6 py-4 disabled:opacity-40 flex items-center gap-2 transition-transform active:scale-95 cursor-pointer ${
              slotA && slotB ? "animate-win-pulse" : ""
            }`}
          >
            <Sparkles size={18} /> Mix Formula
          </button>
        </div>
      </GameShake>

      <p role="status" className="text-center text-sm font-bold text-lime-300">
        {notice}
      </p>

      {latest && (
        <GamePop
          key={latest.id}
          className="rounded-2xl border bg-black/30 p-4 text-center"
        >
          <div style={{ borderColor: latest.color }} className="rounded-xl border p-3">
            <div className="text-xs uppercase font-bold" style={{ color: latest.color }}>
              {latest.rarity} Creation
            </div>
            <div className="text-lg font-black text-white">{latest.name}</div>
            <div className="text-xs text-slate-300 mt-1">{latest.description}</div>
          </div>
        </GamePop>
      )}

      {/* Ingredient Tray */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {LAB_INGREDIENTS.map((ing) => (
          <button
            key={ing.id}
            type="button"
            onClick={() => pickIngredient(ing.id)}
            style={{ borderColor: `${ing.color}55` }}
            className="rounded-xl border bg-black/30 hover:bg-white/5 p-3 text-left transition"
          >
            <div className="text-lg" style={{ color: ing.color }}>
              {ing.symbol}
            </div>
            <div className="text-xs font-bold text-slate-200">{ing.name}</div>
          </button>
        ))}
      </div>

      {/* Almanac */}
      <div className="border-t border-white/10 pt-3">
        <div className="text-xs font-bold uppercase text-slate-400 mb-2">Discovery Almanac</div>
        <div className="flex flex-wrap gap-1.5">
          {LAB_RECIPES.map((r) => {
            const found = discoveredIds.includes(r.id);
            return (
              <span
                key={r.id}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  found ? "bg-lime-300/20 text-lime-200 border border-lime-300/40" : "bg-white/5 text-slate-500"
                }`}
              >
                {found ? r.name : "???"}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
