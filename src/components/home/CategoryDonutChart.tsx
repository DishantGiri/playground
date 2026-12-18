"use client";

import React, { useState } from "react";
import type { PlayJourneySummary } from "@/lib/playHistory";

interface CategoryDonutChartProps {
  items: PlayJourneySummary["categoryDistribution"];
  total: number;
}

export function CategoryDonutChart({ items, total }: CategoryDonutChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const size = 128;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce<
    Array<{
      category: string;
      count: number;
      color: string;
      pct: number;
      dashArray: string;
      dashOffset: number;
    }>
  >((acc, item) => {
    const pct = total > 0 ? item.count / total : 0;
    const dashLen = pct * circumference;
    const prevSum = acc.reduce((sum, prev) => sum + prev.pct * circumference, 0);
    acc.push({
      ...item,
      pct,
      dashArray: `${Math.max(0, dashLen - 2)} ${circumference}`,
      dashOffset: -prevSum,
    });
    return acc;
  }, []);

  const activeItem = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="rounded-[18px] border border-[#272D39] bg-[#141821] p-4 flex flex-col justify-between gap-3">
      <div>
        <h3 className="font-heading text-sm font-bold text-[#F5F7FA]">Favorite Categories</h3>
        <p className="text-xs text-[#8993A5]">Your played game mix</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-[128px] h-[128px] shrink-0">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90" role="img" aria-label="Favorite categories distribution">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#1B202C"
              strokeWidth={stroke}
            />
            {segments.map((seg, idx) => (
              <circle
                key={seg.category}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hoveredIdx === idx ? stroke + 3 : stroke}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="round"
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono tabular-nums text-xl font-black text-[#F5F7FA]">
              {activeItem ? activeItem.count : total}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8993A5]">
              {activeItem ? activeItem.category : "Played"}
            </span>
          </div>
        </div>

        <ul className="flex-1 min-w-0 space-y-1.5">
          {segments.map((seg, idx) => (
            <li key={seg.category}>
              <button
                type="button"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                className={`w-full flex items-center justify-between gap-2 text-xs rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                  hoveredIdx === idx ? "bg-[#1B202C] text-white" : "text-[#A5ADBD]"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-semibold">{seg.category}</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] font-bold text-[#F5F7FA]">
                  {seg.count}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
