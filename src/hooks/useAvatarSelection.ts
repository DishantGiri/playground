"use client";

import { useCallback, useState } from "react";
import {
  AVATARS,
  getAvatarById,
  getRandomAvatarId,
  normalizeAvatarId,
} from "@/lib/avatars";
import { writePlayerPreferences } from "@/lib/playerPreferences";
import { sound } from "@/lib/audio";

export interface UseAvatarSelectionOptions {
  initialId?: string;
  persistOnSelect?: boolean;
  playSound?: boolean;
}

export function useAvatarSelection(
  initialOrOptions: string | UseAvatarSelectionOptions = "ace",
  persistArg = true
) {
  const opts: UseAvatarSelectionOptions =
    typeof initialOrOptions === "string"
      ? { initialId: initialOrOptions, persistOnSelect: persistArg, playSound: true }
      : {
          initialId: initialOrOptions.initialId ?? "ace",
          persistOnSelect: initialOrOptions.persistOnSelect ?? true,
          playSound: initialOrOptions.playSound ?? true,
        };

  const [selectedId, setSelectedId] = useState<string>(() =>
    normalizeAvatarId(opts.initialId)
  );
  const [bounceKey, setBounceKey] = useState(0);

  const selectAvatar = useCallback(
    (nextId: string): string => {
      const norm = normalizeAvatarId(nextId);
      setSelectedId(norm);
      setBounceKey((k) => k + 1);
      if (opts.playSound) sound.playClick();
      if (opts.persistOnSelect) {
        writePlayerPreferences({ avatarId: norm });
      }
      return norm;
    },
    [opts.persistOnSelect, opts.playSound]
  );

  const stepAvatar = useCallback(
    (delta: 1 | -1): string => {
      const curIdx = AVATARS.findIndex((a) => a.id === selectedId);
      const nextIdx =
        curIdx === -1 ? 0 : (curIdx + delta + AVATARS.length) % AVATARS.length;
      return selectAvatar(AVATARS[nextIdx].id);
    },
    [selectedId, selectAvatar]
  );

  const randomizeAvatar = useCallback((): string => {
    return selectAvatar(getRandomAvatarId(selectedId));
  }, [selectedId, selectAvatar]);

  return {
    selectedId,
    avatar: getAvatarById(selectedId),
    bounceKey,
    selectAvatar,
    prevAvatar: (): string => stepAvatar(-1),
    nextAvatar: (): string => stepAvatar(1),
    randomizeAvatar,
  };
}
