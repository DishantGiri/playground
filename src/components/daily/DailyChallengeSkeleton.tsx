"use client";

import React from "react";

export function DailyChallengeSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-52 rounded-xl bg-[#171A22]" />
          <div className="h-4 w-72 rounded-lg bg-[#171A22]" />
        </div>
        <div className="h-10 w-44 rounded-xl bg-[#171A22] border border-[#2B303B]" />
      </div>

      {/* 65 / 35 Two-Column Layout Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-6">
        <div className="space-y-6">
          <div className="h-64 rounded-[24px] bg-[#171A22] border border-[#2B303B]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-56 rounded-2xl bg-[#171A22] border border-[#2B303B]"
              />
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="h-56 rounded-[24px] bg-[#171A22] border border-[#2B303B]" />
          <div className="h-36 rounded-[24px] bg-[#171A22] border border-[#2B303B]" />
          <div className="h-32 rounded-[24px] bg-[#171A22] border border-[#2B303B]" />
        </div>
      </div>
    </div>
  );
}
