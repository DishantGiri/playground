"use client";

import React, { useMemo, useState } from "react";
import { MapPin, RotateCcw, Trophy } from "lucide-react";
import { haversineKm, LOCATION_TARGETS, scoreLocationDistance } from "@/lib/games/locationQuiz";
import { WorldMapSvg } from "@/components/games/WorldMapSvg";
import { GamePop, ScorePulse, VictoryCallout } from "@/components/game/GameMotion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

const ROUNDS = 5;

export function SoloGuessLocation({ activitySlug = "guess-the-location" }: { activitySlug?: string }) {
  const [seed, setSeed] = useState(1);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));
  const deck = useMemo(() => {
    const copy = [...LOCATION_TARGETS];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (seed * 29 + i * 13) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, ROUNDS);
  }, [seed]);

  const [round, setRound] = useState(0);
  const [pin, setPin] = useState<{ lat: number; lon: number } | null>(null);
  const [revealed, setRevealed] = useState<{ km: number; pts: number } | null>(null);
  const [totalScore, setTotalScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = deck[round];

  function handleLockPin() {
    if (!pin || revealed) return;
    const km = haversineKm(pin.lat, pin.lon, current.lat, current.lon);
    const pts = scoreLocationDistance(km);
    sound.playClick();
    setRevealed({ km, pts });
    setTotalScore((s) => s + pts);
  }

  function handleNext() {
    if (round + 1 >= deck.length) {
      setFinished(true);
      void submitGameResultOnce({
        activitySlug,
        resultId: runId,
        score: totalScore,
      });
    } else {
      setRound((r) => r + 1);
      setPin(null);
      setRevealed(null);
    }
  }

  function handleRestart() {
    setSeed((s) => s + 1);
    setRunId(createRunResultId(activitySlug));
    setRound(0);
    setPin(null);
    setRevealed(null);
    setTotalScore(0);
    setFinished(false);
  }

  if (finished) {
    return (
      <VictoryCallout className="max-w-xl mx-auto rounded-3xl border border-white/10 bg-[#141824] p-8 text-center space-y-4">
        <Trophy className="mx-auto text-lime-300" size={48} />
        <h2 className="text-2xl font-black text-white">Expedition Complete!</h2>
        <p className="text-slate-300">
          Total Score: <strong className="text-lime-300">{totalScore.toLocaleString()}</strong> /{" "}
          {(ROUNDS * 5000).toLocaleString()}
        </p>
        <button
          onClick={handleRestart}
          className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-6 py-3 cursor-pointer"
        >
          <RotateCcw size={18} /> New Expedition
        </button>
      </VictoryCallout>
    );
  }

  return (
    <div className="max-w-3xl mx-auto rounded-3xl border border-white/10 bg-[#141824] p-5 space-y-4">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
        <span>
          Location {round + 1} / {deck.length}
        </span>
        <span className="text-lime-300">
          Score: <ScorePulse value={totalScore}>{totalScore.toLocaleString()}</ScorePulse>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {current.clues.map((clue, idx) => (
          <GamePop
            key={`${round}-${idx}`}
            delay={idx * 0.06}
            className="rounded-xl bg-black/30 border border-white/10 p-3 text-xs text-slate-200"
          >
            <strong className="text-lime-300 block mb-0.5">Clue {idx + 1}</strong>
            {clue}
          </GamePop>
        ))}
      </div>

      <WorldMapSvg
        pins={pin ? [{ id: "you", label: "Your Pin", lat: pin.lat, lon: pin.lon, color: "#38bdf8" }] : []}
        target={
          revealed
            ? { lat: current.lat, lon: current.lon, label: `${current.name}, ${current.country}` }
            : null
        }
        interactive={!revealed}
        onPick={(lat, lon) => setPin({ lat, lon })}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        {revealed ? (
          <>
            <GamePop className="text-sm font-bold text-slate-200">
              {current.name}, {current.country} ·{" "}
              <span className="text-lime-300">{revealed.km.toLocaleString()} km away</span> (+
              {revealed.pts.toLocaleString()} pts)
            </GamePop>
            <button
              onClick={handleNext}
              className="rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5 cursor-pointer transition-transform active:scale-95"
            >
              {round + 1 >= deck.length ? "Finish" : "Next Location"}
            </button>
          </>
        ) : (
          <>
            <span className="text-xs font-mono text-slate-400">
              {pin ? `Selected: ${pin.lat.toFixed(2)}°, ${pin.lon.toFixed(2)}°` : "Click or tap map to drop your pin"}
            </span>
            <button
              disabled={!pin}
              onClick={handleLockPin}
              className="rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5 flex items-center gap-1.5 disabled:opacity-40"
            >
              <MapPin size={16} /> Guess Location
            </button>
          </>
        )}
      </div>
    </div>
  );
}
