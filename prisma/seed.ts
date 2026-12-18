import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { ensureDatabaseExists } from "../src/lib/ensureDatabase";
import { CLASSIC_ACTIVITIES } from "../src/lib/classicCatalog";
import { QUIZ_CATALOG } from "../src/lib/quizCatalog";
import { syncImplementedArcadeGamesToDb } from "../src/lib/syncArcadeCatalog";

// ==========================================
// CATALOG-ONLY DATABASE SEEDER
// ==========================================
// Stores ONLY catalog metadata (activities, quiz shells, achievement badges).
// Game logic, quiz questions, and word pools live in TypeScript libraries and
// live APIs (Open Trivia DB, REST Countries, word-lib/random-words, etc.).
// Never seeds fake user accounts or overwrites real player XP/results.

const achievementsData = [
  {
    id: "ach_dots_boxes",
    key: "DOTS_TACTICIAN",
    title: "Dots & Boxes Tactician",
    description: "Claim 10+ squares in a single Dots and Boxes strategy game",
    icon: "🔲",
    category: "GAMES",
    xpReward: 80,
  },
  {
    id: "ach_nine_mens",
    key: "MILL_CONQUEROR",
    title: "Mill Conqueror",
    description: "Form 3 Mills in Nine Men's Morris and reach Phase 3 flying",
    icon: "⚔️",
    category: "GAMES",
    xpReward: 90,
  },
  {
    id: "ach_whack_mole",
    key: "MOLE_SLAYER",
    title: "Mole Slayer",
    description: "Score over 300 points and chain a 5x combo in Whack-a-Mole Arcade",
    icon: "🔨",
    category: "GAMES",
    xpReward: 75,
  },
  {
    id: "ach_sudoku",
    key: "SUDOKU_MASTER",
    title: "Sudoku Master",
    description: "Solve a 9x9 Sudoku puzzle with zero mistakes",
    icon: "🧩",
    category: "GAMES",
    xpReward: 100,
  },
  {
    id: "ach_word_guess",
    key: "WORDLE_GENIUS",
    title: "Wordle Genius",
    description: "Deduce the secret 5-letter Daily Word in 3 guesses or fewer",
    icon: "🔤",
    category: "GAMES",
    xpReward: 100,
  },
  {
    id: "ach_hangman",
    key: "HANGMAN_SURVIVOR",
    title: "Hangman Survivor",
    description: "Solve a Hangman mystery word with zero incorrect guesses",
    icon: "🎪",
    category: "GAMES",
    xpReward: 80,
  },
  {
    id: "ach_geo_detective",
    key: "GEO_EXPLORER",
    title: "World Cartographer",
    description: "Identify 10 countries in Guess the Country without giving up",
    icon: "🌐",
    category: "QUIZZES",
    xpReward: 90,
  },
  {
    id: "ach_fact_blitz",
    key: "FACT_CHECKER",
    title: "Fact Checker",
    description: "Reach an 8x streak in True or False Blitz",
    icon: "⚡",
    category: "QUIZZES",
    xpReward: 80,
  },
  {
    id: "cmuz561ij0027nei01rx1ra8y",
    key: "FIRST_GAME",
    title: "First Game Played",
    description: "Complete any interactive mini-game on Bored?",
    icon: "🎮",
    category: "GAMES",
    xpReward: 50,
  },
  {
    id: "cmuz561jt0029nei0ee43dw45",
    key: "QUIZ_STARTER",
    title: "Quiz Starter",
    description: "Take and complete your first knowledge quiz",
    icon: "🧠",
    category: "QUIZZES",
    xpReward: 50,
  },
  {
    id: "cmuz561kp002bnei0jipu583b",
    key: "PERFECT_SCORE",
    title: "Flawless Mind",
    description: "Score 100% accuracy on any timed quiz",
    icon: "🎯",
    category: "QUIZZES",
    xpReward: 100,
  },
  {
    id: "cmuz561kx002cnei07ekiodz1",
    key: "SPEED_DEMON",
    title: "Speed Demon",
    description: "Hit an elite reaction time under 220ms in the Reflex Test",
    icon: "⚡",
    category: "GAMES",
    xpReward: 75,
  },
  {
    id: "cmuz561l7002dnei0oxqy0pvq",
    key: "MEMORY_MASTER",
    title: "Memory Master",
    description: "Finish the card memory challenge in under 12 moves",
    icon: "🃏",
    category: "GAMES",
    xpReward: 80,
  },
  {
    id: "cmuz561lf002enei0720i4pyv",
    key: "RANDOM_EXPLORER",
    title: "Random Explorer",
    description: "Use the Surprise Me roulette 5 times to discover new activities",
    icon: "🎲",
    category: "EXPLORATION",
    xpReward: 60,
  },
  {
    id: "cmuz561lo002fnei0fxx9z5hm",
    key: "CREATIVE_SOUL",
    title: "Creative Soul",
    description: "Export an artwork from Pixel Art Studio or jam on the Soundboard",
    icon: "🎨",
    category: "CREATIVE",
    xpReward: 50,
  },
  {
    id: "cmuz561lv002gnei0pbzxqri5",
    key: "DAILY_CHAMP",
    title: "Daily Champion",
    description: "Complete your first daily challenge",
    icon: "🏆",
    category: "CHALLENGES",
    xpReward: 100,
  },
  {
    id: "cmuz561m4002hnei08q5hsljg",
    key: "STREAK_7_DAYS",
    title: "Week Warrior",
    description: "Maintain a 7-day daily activity streak",
    icon: "🔥",
    category: "STREAKS",
    xpReward: 250,
  },
  {
    id: "cmuz561mi002jnei0ap13jibv",
    key: "CENTURY_CLUB",
    title: "Boredom Crusher",
    description: "Complete 100 activities across the platform",
    icon: "👑",
    category: "MILESTONES",
    xpReward: 500,
  },
];

async function main() {
  await ensureDatabaseExists();
  console.log("Syncing catalog metadata (zero static game logic or fake user data)...");

  // Remove any legacy static quiz questions previously stored in DB
  await prisma.question.deleteMany();

  // Upsert classic activities without overwriting existing playCounts or user history
  const seenSlugs = new Set<string>();
  for (const act of CLASSIC_ACTIVITIES) {
    if (seenSlugs.has(act.slug)) continue;
    seenSlugs.add(act.slug);
    await prisma.activity.upsert({
      where: { slug: act.slug },
      create: act,
      update: {
        title: act.title,
        description: act.description,
        category: act.category,
        type: act.type,
        thumbnail: act.thumbnail,
        difficulty: act.difficulty,
        estimatedTime: act.estimatedTime,
        points: act.points,
        active: act.active,
      },
    });
  }

  // Sync all implemented Arcade 48 + Exact Match activities
  const syncedCount = await syncImplementedArcadeGamesToDb();
  console.log(`Synced ${seenSlugs.size} classic activities + ${syncedCount} arcade games.`);

  // Upsert Quiz metadata shells only (questions are fetched dynamically via APIs/libraries)
  for (const q of QUIZ_CATALOG) {
    await prisma.quiz.upsert({
      where: { slug: q.slug },
      create: {
        id: q.id,
        slug: q.slug,
        title: q.title,
        description: q.description,
        category: q.category,
        difficulty: q.difficulty,
        timeLimit: q.timeLimit,
        thumbnail: q.thumbnail,
      },
      update: {
        title: q.title,
        description: q.description,
        category: q.category,
        difficulty: q.difficulty,
        timeLimit: q.timeLimit,
        thumbnail: q.thumbnail,
      },
    });
  }
  console.log(`Synced ${QUIZ_CATALOG.length} dynamic quiz metadata shells (0 DB question rows).`);

  // Upsert Achievement definitions
  const seenAchKeys = new Set<string>();
  for (const ach of achievementsData) {
    if (seenAchKeys.has(ach.key)) continue;
    seenAchKeys.add(ach.key);
    await prisma.achievement.upsert({
      where: { key: ach.key },
      create: ach,
      update: {
        title: ach.title,
        description: ach.description,
        icon: ach.icon,
        category: ach.category,
        xpReward: ach.xpReward,
      },
    });
  }
  console.log(`Synced ${seenAchKeys.size} achievement definitions.`);
  console.log("Database catalog sync complete (real users & XP preserved).");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
