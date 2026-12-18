"use client";

import {
  AVATARS,
  getAvatarById,
  getSeededAvatar,
  normalizeAvatarId,
  type AvatarCategory,
  type AvatarDefinition,
} from "./avatars";
import { readPlayerPreferences, writePlayerPreferences } from "./playerPreferences";

export interface AvatarOption {
  id: string;
  label: string;
  group: AvatarCategory;
  src: string;
  bg: string;
  ring: string;
  fg: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = AVATARS.map((a: AvatarDefinition) => ({
  id: a.id,
  label: a.name,
  group: a.category,
  src: a.path,
  bg: a.bg,
  ring: a.ring,
  fg: a.fg,
}));

export { normalizeAvatarId };

export function getAvatarOption(id?: string | null): AvatarOption {
  const found = getAvatarById(id);
  return {
    id: found.id,
    label: found.name,
    group: found.category,
    src: found.path,
    bg: found.bg,
    ring: found.ring,
    fg: found.fg,
  };
}

export function getSeededAvatarOption(seed?: string | null): AvatarOption {
  const found = getSeededAvatar(seed);
  return {
    id: found.id,
    label: found.name,
    group: found.category,
    src: found.path,
    bg: found.bg,
    ring: found.ring,
    fg: found.fg,
  };
}

export function isValidAvatarSvgPath(src?: string | null): boolean {
  if (!src) return false;
  return AVATARS.some((a) => a.path === src || src === `/svg/${a.category}/${a.name}.svg`);
}

const CLIENT_ID_KEY = "bored_tab_client_id";
const ROOM_SESSION_PREFIX = "bored_room_session_";

export function getClientId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let id = sessionStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id =
        "cid_" +
        Math.random().toString(36).slice(2, 10) +
        "_" +
        Date.now().toString(36);
      sessionStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    return "cid_mem_" + Math.random().toString(36).slice(2, 10);
  }
}

export function getSavedPlayerName(): string {
  return readPlayerPreferences().playerName;
}

export function savePlayerName(name: string): void {
  writePlayerPreferences({ playerName: name });
}

export function getSavedAvatar(): string {
  return readPlayerPreferences().avatarId;
}

export function saveAvatar(avatarId: string): void {
  writePlayerPreferences({ avatarId });
}

export interface StoredRoomSession {
  roomCode: string;
  playerToken: string;
  playerNumber: number;
  savedAt?: number;
}

export function saveRoomSession(session: StoredRoomSession): void {
  if (typeof window === "undefined") return;
  try {
    const key = ROOM_SESSION_PREFIX + session.roomCode.toUpperCase();
    const record = { ...session, savedAt: session.savedAt ?? Date.now() };
    sessionStorage.setItem(key, JSON.stringify(record));
  } catch {
    // ignore
  }
}

export function getRoomSession(roomCode: string): StoredRoomSession | null {
  if (typeof window === "undefined" || !roomCode) return null;
  try {
    const key = ROOM_SESSION_PREFIX + roomCode.toUpperCase();
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRoomSession;
    // Expire local tab pointer after 4 hours
    if (parsed.savedAt && Date.now() - parsed.savedAt > 4 * 60 * 60 * 1000) {
      sessionStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearRoomSession(roomCode: string): void {
  if (typeof window === "undefined" || !roomCode) return;
  try {
    const key = ROOM_SESSION_PREFIX + roomCode.toUpperCase();
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function extractRoomCodeClient(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  if (
    trimmed.includes("://") ||
    trimmed.includes("/room/") ||
    trimmed.includes("/multiplayer/join/") ||
    trimmed.includes("room=")
  ) {
    try {
      const normalizedUrl = trimmed.startsWith("http")
        ? trimmed
        : `https://local.host${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
      const url = new URL(normalizedUrl);
      const queryCode = url.searchParams.get("room") || url.searchParams.get("code");
      if (queryCode) {
        return queryCode.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8);
      }
      const match = url.pathname.match(/\/(?:room|multiplayer\/join)\/([A-Za-z0-9_-]+)/i);
      if (match?.[1]) {
        return match[1].replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8);
      }
    } catch {
      const queryMatch = trimmed.match(/[?&]room=([A-Za-z0-9]+)/i);
      if (queryMatch?.[1]) {
        return queryMatch[1].toUpperCase().slice(0, 8);
      }
      const pathMatch = trimmed.match(/\/(?:room|multiplayer\/join)\/([A-Za-z0-9]+)/i);
      if (pathMatch?.[1]) {
        return pathMatch[1].toUpperCase().slice(0, 8);
      }
    }
  }

  return trimmed.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8);
}
