"use client";

import React, { useEffect, useRef, useState } from "react";
import { Award, RotateCcw, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";
import { sound } from "@/lib/audio";
import {
  BUTTON_ENDINGS,
  BUTTON_STAGES,
  type ButtonEndingId,
} from "@/lib/games/dontPress";
import {
  GamePop,
  GameShake,
  ScorePulse,
  VictoryCallout,
  useGameReducedMotion,
} from "@/components/game/GameMotion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

export function DontPressButton({
  activitySlug = "dont-press-the-button",
}: {
  activitySlug?: string;
}) {
  const [stageIdx, setStageIdx] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [ending, setEnding] = useState<ButtonEndingId | null>(null);
  const [discovered, setDiscovered] = useState<ButtonEndingId[]>([]);
  const [shakeCount, setShakeCount] = useState(0);
  const [startedAt] = useState(() => Date.now());
  const reduced = useGameReducedMotion();
  const runStartRef = useRef<number>(startedAt);
  const runIdRef = useRef<string>(createRunResultId(activitySlug));

  const stage = BUTTON_STAGES[stageIdx];

  const triggerEnding = (id: ButtonEndingId) => {
    sound.playWin();
    setEnding(id);
    setDiscovered((prev) => (prev.includes(id) ? prev : [...prev, id]));
    const info = BUTTON_ENDINGS[id];
    void submitGameResultOnce({
      resultId: runIdRef.current,
      activitySlug,
      score: info.bonusScore,
      moves: stageIdx + 1,
    });
  };

  // Secret Patience Ending when a stage exposes revealWaitSecretMs
  useEffect(() => {
    if (ending || !stage?.revealWaitSecretMs) return;
    const t = setTimeout(() => {
      triggerEnding("secret-wait");
    }, stage.revealWaitSecretMs);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageIdx, ending, stage?.revealWaitSecretMs]);

  const handleMainPressRef = useRef<() => void>(() => {});

  const handleMainPress = () => {
    if (ending) return;
    sound.playClick();
    setOffset({ x: 0, y: 0 });
    if (stageIdx >= 3) setShakeCount((c) => c + 1);

    if (stageIdx + 1 >= BUTTON_STAGES.length) {
      const elapsedSec = (Date.now() - runStartRef.current) / 1000;
      triggerEnding(elapsedSec < 20 ? "overclock" : stage.decoys ? "tactician" : "rebel");
      return;
    }
    setStageIdx((i) => i + 1);
  };
  useEffect(() => {
    handleMainPressRef.current = handleMainPress;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || (e.code !== "Space" && e.code !== "Enter")) return;
      if ((e.target as HTMLElement)?.closest("input,textarea,button")) return;
      e.preventDefault();
      handleMainPressRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleDecoyPress = () => {
    sound.playError();
    setShakeCount((c) => c + 1);
    triggerEnding("impatient");
  };

  const handleDodgeHover = () => {
    if (!stage?.dodgeOnHover || ending) return;
    const nx = Math.round((Math.random() - 0.5) * 140);
    const ny = Math.round((Math.random() - 0.5) * 70);
    setOffset({ x: nx, y: ny });
  };

  const handleRestart = () => {
    sound.playClick();
    runStartRef.current = Date.now();
    runIdRef.current = createRunResultId(activitySlug);
    setStageIdx(0);
    setOffset({ x: 0, y: 0 });
    setEnding(null);
  };

  return (
    <div className="w-full max-w-2xl mx-auto rounded-3xl border border-[#2C334B] bg-[#131726] p-6 sm:p-8 text-center space-y-6 select-none">
      {/* Header Status */}
      <div className="flex items-center justify-between text-xs font-mono text-[#94A3B8]">
        <span className="inline-flex items-center gap-1.5 text-rose-300 font-bold">
          <ShieldAlert className="w-4 h-4" />
          STAGE {Math.min(stageIdx + 1, BUTTON_STAGES.length)}/{BUTTON_STAGES.length}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#BEF43E]">
          <Award className="w-4 h-4" />
          ENDINGS:{" "}
          <ScorePulse value={discovered.length}>{discovered.length}/5</ScorePulse>
        </span>
      </div>

      {ending ? (
        <VictoryCallout className="py-6 space-y-4">
          <span className="inline-block rounded-full border border-[#BEF43E]/45 bg-[#BEF43E]/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#BEF43E]">
            Ending Unlocked
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
            {BUTTON_ENDINGS[ending].title}
          </h2>
          <p className="text-sm text-[#CBD5E1] max-w-md mx-auto">
            {BUTTON_ENDINGS[ending].summary}
          </p>
          <p className="font-mono text-xs text-[#BEF43E]">
            +{BUTTON_ENDINGS[ending].bonusScore} Arcade Points
          </p>

          <button
            type="button"
            onClick={handleRestart}
            className="mt-2 min-h-[44px] px-6 rounded-xl bg-[#BEF43E] hover:bg-[#D0FC65] text-[#090B10] font-display text-xs font-black inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Another Path</span>
          </button>
        </VictoryCallout>
      ) : (
        <GameShake shakeKey={shakeCount} className="space-y-6">
          <GamePop key={stageIdx} className="space-y-2">
            <h2 className="font-display text-xl sm:text-2xl font-black text-white">
              {stage.prompt}
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8]">{stage.subtext}</p>
          </GamePop>

          <div className="min-h-[200px] rounded-2xl border border-white/10 bg-[#0A0D17] flex flex-col items-center justify-center gap-4 p-6 overflow-hidden relative">
            <motion.div
              animate={reduced ? { x: 0, y: 0 } : { x: offset.x, y: offset.y }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className="rounded-full p-2.5 bg-[#151A28] border border-white/10 shadow-inner"
            >
              <button
                type="button"
                onMouseEnter={handleDodgeHover}
                onClick={handleMainPress}
                className="w-40 h-40 rounded-full border-4 border-rose-300/70 bg-gradient-to-b from-rose-500 to-rose-700 text-white font-display text-sm font-black uppercase tracking-wider shadow-[0_10px_0_#881337,0_18px_32px_rgba(225,29,72,0.42)] hover:brightness-105 active:translate-y-[5px] active:shadow-[0_4px_0_#881337] transition-all cursor-pointer px-4"
              >
                {stage.buttonLabel}
              </button>
            </motion.div>

            {stage.decoys && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {stage.decoys.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={handleDecoyPress}
                    className="px-3.5 py-2 rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 transition-transform active:scale-95 text-xs font-bold cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>
        </GameShake>
      )}
    </div>
  );
}
