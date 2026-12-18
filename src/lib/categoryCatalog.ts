import { CLASSIC_ACTIVITIES } from "./classicCatalog";
import { ARCADE_48_GAMES, EXTRA_ARCADE_GAMES, getActivityPlayUrl } from "./gameRegistry";
import { QUIZ_CATALOG } from "./quizCatalog";
import { MULTIPLAYER_GAMES } from "./multiplayerGames";
import { getActivityImage } from "./activityImages";

export type CategorySlug =
  | "arcade"
  | "puzzle"
  | "word"
  | "quiz"
  | "strategy"
  | "multiplayer"
  | "creative";

export interface CatalogItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  type: string;
  thumbnail: string;
  difficulty: string;
  estimatedTime: string;
  points: number;
  playCount: number;
  rating: number;
  playUrl: string;
  isMultiplayer: boolean;
  isSolo: boolean;
  controls?: string;
}

export interface CategoryMeta {
  slug: CategorySlug;
  name: string;
  shortLabel: string;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  explanation: string;
  relatedCategories: CategorySlug[];
}

const WORD_SLUGS = new Set([
  "daily-word-guess",
  "hangman",
  "typing-test",
  "typing-race",
  "word-chain",
  "draw-and-guess",
]);

const PUZZLE_SLUGS = new Set([
  "sudoku",
  "memory-game",
  "memory-duel",
  "number-guess",
  "sliding-puzzle",
  "memory-sequence",
  "bridge-builder",
  "magnetic-maze",
  "one-brain-two-hands",
  "exact-match",
  "tic-tac-toe",
]);

const STRATEGY_SLUGS = new Set([
  "dots-and-boxes",
  "nine-mens-morris",
  "connect-4",
  "rps-arena",
  "pool-battle",
  "territory-wars",
  "alien-planet-builder",
  "exact-match",
]);

const CREATIVE_FUN_SLUGS = new Set([
  "pixel-art",
  "soundboard",
  "alien-lab",
  "gravity-sandbox",
  "would-you-rather",
  "shower-thoughts",
  "dad-jokes",
  "random-wheel",
  "spend-a-billion",
  "dont-press-the-button",
]);

const QUIZ_EXTRA_SLUGS = new Set(QUIZ_CATALOG.map((q) => q.slug));

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    slug: "arcade",
    name: "Arcade Games",
    shortLabel: "Arcade",
    seoTitle: "Free Arcade Games Online — Quick Browser Challenges",
    metaDescription:
      "Play free arcade games online on Bored?. Test your timing, reflexes, and precision with quick browser games you can launch right away.",
    h1: "Free Arcade Games Online",
    intro:
      "Fast-paced browser arcade games built for quick sessions, responsive keyboard or touch controls, and instant replays.",
    explanation:
      "The arcade collection brings together reflex tests, endless runners, physics launchers, and the Alien Arcade series—each designed to load directly in your browser without downloads.",
    relatedCategories: ["puzzle", "multiplayer", "strategy", "word"],
  },
  {
    slug: "puzzle",
    name: "Puzzle & Brain Games",
    shortLabel: "Puzzle",
    seoTitle: "Free Online Puzzle Games — Logic & Memory Brain Games",
    metaDescription:
      "Play free online puzzle games and brain teasers on Bored?. Solve Sudoku grids, sliding puzzles, memory sequences, and number deduction challenges.",
    h1: "Online Puzzle & Brain Games",
    intro:
      "Sharpen logic, pattern recognition, and short-term memory with browser puzzle games ranging from classic 9x9 Sudoku to magnetic mazes.",
    explanation:
      "Every puzzle loads right in your browser with interactive boards, keyboard/touch input, and replayable rounds whenever you want a focused mental break.",
    relatedCategories: ["word", "strategy", "quiz", "arcade"],
  },
  {
    slug: "word",
    name: "Word & Typing Games",
    shortLabel: "Word",
    seoTitle: "Online Word Games — Free Word Puzzle & Typing Games",
    metaDescription:
      "Play online word games on Bored?, including daily 5-letter word puzzles, Hangman, speed typing tests, word chains, and drawing word games.",
    h1: "Online Word & Vocabulary Games",
    intro:
      "Guess hidden five-letter words, race typing sprints, uncover Hangman clues, or challenge friends in live word chains.",
    explanation:
      "Word games on Bored? combine solo vocabulary puzzles, WPM typing challenges, and real-time multiplayer word modes playable across desktop keyboards and mobile touchscreens.",
    relatedCategories: ["puzzle", "quiz", "multiplayer", "arcade"],
  },
  {
    slug: "quiz",
    name: "Quiz & Trivia Games",
    shortLabel: "Quizzes",
    seoTitle: "Online Quiz Games — Free Trivia & Geography Quizzes",
    metaDescription:
      "Play online quiz games and trivia challenges on Bored?. Test knowledge across science, world flags, countries, cinema, retro culture, and gaming.",
    h1: "Online Quiz & Trivia Games",
    intro:
      "Timed trivia quizzes, world geography challenges, true-or-false streaks, and multiplayer Quiz Battle rooms powered right in your browser.",
    explanation:
      "Each quiz tracks your accuracy and speed across curated and live-fetched question sets, covering general knowledge, flags and capitals, science, cinema, gaming history, and personality prompts.",
    relatedCategories: ["word", "puzzle", "multiplayer", "creative"],
  },
  {
    slug: "strategy",
    name: "Strategy & Board Games",
    shortLabel: "Strategy",
    seoTitle: "Online Strategy Games — Free Browser Board Games",
    metaDescription:
      "Play free online strategy and board games on Bored?. Compete in Dots and Boxes, Connect 4, Nine Men's Morris, Pool Battle, and Territory Wars.",
    h1: "Online Strategy & Board Games",
    intro:
      "Classic tabletop duels and tactical territory battles playable solo against smart AI or head-to-head with friends online.",
    explanation:
      "Outthink opponents by claiming boxes, aligning four-in-a-row discs, forming ancient Morris mills, or expanding colonies across shared grids.",
    relatedCategories: ["multiplayer", "puzzle", "arcade", "word"],
  },
  {
    slug: "multiplayer",
    name: "Multiplayer Games",
    shortLabel: "Multiplayer",
    seoTitle: "Online Multiplayer Games — Play Free 2 Player Browser Games",
    metaDescription:
      "Play online multiplayer games with friends on Bored?. Create a 4-digit room, share an invite link, or queue for quick 1v1 and party matches.",
    h1: "Online Multiplayer Games with Friends",
    intro:
      "Jump into real-time 1v1 duels and group party games with a 4-digit room code, direct invite link, or live quick matchmaking.",
    explanation:
      "Multiplayer rooms sync live game state across browsers with zero downloads—supporting two-player strategy boards, speed duels, quiz battles, and drawing party games.",
    relatedCategories: ["strategy", "arcade", "word", "quiz"],
  },
  {
    slug: "creative",
    name: "Creative & Casual Games",
    shortLabel: "Creative",
    seoTitle: "Creative & Casual Browser Games — Pixel Art, Soundboard & Fun",
    metaDescription:
      "Explore creative and casual browser games on Bored?. Sketch pixel art, mix beats on a synth soundboard, experiment in physics sandboxes, or read jokes.",
    h1: "Creative & Casual Browser Games",
    intro:
      "Relaxed creative toys, interactive physics sandboxes, soundboards, random wheels, and lighthearted prompts with zero timer pressure.",
    explanation:
      "Designed for open-ended breaks, creative activities let you draw pixel sprites, layer sound loops, test gravity objects, or share quick prompts with friends.",
    relatedCategories: ["arcade", "puzzle", "quiz", "word"],
  },
];

export function getCategoryMeta(slug: string): CategoryMeta | undefined {
  return CATEGORY_LIST.find((c) => c.slug === slug);
}

/**
 * Returns the complete, deduplicated catalog built from the real codebase registries.
 */
export function getUnifiedCatalog(): CatalogItem[] {
  const bySlug = new Map<string, CatalogItem>();

  for (const c of CLASSIC_ACTIVITIES) {
    if (bySlug.has(c.slug)) continue;
    const isMpCapable = MULTIPLAYER_GAMES.some(
      (m) => m.id === c.slug || m.soloSlug === c.slug
    );
    bySlug.set(c.slug, {
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      category: c.category,
      type: c.type,
      thumbnail: getActivityImage({ slug: c.slug, thumbnail: c.thumbnail }),
      difficulty: c.difficulty,
      estimatedTime: c.estimatedTime,
      points: c.points,
      playCount: c.playCount,
      rating: c.rating,
      playUrl: getActivityPlayUrl(c),
      isMultiplayer: isMpCapable,
      isSolo: true,
    });
  }

  for (const spec of [...ARCADE_48_GAMES, ...EXTRA_ARCADE_GAMES]) {
    if (!spec.implemented) continue;
    const playUrl = getActivityPlayUrl({
      slug: spec.id,
      category: spec.category,
      type: "MINI_GAME",
    });
    const existing = bySlug.get(spec.id);
    if (existing) {
      bySlug.set(spec.id, {
        ...existing,
        controls: spec.controls,
        isMultiplayer: spec.supportedModes.includes("online") || existing.isMultiplayer,
        isSolo: spec.supportedModes.includes("solo"),
      });
      continue;
    }
    bySlug.set(spec.id, {
      id: `arc-${spec.id}`,
      slug: spec.id,
      title: spec.title,
      description: spec.objective,
      category: spec.category,
      type: "MINI_GAME",
      thumbnail: getActivityImage({ slug: spec.id, thumbnail: spec.thumbnail }),
      difficulty: spec.difficulty,
      estimatedTime: spec.estimatedTime,
      points: spec.points,
      playCount: 0,
      rating: 0,
      playUrl,
      isMultiplayer: spec.supportedModes.includes("online"),
      isSolo: spec.supportedModes.includes("solo"),
      controls: spec.controls,
    });
  }

  for (const q of QUIZ_CATALOG) {
    if (bySlug.has(q.slug)) continue;
    bySlug.set(q.slug, {
      id: q.id,
      slug: q.slug,
      title: q.title,
      description: q.description,
      category: "QUIZ",
      type: "TRIVIA",
      thumbnail: getActivityImage({ slug: q.slug, thumbnail: q.thumbnail }),
      difficulty: q.difficulty,
      estimatedTime: "3 min",
      points: q.pointsPerQuestion * 8,
      playCount: 0,
      rating: 0,
      playUrl: `/quiz/${q.slug}`,
      isMultiplayer: false,
      isSolo: true,
    });
  }

  return Array.from(bySlug.values());
}

export function getGamesByCategory(category: CategorySlug): CatalogItem[] {
  const all = getUnifiedCatalog();

  if (category === "multiplayer") {
    const mpEntries: CatalogItem[] = [];
    const seen = new Set<string>();
    for (const mp of MULTIPLAYER_GAMES) {
      seen.add(mp.id);
      const fromCatalog = all.find((c) => c.slug === mp.id || c.slug === mp.soloSlug);
      mpEntries.push({
        id: `mp-${mp.id}`,
        slug: mp.id,
        title: mp.title,
        description: mp.shortDescription,
        category: "MULTIPLAYER",
        type: "MULTIPLAYER",
        thumbnail: mp.thumbnail,
        difficulty: fromCatalog?.difficulty || "MEDIUM",
        estimatedTime: mp.duration,
        points: fromCatalog?.points || 40,
        playCount: fromCatalog?.playCount || 0,
        rating: fromCatalog?.rating || 0,
        playUrl: `/multiplayer?game=${mp.id}`,
        isMultiplayer: true,
        isSolo: Boolean(mp.soloSlug),
        controls: fromCatalog?.controls,
      });
    }
    for (const item of all) {
      if (item.isMultiplayer && !seen.has(item.slug)) {
        mpEntries.push(item);
      }
    }
    return mpEntries;
  }

  if (category === "quiz") {
    return all.filter(
      (item) =>
        item.category === "QUIZ" ||
        item.type === "TRIVIA" ||
        QUIZ_EXTRA_SLUGS.has(item.slug) ||
        item.slug === "quiz-battle"
    );
  }

  if (category === "word") {
    return all.filter((item) => WORD_SLUGS.has(item.slug));
  }

  if (category === "puzzle") {
    return all.filter((item) => PUZZLE_SLUGS.has(item.slug));
  }

  if (category === "strategy") {
    return all.filter((item) => STRATEGY_SLUGS.has(item.slug));
  }

  if (category === "creative") {
    return all.filter(
      (item) =>
        item.category === "CREATIVE" ||
        item.category === "FUN" ||
        item.category === "RANDOM" ||
        CREATIVE_FUN_SLUGS.has(item.slug)
    );
  }

  // "arcade": skill/action/reflex games excluding pure quizzes/creative/word/strategy-tabletop
  return all.filter(
    (item) =>
      item.category === "GAME" &&
      !WORD_SLUGS.has(item.slug) &&
      !STRATEGY_SLUGS.has(item.slug) &&
      !PUZZLE_SLUGS.has(item.slug)
  );
}

export function getPrimaryCategorySlugForItem(slug: string, category?: string): CategorySlug {
  if (WORD_SLUGS.has(slug)) return "word";
  if (QUIZ_EXTRA_SLUGS.has(slug) || slug === "personality-archetype" || slug === "quiz-battle" || category === "QUIZ") {
    return "quiz";
  }
  if (STRATEGY_SLUGS.has(slug)) return "strategy";
  if (PUZZLE_SLUGS.has(slug)) return "puzzle";
  if (CREATIVE_FUN_SLUGS.has(slug) || category === "CREATIVE" || category === "FUN" || category === "RANDOM") {
    return "creative";
  }
  return "arcade";
}
