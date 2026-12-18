"use client";

import React, { useState, useEffect } from "react";
import { X, Volume2, VolumeX, Smartphone, User, Gauge, Music } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { sound } from "@/lib/audio";
import { usePerformanceMode, type PerformanceModePreference } from "@/lib/performanceMode";
import {
  AVATAR_OPTIONS,
  getAvatarOption,
  getSavedAvatar,
  getSavedPlayerName,
  saveAvatar,
  savePlayerName,
} from "@/lib/playerIdentity";
import { PlayerAvatar } from "./PlayerAvatar";
import { GameButton } from "./GameButton";

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileChange?: (name: string, avatar: string) => void;
}

export function SettingsDialog({ isOpen, onClose, onProfileChange }: SettingsDialogProps) {
  const [muted, setMuted] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState("fox");
  const { mode: perfMode, tier: perfTier, setMode: setPerfMode } = usePerformanceMode();

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      setMuted(sound.isMuted());
      setSfxEnabled(sound.isSfxEnabled());
      setMusicEnabled(sound.isMusicEnabled());
      setHaptics(sound.isHapticsEnabled());
      setNickname(getSavedPlayerName());
      setAvatar(getSavedAvatar());
    });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    if (nickname.trim()) savePlayerName(nickname.trim());
    saveAvatar(avatar);
    const chosen = getAvatarOption(avatar);
    void fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: chosen.src }),
    }).catch(() => {});
    onProfileChange?.(nickname.trim() || getSavedPlayerName() || "Player", avatar);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-dialog-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-[20px] bg-[#171B24] border border-[#2A3140] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 id="settings-dialog-title" className="font-display text-xl font-bold text-[#F8FAFC]">
                Game Settings
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#202632] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Player Nickname */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Player Nickname
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={20}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Enter nickname..."
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#10131A] border border-[#2A3140] focus:border-[#A3E635] focus:outline-none text-sm font-medium text-[#F8FAFC]"
                  />
                </div>
              </div>

              {/* Avatar Picker */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Player Avatar
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {AVATAR_OPTIONS.map((opt) => {
                    const selected = avatar === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setAvatar(opt.id);
                        }}
                        className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-all btn-tactile ${
                          selected
                            ? "bg-[#202632] border-[#A3E635]"
                            : "bg-[#10131A] border-[#2A3140] hover:border-[#3B4459]"
                        }`}
                      >
                        <PlayerAvatar avatarId={opt.id} size="sm" />
                        <span className="text-[10px] font-medium text-[#94A3B8]">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Audio & Haptics */}
              <div className="space-y-2.5 pt-2 border-t border-[#2A3140]">
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = sound.toggleMute();
                    setMuted(nextMuted);
                    if (!nextMuted) sound.playClick();
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between cursor-pointer hover:border-[#3B4459] transition-colors"
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium text-[#F8FAFC]">
                    {muted ? (
                      <VolumeX className="w-4 h-4 text-[#94A3B8]" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#A3E635]" />
                    )}
                    Master Audio
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      muted
                        ? "bg-[#202632] text-[#94A3B8]"
                        : "bg-[#A3E635]/15 text-[#A3E635]"
                    }`}
                  >
                    {muted ? "MUTED" : "ON"}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !sfxEnabled;
                      setSfxEnabled(next);
                      sound.setSfxEnabled(next);
                      if (next) sound.playClick();
                    }}
                    className="min-h-[44px] px-3 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between cursor-pointer hover:border-[#3B4459] transition-colors"
                  >
                    <span className="text-xs font-medium text-[#F8FAFC]">SFX</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        sfxEnabled ? "bg-[#A3E635]/15 text-[#A3E635]" : "bg-[#202632] text-[#94A3B8]"
                      }`}
                    >
                      {sfxEnabled ? "ON" : "OFF"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !musicEnabled;
                      setMusicEnabled(next);
                      sound.setMusicEnabled(next);
                      sound.playClick();
                    }}
                    className="min-h-[44px] px-3 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between cursor-pointer hover:border-[#3B4459] transition-colors"
                  >
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[#F8FAFC]">
                      <Music className="w-3.5 h-3.5 text-[#22D3EE]" />
                      Music
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        musicEnabled ? "bg-[#22D3EE]/15 text-[#22D3EE]" : "bg-[#202632] text-[#94A3B8]"
                      }`}
                    >
                      {musicEnabled ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !haptics;
                    setHaptics(next);
                    sound.setHapticsEnabled(next);
                    sound.playClick();
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between cursor-pointer hover:border-[#3B4459] transition-colors"
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium text-[#F8FAFC]">
                    <Smartphone className="w-4 h-4 text-[#818CF8]" />
                    Touch Vibration
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      haptics
                        ? "bg-[#818CF8]/15 text-[#818CF8]"
                        : "bg-[#202632] text-[#94A3B8]"
                    }`}
                  >
                    {haptics ? "ON" : "OFF"}
                  </span>
                </button>
              </div>

              {/* Device Performance Mode */}
              <div className="space-y-2 pt-2 border-t border-[#2A3140]">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <Gauge className="w-3.5 h-3.5 text-[#A3E635]" />
                    Performance Mode
                  </label>
                  <span className="text-[11px] font-mono text-[#94A3B8]">
                    Active: {perfTier.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      ["auto", "Auto"],
                      ["performance", "Perf"],
                      ["balanced", "Balanced"],
                      ["high", "High"],
                    ] as Array<[PerformanceModePreference, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setPerfMode(val);
                      }}
                      className={`min-h-[40px] px-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        perfMode === val
                          ? "bg-[#A3E635]/15 border-[#A3E635] text-[#A3E635]"
                          : "bg-[#10131A] border-[#2A3140] text-[#94A3B8] hover:text-[#F8FAFC]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <GameButton type="submit" variant="primary" fullWidth>
                Save Preferences
              </GameButton>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
