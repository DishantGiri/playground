"use client";

import React, { useState, useEffect } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { sound } from "@/lib/audio";

interface AudioControlsProps {
  compact?: boolean;
}

export function AudioControls({ compact = false }: AudioControlsProps) {
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(sound.isMuted());
    return sound.subscribe((next) => setMuted(next));
  }, []);

  const handleToggle = () => {
    const next = sound.toggleMute();
    setMuted(next);
    if (!next) sound.playClick();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
      title={muted ? "Sound Off (Click to Unmute)" : "Sound On (Click to Mute)"}
      className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center gap-2 border transition-colors cursor-pointer btn-tactile ${
        muted
          ? "bg-[#181B23] border-[#2C303A] text-[#A1A1AA] hover:text-white hover:bg-[#20232C]"
          : "bg-[#181B23] border-[#2C303A] text-[#C1FA38] hover:bg-[#20232C]"
      } ${compact ? "px-2.5" : "px-3"}`}
    >
      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      {!compact && (
        <span className="text-xs font-semibold hidden sm:inline">
          {muted ? "Muted" : "Sound"}
        </span>
      )}
    </button>
  );
}
