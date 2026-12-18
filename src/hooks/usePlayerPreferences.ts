"use client";

import { useCallback, useEffect, useState } from "react";
import {
  readPlayerPreferences,
  writePlayerPreferences,
  type PlayerPreferences,
} from "@/lib/playerPreferences";
import { sound } from "@/lib/audio";

export function usePlayerPreferences() {
  const [prefs, setPrefs] = useState<PlayerPreferences>(() => ({
    playerName: "",
    avatarId: "ace",
    soundEnabled: true,
  }));

  useEffect(() => {
    const sync = () => setPrefs(readPlayerPreferences());
    queueMicrotask(sync);
    window.addEventListener("bored-profile-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("bored-profile-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updatePreferences = useCallback((partial: Partial<PlayerPreferences>) => {
    const updated = writePlayerPreferences(partial);
    setPrefs(updated);
    if (typeof partial.soundEnabled === "boolean") {
      sound.setMuted(!partial.soundEnabled);
    }
    return updated;
  }, []);

  return {
    preferences: prefs,
    setPlayerName: useCallback(
      (name: string) => updatePreferences({ playerName: name }),
      [updatePreferences]
    ),
    setAvatarId: useCallback(
      (avatarId: string) => updatePreferences({ avatarId }),
      [updatePreferences]
    ),
    setSoundEnabled: useCallback(
      (soundEnabled: boolean) => updatePreferences({ soundEnabled }),
      [updatePreferences]
    ),
    updatePreferences,
  };
}
