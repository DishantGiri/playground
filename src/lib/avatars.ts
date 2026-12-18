export type AvatarCategory = "boys" | "girls";

export interface AvatarDefinition {
  id: string;
  name: string;
  path: string;
  category: AvatarCategory;
  alt: string;
  bg: string;
  ring: string;
  fg: string;
}

export const AVATARS: readonly AvatarDefinition[] = [
  // Boys
  {
    id: "ace",
    name: "Ace",
    path: "/avatars/boys/Ace.svg",
    category: "boys",
    alt: "Ace, animated boy gamer avatar wearing yellow headphones",
    bg: "#181C28",
    ring: "#F5C73B",
    fg: "#F5C73B",
  },
  {
    id: "dex",
    name: "Dex",
    path: "/avatars/boys/Dex.svg",
    category: "boys",
    alt: "Dex, animated boy gamer avatar with spiked hair",
    bg: "#191E29",
    ring: "#38BDF8",
    fg: "#38BDF8",
  },
  {
    id: "finn",
    name: "Finn",
    path: "/avatars/boys/Finn.svg",
    category: "boys",
    alt: "Finn, animated boy gamer avatar with cool beanie",
    bg: "#172322",
    ring: "#34D399",
    fg: "#34D399",
  },
  {
    id: "pip",
    name: "Pip",
    path: "/avatars/boys/Pip.svg",
    category: "boys",
    alt: "Pip, animated boy gamer avatar with glasses",
    bg: "#1F2318",
    ring: "#B8F13B",
    fg: "#B8F13B",
  },
  {
    id: "rio",
    name: "Rio",
    path: "/avatars/boys/Rio.svg",
    category: "boys",
    alt: "Rio, animated boy gamer avatar with headband",
    bg: "#261B1D",
    ring: "#FB923C",
    fg: "#FB923C",
  },
  {
    id: "zig",
    name: "Zig",
    path: "/avatars/boys/Zig.svg",
    category: "boys",
    alt: "Zig, animated boy gamer avatar with visor",
    bg: "#1E1B30",
    ring: "#818CF8",
    fg: "#818CF8",
  },
  // Girls
  {
    id: "kiki",
    name: "Kiki",
    path: "/avatars/girls/Kiki.svg",
    category: "girls",
    alt: "Kiki, animated girl gamer avatar with space buns",
    bg: "#26192B",
    ring: "#F472B6",
    fg: "#F472B6",
  },
  {
    id: "lulu",
    name: "Lulu",
    path: "/avatars/girls/Lulu.svg",
    category: "girls",
    alt: "Lulu, animated girl gamer avatar with hair clips",
    bg: "#18232E",
    ring: "#22D3EE",
    fg: "#22D3EE",
  },
  {
    id: "mimi",
    name: "Mimi",
    path: "/avatars/girls/Mimi.svg",
    category: "girls",
    alt: "Mimi, animated girl gamer avatar wearing headphones",
    bg: "#281B22",
    ring: "#FB7185",
    fg: "#FB7185",
  },
  {
    id: "nova",
    name: "Nova",
    path: "/avatars/girls/Nova.svg",
    category: "girls",
    alt: "Nova, animated girl gamer avatar with pink hair",
    bg: "#281721",
    ring: "#EF506E",
    fg: "#EF506E",
  },
  {
    id: "yuki",
    name: "Yuki",
    path: "/avatars/girls/Yuki.svg",
    category: "girls",
    alt: "Yuki, animated girl gamer avatar with pastel bob",
    bg: "#1E1B2E",
    ring: "#A78BFA",
    fg: "#A78BFA",
  },
  {
    id: "zuzu",
    name: "Zuzu",
    path: "/avatars/girls/Zuzu.svg",
    category: "girls",
    alt: "Zuzu, animated girl gamer avatar with sporty style",
    bg: "#192622",
    ring: "#B8F13B",
    fg: "#B8F13B",
  },
];

export const RANDOM_NICKNAMES: readonly string[] = [
  "LazyPotato",
  "NinjaPanda",
  "AngryMomo",
  "CrazyPenguin",
  "SleepyGamer",
  "CaptainBored",
  "PixelFox",
  "TurboTaco",
  "DiscoLlama",
  "NeonWaffle",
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

export function normalizeAvatarId(raw?: string | null): string {
  if (!raw) return AVATARS[0].id;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.startsWith("/avatars/") || cleaned.startsWith("/svg/")) {
    const filename = cleaned.split("/").pop()?.replace(/\.svg$/i, "") || "";
    const byFile = AVATARS.find((a) => a.id === filename);
    if (byFile) return byFile.id;
  }
  const mapped = LEGACY_AVATAR_MAP[cleaned] || cleaned;
  return AVATARS.some((a) => a.id === mapped) ? mapped : AVATARS[0].id;
}

export function isValidAvatarId(id?: string | null): boolean {
  if (!id) return false;
  const clean = id.trim().toLowerCase();
  return AVATARS.some((a) => a.id === clean) || clean in LEGACY_AVATAR_MAP;
}

export function getAvatarById(id?: string | null): AvatarDefinition {
  const norm = normalizeAvatarId(id);
  return AVATARS.find((a) => a.id === norm) || AVATARS[0];
}

export function getAvatarPath(id?: string | null): string {
  if (id && (id.startsWith("/avatars/") || id.startsWith("/svg/"))) {
    return id;
  }
  return getAvatarById(id).path;
}

export function getSeededAvatar(seed?: string | null): AvatarDefinition {
  if (!seed) return AVATARS[0];
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATARS[h % AVATARS.length];
}

export function getRandomAvatarId(excludeId?: string): string {
  const pool = excludeId ? AVATARS.filter((a) => a.id !== excludeId) : AVATARS;
  const list = pool.length > 0 ? pool : AVATARS;
  return list[Math.floor(Math.random() * list.length)].id;
}

export function getRandomNickname(excludeName?: string): string {
  const pool = excludeName
    ? RANDOM_NICKNAMES.filter((n) => n.toLowerCase() !== excludeName.trim().toLowerCase())
    : RANDOM_NICKNAMES;
  const list = pool.length > 0 ? pool : RANDOM_NICKNAMES;
  return list[Math.floor(Math.random() * list.length)];
}

export const MIN_PLAYER_NAME_LENGTH = 2;
export const MAX_PLAYER_NAME_LENGTH = 20;

/**
 * Sanitizes Unicode player names, collapses repeated whitespace, removes control chars,
 * and caps to 20 characters.
 */
export function sanitizePlayerName(raw: string): string {
  return (raw || "")
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_PLAYER_NAME_LENGTH);
}

export function validatePlayerName(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = sanitizePlayerName(raw);
  if (cleaned.length < MIN_PLAYER_NAME_LENGTH) {
    return { valid: false, cleaned, error: `Name must be at least ${MIN_PLAYER_NAME_LENGTH} characters.` };
  }
  if (cleaned.length > MAX_PLAYER_NAME_LENGTH) {
    return { valid: false, cleaned: cleaned.slice(0, MAX_PLAYER_NAME_LENGTH), error: `Name must be ${MAX_PLAYER_NAME_LENGTH} characters or less.` };
  }
  return { valid: true, cleaned };
}
