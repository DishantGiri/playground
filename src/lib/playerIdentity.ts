"use client";

export interface AvatarOption {
  id: string;
  label: string;
  bg: string;
  ring: string;
  fg: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: "fox", label: "Vulpix", bg: "#1E293B", ring: "#A3E635", fg: "#A3E635" },
  { id: "bolt", label: "Spark", bg: "#1E1B4B", ring: "#818CF8", fg: "#818CF8" },
  { id: "crown", label: "Monarch", bg: "#272014", ring: "#FBBF24", fg: "#FBBF24" },
  { id: "rocket", label: "Nova", bg: "#162A24", ring: "#22C55E", fg: "#22C55E" },
  { id: "ghost", label: "Phantom", bg: "#261A2E", ring: "#C084FC", fg: "#C084FC" },
  { id: "dragon", label: "Draco", bg: "#2C161B", ring: "#F87171", fg: "#F87171" },
  { id: "prism", label: "Prism", bg: "#14262E", ring: "#38BDF8", fg: "#38BDF8" },
  { id: "cyber", label: "Cyber", bg: "#222619", ring: "#BEF264", fg: "#BEF264" },
];

export function getAvatarOption(id?: string): AvatarOption {
  return AVATAR_OPTIONS.find((a) => a.id === id) || AVATAR_OPTIONS[0];
}

const CLIENT_ID_KEY = "bored_tab_client_id";
const PLAYER_NAME_KEY = "bored_player_name";
const PLAYER_AVATAR_KEY = "bored_player_avatar";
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
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || "";
  } catch {
    return "";
  }
}

export function savePlayerName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = name.trim().slice(0, 20);
    if (trimmed) {
      localStorage.setItem(PLAYER_NAME_KEY, trimmed);
    }
  } catch {
    // ignore storage errors
  }
}

export function getSavedAvatar(): string {
  if (typeof window === "undefined") return "fox";
  try {
    const val = localStorage.getItem(PLAYER_AVATAR_KEY);
    return val && AVATAR_OPTIONS.some((a) => a.id === val) ? val : "fox";
  } catch {
    return "fox";
  }
}

export function saveAvatar(avatarId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PLAYER_AVATAR_KEY, avatarId);
  } catch {
    // ignore
  }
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
