"use client";

import { normalizeAvatarId, sanitizePlayerName } from "./avatars";

export interface PlayerPreferences {
  playerName: string;
  avatarId: string;
  soundEnabled: boolean;
}

const PREFS_KEY = "bored_player_preferences_v1";
const LEGACY_NAME_KEY = "bored_player_name";
const LEGACY_AVATAR_KEY = "bored_player_avatar";
const LEGACY_MUTE_KEY = "bored_sound_muted";

const DEFAULT_PREFS: PlayerPreferences = {
  playerName: "",
  avatarId: "ace",
  soundEnabled: true,
};

export function readPlayerPreferences(): PlayerPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerPreferences>;
      return {
        playerName: sanitizePlayerName(parsed.playerName || localStorage.getItem(LEGACY_NAME_KEY) || ""),
        avatarId: normalizeAvatarId(parsed.avatarId || localStorage.getItem(LEGACY_AVATAR_KEY)),
        soundEnabled:
          typeof parsed.soundEnabled === "boolean"
            ? parsed.soundEnabled
            : localStorage.getItem(LEGACY_MUTE_KEY) !== "true",
      };
    }

    // Migrate cleanly from legacy individual keys
    return {
      playerName: sanitizePlayerName(localStorage.getItem(LEGACY_NAME_KEY) || ""),
      avatarId: normalizeAvatarId(localStorage.getItem(LEGACY_AVATAR_KEY)),
      soundEnabled: localStorage.getItem(LEGACY_MUTE_KEY) !== "true",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writePlayerPreferences(partial: Partial<PlayerPreferences>): PlayerPreferences {
  const current = readPlayerPreferences();
  const next: PlayerPreferences = {
    playerName:
      partial.playerName !== undefined
        ? sanitizePlayerName(partial.playerName)
        : current.playerName,
    avatarId:
      partial.avatarId !== undefined ? normalizeAvatarId(partial.avatarId) : current.avatarId,
    soundEnabled:
      typeof partial.soundEnabled === "boolean" ? partial.soundEnabled : current.soundEnabled,
  };

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      if (next.playerName) localStorage.setItem(LEGACY_NAME_KEY, next.playerName);
      localStorage.setItem(LEGACY_AVATAR_KEY, next.avatarId);
      window.dispatchEvent(new Event("bored-profile-updated"));
    } catch {}
  }

  return next;
}
