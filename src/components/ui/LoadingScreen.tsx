"use client";

import React from "react";
import { Loader2, RefreshCw, Home } from "lucide-react";
import Link from "next/link";
import { GameButton } from "./GameButton";

interface LoadingScreenProps {
  title?: string;
  subtitle?: string;
  error?: string;
  onRetry?: () => void;
  showHome?: boolean;
}

export function LoadingScreen({
  title = "Connecting to Room…",
  subtitle = "Syncing live match state with the server.",
  error,
  onRetry,
  showHome = true,
}: LoadingScreenProps) {
  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center p-4 bg-[#090B10]">
      <div className="w-full max-w-md rounded-[20px] bg-[#171B24] border border-[#2A3140] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        {error ? (
          <>
            <div className="w-12 h-12 rounded-2xl bg-[#F87171]/15 border border-[#F87171]/30 text-[#F87171] flex items-center justify-center mx-auto font-display font-bold text-xl">
              !
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{title}</h2>
              <p className="text-sm text-[#F87171]">{error}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {onRetry && (
                <GameButton
                  variant="primary"
                  fullWidth
                  onClick={onRetry}
                  icon={<RefreshCw className="w-4 h-4" />}
                >
                  Retry
                </GameButton>
              )}
              {showHome && (
                <Link href="/" className="w-full">
                  <GameButton
                    variant="surface"
                    fullWidth
                    icon={<Home className="w-4 h-4" />}
                  >
                    Return Home
                  </GameButton>
                </Link>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl bg-[#202632] border border-[#2A3140] text-[#A3E635] flex items-center justify-center mx-auto">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{title}</h2>
              <p className="text-sm text-[#94A3B8]">{subtitle}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
