"use client";

export interface AvatarOption {
  id: string;
  label: string;
  group: "boys" | "girls";
  src: string;
  bg: string;
  ring: string;
  fg: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  // Boys
  { id: "ace", label: "Ace", group: "boys", src: "/svg/boys/Ace.svg", bg: "#181C28", ring: "#F5C73B", fg: "#F5C73B" },
  { id: "dex", label: "Dex", group: "boys", src: "/svg/boys/Dex.svg", bg: "#191E29", ring: "#38BDF8", fg: "#38BDF8" },
  { id: "finn", label: "Finn", group: "boys", src: "/svg/boys/Finn.svg", bg: "#172322", ring: "#34D399", fg: "#34D399" },
  { id: "pip", label: "Pip", group: "boys", src: "/svg/boys/Pip.svg", bg: "#1F2318", ring: "#B8F13B", fg: "#B8F13B" },
  { id: "rio", label: "Rio", group: "boys", src: "/svg/boys/Rio.svg", bg: "#261B1D", ring: "#FB923C", fg: "#FB923C" },
  { id: "zig", label: "Zig", group: "boys", src: "/svg/boys/Zig.svg", bg: "#1E1B30", ring: "#818CF8", fg: "#818CF8" },
  // Girls
  { id: "kiki", label: "Kiki", group: "girls", src: "/svg/girls/Kiki.svg", bg: "#26192B", ring: "#F472B6", fg: "#F472B6" },
  { id: "lulu", label: "Lulu", group: "girls", src: "/svg/girls/Lulu.svg", bg: "#18232E", ring: "#22D3EE", fg: "#22D3EE" },
  { id: "mimi", label: "Mimi", group: "girls", src: "/svg/girls/Mimi.svg", bg: "#281B22", ring: "#FB7185", fg: "#FB7185" },
  { id: "nova", label: "Nova", group: "girls", src: "/svg/girls/Nova.svg", bg: "#281721", ring: "#EF506E", fg: "#EF506E" },
  { id: "yuki", label: "Yuki", group: "girls", src: "/svg/girls/Yuki.svg", bg: "#1E1B2E", ring: "#A78BFA", fg: "#A78BFA" },
  { id: "zuzu", label: "Zuzu", group: "girls", src: "/svg/girls/Zuzu.svg", bg: "#192622", ring: "#B8F13B", fg: "#B8F13B" },
];

const LEGACY_AVATAR_MAP: Record<string, string> = {
  fox: "ace",
  bolt: "nova",
  crown: "zig",
  rocket: "rio",
  ghost: "yuki",
  dragon: "dex",
  prism: "lulu",
  cyber: "pip",
};

export function normalizeAvatarId(id?: string | null): string {
  if (!id) return "ace";
  const lower = id.trim().toLowerCase();
  if (lower.startsWith("/svg/")) {
    const found = AVATAR_OPTIONS.find((a) => a.src.toLowerCase() === lower);
    if (found) return found.id;
  }
  const mapped = LEGACY_AVATAR_MAP[lower] || lower;
  return AVATAR_OPTIONS.some((a) => a.id === mapped) ? mapped : "ace";
}

export function getAvatarOption(id?: string | null): AvatarOption {
  const norm = normalizeAvatarId(id);
  return AVATAR_OPTIONS.find((a) => a.id === norm) || AVATAR_OPTIONS[0];
}

export function getSeededAvatarOption(seed?: string | null): AvatarOption {
  if (!seed) return AVATAR_OPTIONS[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_OPTIONS[hash % AVATAR_OPTIONS.length];
}

export function isValidAvatarSvgPath(src?: string | null): boolean {
  if (!src) return false;
  return AVATAR_OPTIONS.some((a) => a.src === src);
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
  if (typeof window === "undefined") return "ace";
  try {
    const val = localStorage.getItem(PLAYER_AVATAR_KEY);
    return normalizeAvatarId(val);
  } catch {
    return "ace";
  }
}

export function saveAvatar(avatarId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PLAYER_AVATAR_KEY, normalizeAvatarId(avatarId));
    window.dispatchEvent(new Event("bored-profile-updated"));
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
