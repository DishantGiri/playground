import { MultiplayerGameType, VALID_GAME_TYPES, GAME_TITLES } from "@/lib/multiplayerShared";
import { getActivityImage } from "@/lib/activityImages";

export type MultiplayerCategory = "Strategy" | "Puzzle" | "Speed" | "Memory" | "Party";

export interface MultiplayerGameMeta {
  id: MultiplayerGameType;
  title: string;
  shortDescription: string;
  category: MultiplayerCategory;
  players: number;
  playersLabel: string;
  badge: string;
  duration: string;
  durationMinutes: number;
  thumbnail: string;
  soloSlug: string | null;
  popularityRank: number;
}

const GAME_META_MAP: Record<
  MultiplayerGameType,
  Omit<MultiplayerGameMeta, "id" | "title" | "thumbnail">
> = {
  "dots-and-boxes": {
    shortDescription: "Claim edges and complete more boxes than your opponent.",
    category: "Strategy",
    players: 2,
    playersLabel: "2 Players",
    badge: "1v1",
    duration: "3–5 min",
    durationMinutes: 4,
    soloSlug: "dots-and-boxes",
    popularityRank: 1,
  },
  "connect-4": {
    shortDescription: "Drop colored discs into 7 columns and align 4 in a row.",
    category: "Strategy",
    players: 2,
    playersLabel: "2 Players",
    badge: "1v1",
    duration: "2–4 min",
    durationMinutes: 3,
    soloSlug: "connect-4",
    popularityRank: 2,
  },
  "nine-mens-morris": {
    shortDescription: "Form strategic mills on the 24-point board and capture pieces.",
    category: "Strategy",
    players: 2,
    playersLabel: "2 Players",
    badge: "1v1",
    duration: "5 min",
    durationMinutes: 5,
    soloSlug: "nine-mens-morris",
    popularityRank: 3,
  },
  "memory-duel": {
    shortDescription: "Flip matching cards turn by turn to collect the most pairs.",
    category: "Memory",
    players: 2,
    playersLabel: "2 Players",
    badge: "1v1",
    duration: "2–3 min",
    durationMinutes: 2.5,
    soloSlug: "memory-game",
    popularityRank: 4,
  },
  "tic-tac-toe": {
    shortDescription: "Fast head-to-head 3×3 grid duel where every move counts.",
    category: "Puzzle",
    players: 2,
    playersLabel: "2 Players",
    badge: "1v1",
    duration: "1 min",
    durationMinutes: 1,
    soloSlug: null,
    popularityRank: 5,
  },
  "quiz-battle": {
    shortDescription:"Race to answer ten questions. Fast correct answers earn bonus points.",
    category:"Puzzle",players:20,playersLabel:"2–20 Players",badge:"Party",duration:"3 min",durationMinutes:3,soloSlug:null,popularityRank:9,
  },
  "bomb-pass": {
    shortDescription:"Get the answer right to pass the orb before it pops.",
    category:"Speed",players:10,playersLabel:"2–10 Players",badge:"Party",duration:"3 min",durationMinutes:3,soloSlug:null,popularityRank:10,
  },
  "rps-arena": {
    shortDescription: "Lock in a secret move. Win five rounds to claim the match.",
    category: "Strategy", players: 2, playersLabel: "2 Players", badge: "1v1",
    duration: "2 min", durationMinutes: 2, soloSlug: null, popularityRank: 8,
  },
  "reaction-duel": {
    shortDescription: "Both players ready up, wait for GO, and tap faster than your rival.",
    category: "Speed",
    players: 2,
    playersLabel: "2 Players",
    badge: "1v1",
    duration: "1–2 min",
    durationMinutes: 1.5,
    soloSlug: "reaction-test",
    popularityRank: 6,
  },
  "number-guess": {
    shortDescription: "Crack the secret number first using hot and cold clues.",
    category: "Puzzle",
    players: 2,
    playersLabel: "2 Players",
    badge: "1v1",
    duration: "2 min",
    durationMinutes: 2,
    soloSlug: "number-guess",
    popularityRank: 7,
  },
  "find-the-imposter": {
    shortDescription: "Give subtle one-word clues and spot the imposter before voting ends.",
    category: "Party",
    players: 12,
    playersLabel: "3–12 Players",
    badge: "Party",
    duration: "4 min",
    durationMinutes: 4,
    soloSlug: null,
    popularityRank: 11,
  },
  "typing-race": {
    shortDescription: "Sprint word-for-word against rivals with live WPM gauges.",
    category: "Speed",
    players: 8,
    playersLabel: "2–8 Players",
    badge: "Race",
    duration: "2 min",
    durationMinutes: 2,
    soloSlug: null,
    popularityRank: 12,
  },
  "word-chain": {
    shortDescription: "Chain valid English words starting with your rival's ending letter.",
    category: "Party",
    players: 10,
    playersLabel: "2–10 Players",
    badge: "Word",
    duration: "3 min",
    durationMinutes: 3,
    soloSlug: null,
    popularityRank: 13,
  },
  "two-truths-and-a-lie": {
    shortDescription: "Write three statements and fool opponents into picking a truth.",
    category: "Party",
    players: 12,
    playersLabel: "3–12 Players",
    badge: "Party",
    duration: "4 min",
    durationMinutes: 4,
    soloSlug: null,
    popularityRank: 14,
  },
  "emoji-movie-challenge": {
    shortDescription: "Decode classic movies from emoji clues faster than other players.",
    category: "Puzzle",
    players: 10,
    playersLabel: "2–10 Players",
    badge: "Quiz",
    duration: "3 min",
    durationMinutes: 3,
    soloSlug: "emoji-movie-challenge",
    popularityRank: 15,
  },
  "draw-and-guess": {
    shortDescription: "Sketch the secret word live on canvas while friends race to guess it.",
    category: "Party",
    players: 12,
    playersLabel: "3–12 Players",
    badge: "Party",
    duration: "4 min",
    durationMinutes: 4,
    soloSlug: null,
    popularityRank: 16,
  },
  "guess-the-location": {
    shortDescription: "Pin famous world & Himalayan landmarks accurately using geographic clues.",
    category: "Puzzle",
    players: 8,
    playersLabel: "2–8 Players",
    badge: "Map",
    duration: "3 min",
    durationMinutes: 3,
    soloSlug: "guess-the-location",
    popularityRank: 17,
  },
};

export const MULTIPLAYER_GAMES: MultiplayerGameMeta[] = VALID_GAME_TYPES.map((id, idx) => {
  const meta = GAME_META_MAP[id];
  return {
    id,
    title: GAME_TITLES[id] || id.replace(/-/g, " "),
    shortDescription: meta?.shortDescription || "Challenge a friend or online rival head-to-head.",
    category: meta?.category || "Strategy",
    players: meta?.players || 2,
    playersLabel: meta?.playersLabel || "2 Players",
    badge: meta?.badge || "1v1",
    duration: meta?.duration || "3 min",
    durationMinutes: meta?.durationMinutes || 3,
    thumbnail: getActivityImage({ slug: meta?.soloSlug || id }),
    soloSlug: meta?.soloSlug ?? null,
    popularityRank: meta?.popularityRank ?? idx + 1,
  };
});

// Prefer canonical thumbnail for tic-tac-toe cleanly
for (const g of MULTIPLAYER_GAMES) {
  if (g.id === "tic-tac-toe") {
    g.thumbnail = "/images/thumbs/tic-tac-toe.webp";
  }
}

export function getMultiplayerGame(id: MultiplayerGameType | string): MultiplayerGameMeta {
  return (
    MULTIPLAYER_GAMES.find((g) => g.id === id) ||
    MULTIPLAYER_GAMES[0]
  );
}

export function getDynamicCategories(games: MultiplayerGameMeta[]): { label: string; value: string }[] {
  const cats = new Set<string>();
  const has1v1 = games.some((g) => g.players === 2);
  games.forEach((g) => cats.add(g.category));

  const ordered: { label: string; value: string }[] = [{ label: "All Games", value: "ALL" }];
  if (has1v1) ordered.push({ label: "1v1 Duels", value: "1V1" });
  const order: MultiplayerCategory[] = ["Strategy", "Puzzle", "Speed", "Memory", "Party"];
  for (const c of order) {
    if (cats.has(c)) {
      ordered.push({ label: c, value: c });
    }
  }
  return ordered;
}
