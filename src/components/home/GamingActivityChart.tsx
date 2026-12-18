"use client";

import React, { useState } from "react";
import type { PlayJourneySummary } from "@/lib/playHistory";

interface GamingActivityChartProps {
  data: PlayJourneySummary["weeklyActivity"];
}

export function GamingActivityChart({ data }: GamingActivityChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 440;
  const height = 160;
  const padX = 22;
  const padTop = 18;
  const padBottom = 26;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const maxMinutes = Math.max(10, ...data.map((d) => d.minutes));
  const points = data.map((d, i) => {
    const x = padX + (data.length > 1 ? (i / (data.length - 1)) * chartW : chartW / 2);
    const y = padTop + chartH - (d.minutes / maxMinutes) * chartH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padBottom} L ${points[0].x.toFixed(1)} ${height - padBottom} Z`
      : "";

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="rounded-[18px] border border-[#272D39] bg-[#141821] p-4 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-sm font-bold text-[#F5F7FA]">Weekly Activity</h3>
          <p className="text-xs text-[#8993A5]">Last 7 days of play</p>
        </div>
        {activePoint ? (
          <div className="px-2.5 py-1 rounded-lg bg-[#090B10] border border-[#B8F13B]/40 text-[11px] font-mono text-[#F5F7FA]">
            {activePoint.dayLabel}: <strong className="text-[#B8F13B]">{activePoint.minutes}m</strong> ({activePoint.sessions}{" "}
            {activePoint.sessions === 1 ? "game" : "games"})
          </div>
        ) : (
          <span className="text-[11px] font-mono text-[#8993A5]">Minutes / day</span>
        )}
      </div>

      <div className="relative w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible" role="img" aria-label="7-day gameplay activity chart">
          <defs>
            <linearGradient id="weekly-lime-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B8F13B" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#B8F13B" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal reference gridlines */}
          {[0, 0.5, 1].map((ratio) => {
            const y = padTop + chartH * ratio;
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#272D39"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#weekly-lime-area)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#B8F13B"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((p, i) => {
            const active = hoveredIdx === i;
            return (
              <g key={p.dateKey}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={active ? 6 : 4}
                  fill={active ? "#CCFF55" : "#B8F13B"}
                  stroke="#090B10"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={height - 6}
                  textAnchor="middle"
                  fill={active ? "#F5F7FA" : "#8993A5"}
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {p.dayLabel}
                </text>
                <rect
                  x={p.x - 24}
                  y={0}
                  width={48}
                  height={height}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(i)}
                  onBlur={() => setHoveredIdx(null)}
                  tabIndex={0}
                  aria-label={`${p.dayLabel}: ${p.minutes} minutes, ${p.sessions} games`}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
