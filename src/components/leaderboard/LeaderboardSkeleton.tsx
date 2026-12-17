"use client";

import React from "react";

export function LeaderboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Podium Skeleton */}
      <div className="grid grid-cols-3 items-end gap-2 sm:gap-5 max-w-4xl mx-auto pt-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#171A22] border border-[#2B303B]" />
          <div className="w-full h-32 rounded-2xl bg-[#171A22] border border-[#2B303B]" />
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#171A22] border border-[#2B303B]" />
          <div className="w-full h-40 rounded-2xl bg-[#171A22] border border-[#2B303B]" />
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#171A22] border border-[#2B303B]" />
          <div className="w-full h-28 rounded-2xl bg-[#171A22] border border-[#2B303B]" />
        </div>
      </div>

      {/* Personal Rank Skeleton */}
      <div className="h-20 rounded-[20px] bg-[#171A22] border border-[#2B303B]" />

      {/* Table Skeleton */}
      <div className="rounded-[20px] bg-[#171A22] border border-[#2B303B] overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-16 border-b last:border-b-0 border-[#2B303B]/60 px-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-4 rounded bg-[#1D212B]" />
              <div className="w-9 h-9 rounded-full bg-[#1D212B]" />
              <div className="w-32 h-4 rounded bg-[#1D212B]" />
            </div>
            <div className="w-20 h-4 rounded bg-[#1D212B]" />
          </div>
        ))}
      </div>
    </div>
  );
}
