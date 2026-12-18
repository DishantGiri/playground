"use client";

import React, { useEffect, useRef, useState } from "react";
import { Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { sound } from "@/lib/audio";
import {
  resolveWheelWinner,
  WHEEL_COLORS,
  WHEEL_PRESETS,
  type WheelSlice,
} from "@/lib/games/randomWheel";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

export function RandomWheel({ activitySlug = "random-wheel" }: { activitySlug?: string }) {
  const [presetId, setPresetId] = useState<string>(WHEEL_PRESETS[0].id);
  const [slices, setSlices] = useState<WheelSlice[]>(() => WHEEL_PRESETS[0].slices);
  const [newLabel, setNewLabel] = useState("");
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<WheelSlice | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [spins, setSpins] = useState(0);

  const angleRef = useRef(0);
  const rafRef = useRef<number>(0);
  const runIdRef = useRef<string>(createRunResultId(activitySlug));
  const awardedRef = useRef<boolean>(false);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const selectPreset = (id: string) => {
    if (spinning) return;
    const found = WHEEL_PRESETS.find((p) => p.id === id);
    if (!found) return;
    sound.playClick();
    setPresetId(id);
    setSlices(found.slices);
    setWinner(null);
  };

  const handleAddSlice = (e: React.FormEvent) => {
    e.preventDefault();
    if (spinning || slices.length >= 12) return;
    const clean = newLabel.trim();
    if (!clean) return;
    sound.playClick();
    const color = WHEEL_COLORS[slices.length % WHEEL_COLORS.length];
    setSlices((prev) => [...prev, { id: `u-${Date.now()}`, label: clean.slice(0, 32), color }]);
    setNewLabel("");
  };

  const handleRemoveSlice = (id: string) => {
    if (spinning || slices.length <= 2) return;
    sound.playClick();
    setSlices((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSpin = () => {
    if (spinning || slices.length < 2) return;
    sound.playClick();
    setSpinning(true);
    setWinner(null);

    const startAngle = angleRef.current;
    const extraSpins = 4 * 360 + Math.random() * 720;
    const targetAngle = startAngle + extraSpins;
    const duration = 3400;
    const startTime = performance.now();
    let lastSliceIdx = resolveWheelWinner(startAngle, slices);

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out deceleration
      const eased = 1 - Math.pow(1 - t, 3);
      const curr = startAngle + (targetAngle - startAngle) * eased;
      angleRef.current = curr;
      setAngle(curr);

      const curIdx = resolveWheelWinner(curr, slices);
      if (curIdx !== lastSliceIdx) {
        lastSliceIdx = curIdx;
        sound.playFlip();
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setSpinning(false);
        const finalIdx = resolveWheelWinner(curr, slices);
        const picked = slices[finalIdx] ?? slices[0];
        setWinner(picked);
        setHistory((h) => [picked.label, ...h].slice(0, 6));
        setSpins((s) => s + 1);
        sound.playSuccess();

        if (!awardedRef.current) {
          awardedRef.current = true;
          void submitGameResultOnce({
            resultId: runIdRef.current,
            activitySlug,
            score: 50,
            moves: 1,
          });
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const sliceDeg = 360 / Math.max(1, slices.length);

  return (
    <div className="w-full max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start select-none">
      {/* Left: Spinner Wheel Stage */}
      <div className="lg:col-span-7 rounded-3xl border border-[#2C334B] bg-[#131726] p-5 flex flex-col items-center gap-4">
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {WHEEL_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={spinning}
                onClick={() => selectPreset(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  presetId === p.id
                    ? "bg-[#BEF43E] text-[#090B10] font-black"
                    : "bg-[#1A2033] text-[#CBD5E1] border border-white/10 hover:text-white"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-[#94A3B8]">Spins: {spins}</span>
        </div>

        {/* SVG Roulette Wheel */}
        <div className="relative w-full max-w-[min(100%,calc(var(--play-height,calc(100dvh-100px))-240px),500px)] aspect-square flex items-center justify-center my-2">
          {/* Top Pointer */}
          <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20">
            <svg viewBox="0 0 28 28" className="w-7 h-7 drop-shadow-lg" aria-hidden="true">
              <polygon points="14,26 2,4 26,4" fill="#BEF43E" stroke="#090B10" strokeWidth="2.5" />
            </svg>
          </div>

          <svg
            viewBox="-110 -110 220 220"
            className="w-full h-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.6)]"
            aria-label="Prize and dilemma spinner wheel"
          >
            <circle cx="0" cy="0" r="106" fill="#090B10" stroke="#334155" strokeWidth="3" />
            <g transform={`rotate(${angle})`}>
              {slices.map((s, idx) => {
                const a0 = ((idx * sliceDeg - 90) * Math.PI) / 180;
                const a1 = (((idx + 1) * sliceDeg - 90) * Math.PI) / 180;
                const r = 100;
                const x0 = Math.cos(a0) * r;
                const y0 = Math.sin(a0) * r;
                const x1 = Math.cos(a1) * r;
                const y1 = Math.sin(a1) * r;
                const largeArc = sliceDeg > 180 ? 1 : 0;
                const midDeg = idx * sliceDeg + sliceDeg / 2 - 90;

                return (
                  <g key={s.id}>
                    <path
                      d={`M 0 0 L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`}
                      fill={s.color}
                      stroke="#090B10"
                      strokeWidth="2"
                    />
                    <text
                      x="60"
                      y="3"
                      transform={`rotate(${midDeg})`}
                      fill="#090B10"
                      fontSize={slices.length > 8 ? "6.2" : "7.2"}
                      fontWeight="800"
                      textAnchor="middle"
                    >
                      {s.label.length > 16 ? s.label.slice(0, 15) + "…" : s.label}
                    </text>
                  </g>
                );
              })}
            </g>
            <circle cx="0" cy="0" r="20" fill="#131726" stroke="#BEF43E" strokeWidth="3" />
            <circle cx="0" cy="0" r="6" fill="#BEF43E" />
          </svg>
        </div>

        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning || slices.length < 2}
          className="w-full max-w-[260px] min-h-[46px] rounded-2xl bg-[#BEF43E] hover:bg-[#D0FC65] text-[#090B10] font-display text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 transition-colors"
        >
          <Sparkles className={`w-4 h-4 ${spinning ? "animate-spin" : ""}`} />
          <span>{spinning ? "Spinning..." : "Spin the Wheel"}</span>
        </button>

        {winner && (
          <div className="w-full rounded-2xl border border-[#BEF43E]/45 bg-[#BEF43E]/10 p-3.5 text-center">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#BEF43E] block">
              Selected Outcome
            </span>
            <p className="mt-1 font-display text-base font-black text-white">{winner.label}</p>
          </div>
        )}
      </div>

      {/* Right: Custom Slice Editor & Recent Outcomes */}
      <div className="lg:col-span-5 rounded-3xl border border-[#2C334B] bg-[#131726] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-white">
            Wheel Options ({slices.length}/12)
          </h3>
          <button
            type="button"
            disabled={spinning}
            onClick={() => selectPreset(presetId)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <form onSubmit={handleAddSlice} className="flex gap-2">
          <input
            type="text"
            value={newLabel}
            maxLength={32}
            disabled={spinning || slices.length >= 12}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Add custom challenge..."
            className="flex-1 min-w-0 rounded-xl border border-[#2C334B] bg-[#0B0E18] px-3 py-2 text-xs text-white placeholder:text-[#64748B] focus:border-[#BEF43E] focus:outline-none"
          />
          <button
            type="submit"
            disabled={spinning || !newLabel.trim() || slices.length >= 12}
            aria-label="Add slice"
            className="px-3 rounded-xl bg-[#818CF8] hover:bg-[#A5B4FC] text-[#090B10] font-bold text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        <div className="max-h-[240px] overflow-y-auto space-y-1.5 pr-1">
          {slices.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1A2033] px-3 py-2 text-xs"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-[#F1F5F9] truncate">{s.label}</span>
              </span>
              <button
                type="button"
                disabled={spinning || slices.length <= 2}
                onClick={() => handleRemoveSlice(s.id)}
                aria-label={`Remove ${s.label}`}
                className="text-[#64748B] hover:text-rose-400 disabled:opacity-30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {history.length > 0 && (
          <div className="pt-3 border-t border-white/10 space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Recent Spins
            </span>
            <div className="flex flex-wrap gap-1.5">
              {history.map((item, i) => (
                <span
                  key={i}
                  className="rounded-lg bg-[#0D111C] border border-white/10 px-2 py-1 text-[11px] text-[#CBD5E1]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
