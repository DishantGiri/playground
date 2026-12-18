"use client";

import { useState } from "react";
import { Dices, Plus, Sparkles, Users, Zap } from "lucide-react";
import {
  getRandomNickname,
  MAX_PLAYER_NAME_LENGTH,
  MIN_PLAYER_NAME_LENGTH,
  sanitizePlayerName,
  validatePlayerName,
} from "@/lib/avatars";
import { useAvatarSelection } from "@/hooks/useAvatarSelection";
import { usePlayerPreferences } from "@/hooks/usePlayerPreferences";
import { AvatarPreview } from "./AvatarPreview";
import { AvatarSelector } from "./AvatarSelector";

export interface PlayerSetupProps {
  /** Optional authenticated user fallback name. */
  defaultName?: string;
  /** Render condensed horizontal layout vs full standalone card. */
  compact?: boolean;
  /** Primary action handlers when user submits character setup. */
  onCreateRoom?: (player: { playerName: string; avatarId: string }) => void;
  onJoinRoom?: (player: { playerName: string; avatarId: string }) => void;
  onQuickMatch?: (player: { playerName: string; avatarId: string }) => void;
  /** Optional callback used inside modals where only "Save Character" is needed. */
  onSaveOnly?: (player: { playerName: string; avatarId: string }) => void;
  saveLabel?: string;
}

/**
 * Complete "Choose Your Character" onboarding card used before creating,
 * joining, or matchmaking in multiplayer games.
 */
export function PlayerSetup({
  defaultName,
  compact = false,
  onCreateRoom,
  onJoinRoom,
  onQuickMatch,
  onSaveOnly,
  saveLabel = "Save Character",
}: PlayerSetupProps) {
  const { preferences, setPlayerName, setAvatarId } = usePlayerPreferences();
  const { selectedId, bounceKey, selectAvatar, prevAvatar, nextAvatar, randomizeAvatar } =
    useAvatarSelection({
      initialId: preferences.avatarId,
      persistOnSelect: true,
      playSound: preferences.soundEnabled,
    });

  const [nameInput, setNameInput] = useState<string>(
    preferences.playerName || defaultName || ""
  );
  const [nameError, setNameError] = useState<string>("");

  const handleAvatarChange = (nextId: string) => {
    selectAvatar(nextId);
    setAvatarId(nextId);
  };

  const handleNameChange = (value: string) => {
    const trimmedStart = value.slice(0, MAX_PLAYER_NAME_LENGTH + 4);
    setNameInput(trimmedStart);
    if (nameError) setNameError("");
  };

  const handleRandomNickname = () => {
    const next = getRandomNickname(nameInput);
    setNameInput(next);
    setPlayerName(next);
    setNameError("");
  };

  const commitIdentity = (): { playerName: string; avatarId: string } | null => {
    const validation = validatePlayerName(nameInput);
    if (!validation.valid) {
      setNameError(validation.error ?? "Enter a valid player name.");
      return null;
    }
    const cleanName = sanitizePlayerName(nameInput);
    setNameInput(cleanName);
    setPlayerName(cleanName);
    setAvatarId(selectedId);
    return { playerName: cleanName, avatarId: selectedId };
  };

  const charCount = nameInput.trim().length;

  return (
    <section
      aria-label="Choose your character"
      className={[
        "rounded-2xl border border-[#29303D] bg-[#141821]",
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6",
      ].join(" ")}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#BEF43E]">
            <Sparkles size={13} />
            Player Identity
          </div>
          <h2 className="mt-0.5 text-lg font-bold text-[#F5F7FA] sm:text-xl">
            Choose Your Character
          </h2>
          <p className="text-xs text-[#A5ADBD]">
            Pick your avatar, enter your name, and let&apos;s play!
          </p>
        </div>
      </div>

      <div
        className={[
          "grid gap-5",
          compact ? "lg:grid-cols-[240px_1fr]" : "lg:grid-cols-[290px_1fr] lg:items-start",
        ].join(" ")}
      >
        {/* Left: Live animated preview + nickname */}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#29303D] bg-[#0E1118] p-4">
          <AvatarPreview
            avatarId={selectedId}
            playerName={nameInput || "Player"}
            bounceKey={bounceKey}
            compact={compact}
            onPrev={() => {
              const id = prevAvatar();
              setAvatarId(id);
            }}
            onNext={() => {
              const id = nextAvatar();
              setAvatarId(id);
            }}
            onRandomize={() => {
              const id = randomizeAvatar();
              setAvatarId(id);
            }}
          />

          <div className="w-full space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="player-setup-name" className="font-semibold text-[#A5ADBD]">
                Player Name
              </label>
              <span
                className={[
                  "font-mono text-[11px]",
                  charCount < MIN_PLAYER_NAME_LENGTH
                    ? "text-[#F87171]"
                    : charCount >= MAX_PLAYER_NAME_LENGTH
                      ? "text-[#FBBF24]"
                      : "text-[#8993A5]",
                ].join(" ")}
              >
                {charCount}/{MAX_PLAYER_NAME_LENGTH}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                id="player-setup-name"
                type="text"
                value={nameInput}
                maxLength={MAX_PLAYER_NAME_LENGTH}
                placeholder="Enter your player name..."
                onChange={(e) => handleNameChange(e.target.value)}
                onBlur={() => {
                  const clean = sanitizePlayerName(nameInput);
                  if (clean.length >= MIN_PLAYER_NAME_LENGTH) {
                    setNameInput(clean);
                    setPlayerName(clean);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const id = commitIdentity();
                    if (id) {
                      const handler = onSaveOnly ?? onQuickMatch ?? onCreateRoom;
                      handler?.(id);
                    }
                  }
                }}
                className="min-w-0 flex-1 rounded-xl border border-[#29303D] bg-[#141821] px-3 py-2.5 text-sm font-medium text-[#F5F7FA] placeholder:text-[#6B7280] focus:border-[#BEF43E] focus:outline-none"
              />

              <button
                type="button"
                onClick={handleRandomNickname}
                title="Generate random nickname"
                aria-label="Generate random nickname"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#29303D] bg-[#1B202C] text-[#A5ADBD] transition-colors hover:border-[#BEF43E]/60 hover:text-[#BEF43E]"
              >
                <Dices size={17} />
              </button>
            </div>

            {nameError ? (
              <p role="alert" className="text-xs font-medium text-[#F87171]">
                {nameError}
              </p>
            ) : null}
          </div>
        </div>

        {/* Right: 12-avatar grid + room actions */}
        <div className="flex flex-col justify-between gap-4">
          <AvatarSelector
            selectedId={selectedId}
            onSelect={handleAvatarChange}
            compact={compact}
            onRandomize={() => {
              const id = randomizeAvatar();
              setAvatarId(id);
            }}
          />

          {(onCreateRoom || onJoinRoom || onQuickMatch || onSaveOnly) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {onCreateRoom ? (
                <button
                  type="button"
                  onClick={() => {
                    const identity = commitIdentity();
                    if (identity) onCreateRoom(identity);
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#BEF43E] px-4 py-2.5 text-sm font-bold text-[#090B10] transition-colors hover:bg-[#CCFF55]"
                >
                  <Plus size={16} strokeWidth={2.5} />
                  Create Room
                </button>
              ) : null}

              {onJoinRoom ? (
                <button
                  type="button"
                  onClick={() => {
                    const identity = commitIdentity();
                    if (identity) onJoinRoom(identity);
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#29303D] bg-[#1B202C] px-4 py-2.5 text-sm font-semibold text-[#F5F7FA] transition-colors hover:border-[#BEF43E]/60 hover:bg-[#232938]"
                >
                  <Users size={16} className="text-[#BEF43E]" />
                  Join Room
                </button>
              ) : null}

              {onQuickMatch ? (
                <button
                  type="button"
                  onClick={() => {
                    const identity = commitIdentity();
                    if (identity) onQuickMatch(identity);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#BEF43E]/35 bg-[#BEF43E]/12 px-4 py-2.5 text-sm font-semibold text-[#BEF43E] transition-colors hover:bg-[#BEF43E]/20"
                >
                  <Zap size={16} />
                  Quick Match
                </button>
              ) : null}

              {onSaveOnly ? (
                <button
                  type="button"
                  onClick={() => {
                    const identity = commitIdentity();
                    if (identity) onSaveOnly(identity);
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#BEF43E] px-5 py-2.5 text-sm font-bold text-[#090B10] transition-colors hover:bg-[#CCFF55]"
                >
                  {saveLabel}
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
