"use client";

import { useState } from "react";
import { Sparkles, X, ExternalLink } from "lucide-react";

interface AdSlotProps {
  placement?: "banner" | "sidebar" | "feed" | "inline";
  className?: string;
}

export function AdSlot({ placement = "banner", className = "" }: AdSlotProps) {
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  if (placement === "banner") {
    return (
      <div className={`w-full max-w-[1600px] mx-auto my-6 px-4 sm:px-6 lg:px-8 ${className}`}>
        <div className="relative rounded-[16px] bg-[#181B23] border border-[#2C303A] p-4 sm:p-5 overflow-hidden">
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <span className="text-[10px] uppercase font-semibold tracking-wider text-[#A1A1AA] bg-[#20232C] px-2 py-0.5 rounded-md border border-[#2C303A]">
              Sponsored
            </span>
            <button
              type="button"
              onClick={() => setClosed(true)}
              className="text-[#A1A1AA] hover:text-white p-1 rounded cursor-pointer"
              aria-label="Dismiss sponsored banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 sm:pt-0">
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <div className="w-10 h-10 rounded-xl bg-[#20232C] border border-[#2C303A] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#C1FA38]" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-white">
                  CloudQuest: Instant Cloud Gaming
                </h4>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Play indie and arcade titles in your browser with zero downloads.
                </p>
              </div>
            </div>

            <a
              href="https://google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#20232C] hover:bg-[#C1FA38] hover:text-[#0C0E13] text-white border border-[#2C303A] transition-colors"
            >
              <span>Learn More</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Inline sponsored card matching exact 16px radius, 16:9 header, and grid height
  return (
    <div
      className={`h-full flex flex-col justify-between rounded-[16px] overflow-hidden bg-[#181B23] border border-[#2C303A] hover:border-[#3F4554] transition-colors ${className}`}
    >
      <div className="relative aspect-video w-full bg-[#20232C] flex items-center justify-center p-4">
        <span className="absolute top-3 left-3 text-[10px] uppercase font-mono font-semibold tracking-wider text-[#A1A1AA] bg-[#0C0E13]/85 px-2 py-0.5 rounded-md border border-[#2C303A]">
          Sponsored
        </span>
        <button
          type="button"
          onClick={() => setClosed(true)}
          aria-label="Close sponsored card"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#0C0E13]/75 border border-[#2C303A] flex items-center justify-center text-[#A1A1AA] hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-[#181B23] border border-[#2C303A] flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-[#C1FA38]" />
        </div>
      </div>

      <div className="p-4 flex flex-col justify-between flex-1 gap-3">
        <div>
          <h3 className="font-display text-[15px] sm:text-base font-semibold text-white line-clamp-1">
            MindFlow Focus Audio
          </h3>
          <p className="text-xs text-[#A1A1AA] line-clamp-1 mt-0.5">
            Adaptive ambient soundscapes
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs font-medium text-[#A1A1AA]">Partner</span>
          <a
            href="https://google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 rounded-full bg-[#20232C] hover:bg-[#C1FA38] border border-[#2C303A] hover:border-[#C1FA38] text-white hover:text-[#0C0E13] flex items-center justify-center transition-colors shrink-0"
            aria-label="Visit MindFlow partner link"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
