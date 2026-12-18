"use client";

import React, { useMemo, useRef, useState } from "react";
import { CheckCircle2, Coins, Minus, Plus, Receipt, RotateCcw } from "lucide-react";
import { sound } from "@/lib/audio";
import {
  adjustBillionItem,
  BILLION_CATALOG,
  computeBillionBudget,
  formatUsd,
  INITIAL_BILLION,
} from "@/lib/games/spendBillion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

export function SpendBillion({ activitySlug = "spend-a-billion" }: { activitySlug?: string }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [completed, setCompleted] = useState(false);

  const runIdRef = useRef<string>(createRunResultId(activitySlug));
  const submittedRef = useRef<boolean>(false);

  const budget = useMemo(() => computeBillionBudget(counts), [counts]);
  const spentPct = Math.min(100, Math.round((budget.spent / INITIAL_BILLION) * 100));

  const visibleItems = useMemo(
    () =>
      categoryFilter === "All"
        ? BILLION_CATALOG
        : BILLION_CATALOG.filter((i) => i.category === categoryFilter),
    [categoryFilter]
  );

  const purchasedItems = useMemo(
    () => BILLION_CATALOG.filter((item) => (budget.counts[item.id] ?? 0) > 0),
    [budget.counts]
  );

  const handleAdjust = (itemId: string, delta: number) => {
    sound.playClick();
    const next = adjustBillionItem(counts, itemId, delta);
    setCounts(next.counts);

    if (next.remaining === 0 && !completed) {
      setCompleted(true);
      sound.playWin();
      if (!submittedRef.current) {
        submittedRef.current = true;
        void submitGameResultOnce({
          resultId: runIdRef.current,
          activitySlug,
          score: 100,
          moves: Object.values(next.counts).reduce((a, b) => a + b, 0),
        });
      }
    }
  };

  const handleFinishBudget = () => {
    if (budget.spent <= 0) return;
    sound.playWin();
    setCompleted(true);
    if (!submittedRef.current) {
      submittedRef.current = true;
      void submitGameResultOnce({
        resultId: runIdRef.current,
        activitySlug,
        score: Math.max(25, spentPct),
        moves: Object.values(budget.counts).reduce((a, b) => a + b, 0),
      });
    }
  };

  const handleReset = () => {
    sound.playClick();
    runIdRef.current = createRunResultId(activitySlug);
    submittedRef.current = false;
    setCounts({});
    setCompleted(false);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4 select-none">
      {/* Sticky Treasury Meter */}
      <div className="rounded-3xl border border-[#2C334B] bg-[#131726] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#94A3B8]">
              Treasury Balance Remaining
            </span>
            <div className="font-mono text-2xl sm:text-4xl font-black text-[#BEF43E] tabular-nums">
              {formatUsd(budget.remaining)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFinishBudget}
              disabled={budget.spent === 0}
              className="min-h-[40px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#D0FC65] text-[#090B10] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Finalize Receipt ({spentPct}%)</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset budget"
              className="min-h-[40px] px-3 rounded-xl bg-[#1A2033] border border-white/10 text-[#CBD5E1] hover:text-white inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-[#090C15] overflow-hidden border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-[#818CF8] to-[#BEF43E] transition-[width] duration-300"
            style={{ width: `${spentPct}%` }}
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {["All", "Tech", "Space", "Real Estate", "Luxury", "Impact"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[#818CF8] text-[#090B10]"
                  : "bg-[#1A2033] text-[#94A3B8] hover:text-white border border-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Catalog Grid & Live Receipt */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleItems.map((item) => {
            const qty = budget.counts[item.id] ?? 0;
            const canBuyOne = budget.remaining >= item.price;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  qty > 0
                    ? "border-[#BEF43E]/55 bg-[#171E30]"
                    : "border-[#2C334B] bg-[#131726]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#818CF8]">
                      {item.category}
                    </span>
                    <span className="font-mono text-xs font-black text-[#BEF43E] tabular-nums">
                      {formatUsd(item.price)}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-extrabold text-white">
                    {item.name}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#94A3B8]">{item.note}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={qty === 0}
                    onClick={() => handleAdjust(item.id, -1)}
                    aria-label={`Sell ${item.name}`}
                    className="min-h-[36px] w-10 rounded-xl bg-[#1A2033] border border-white/10 text-white inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <span className="font-mono text-sm font-black text-white tabular-nums">
                    {qty}x
                  </span>

                  <button
                    type="button"
                    disabled={!canBuyOne}
                    onClick={() => handleAdjust(item.id, 1)}
                    aria-label={`Buy ${item.name}`}
                    className="min-h-[36px] flex-1 rounded-xl bg-[#BEF43E] hover:bg-[#D0FC65] text-[#090B10] font-extrabold text-xs inline-flex items-center justify-center gap-1 disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buy</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Billionaire Receipt */}
        <aside className="lg:col-span-4 rounded-3xl border border-[#2C334B] bg-[#131726] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-white">
              <Receipt className="w-4 h-4 text-[#BEF43E]" />
              <span>Portfolio Receipt</span>
            </span>
            <Coins className="w-4 h-4 text-[#FBBF24]" />
          </div>

          {purchasedItems.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-4 text-center">
              Start buying items on the left to build your $1B portfolio.
            </p>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1 text-xs">
              {purchasedItems.map((item) => {
                const qty = budget.counts[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 border-b border-white/5 pb-1.5"
                  >
                    <span className="text-[#E2E8F0] truncate">
                      {item.name} <strong className="text-[#818CF8]">×{qty}</strong>
                    </span>
                    <span className="font-mono font-bold text-[#BEF43E] shrink-0 tabular-nums">
                      {formatUsd(qty * item.price)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-bold">
            <span className="text-[#94A3B8]">Total Spent</span>
            <span className="font-mono text-white tabular-nums">{formatUsd(budget.spent)}</span>
          </div>

          {completed && (
            <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 p-3 text-center text-xs text-emerald-300 font-bold">
              {budget.remaining === 0
                ? "Zero cents left! Every dollar of $1B allocated."
                : `Portfolio finalized (${spentPct}% allocated)!`}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
