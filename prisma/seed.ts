import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { ensureDatabaseExists, resolveDatabaseConfig } from "../src/lib/ensureDatabase";
import { QUIZ_CATALOG } from "../src/lib/dynamicQuizzes";
import { syncImplementedArcadeGamesToDb } from "../src/lib/syncArcadeCatalog";

const dbConfig = resolveDatabaseConfig();

const adapter = new PrismaMariaDb({
  host: dbConfig.host,
  user: dbConfig.user,
  password: dbConfig.password,
  database: dbConfig.database,
  port: dbConfig.port,
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

// ==========================================
// CATALOG-ONLY DATABASE SEEDER
// ==========================================
// Stores ONLY catalog metadata (activities, quiz shells, achievement badges).
// Game logic, quiz questions, and word pools live in TypeScript libraries and
// live APIs (Open Trivia DB, REST Countries, word-lib/random-words, etc.).
// Never seeds fake user accounts or overwrites real player XP/results.

const activitiesData = [
  {
    id: "act_dots_and_boxes",
    title: "Dots and Boxes Strategy",
    slug: "dots-and-boxes",
    description:
      "Tactical territory conquest! Connect dots, claim squares, gain bonus turns, and test your wits against smart heuristic AI or a friend.",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/connect-4.png",
    difficulty: "MEDIUM",
    estimatedTime: "3 min",
    points: 40,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "act_nine_mens_morris",
    title: "Nine Men's Morris",
    slug: "nine-mens-morris",
    description:
      "Ancient strategic mill game! Place pieces, align 3 in a row, capture opposing pieces, and master Phase 3 flying maneuvers.",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/activities/connect-4.png",
    difficulty: "HARD",
    estimatedTime: "5 min",
    points: 50,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "act_whack_a_mole",
    title: "Whack-a-Mole Arcade",
    slug: "whack-a-mole",
    description:
      "High-octane reflex arcade! Tap moles before they duck, chain combo multipliers, hit golden moles, and dodge bomb traps.",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/activities/click-frenzy.jpg",
    difficulty: "EASY",
    estimatedTime: "1 min",
    points: 30,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "act_sudoku",
    title: "Sudoku Master",
    slug: "sudoku",
    description:
      "Authentic 9x9 backtracking logic puzzle generator with unique solutions, pencil candidate notes, instant conflict highlighting, and 4 difficulty tiers.",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/number-guess.png",
    difficulty: "HARD",
    estimatedTime: "5 min",
    points: 45,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "act_daily_word_guess",
    title: "Daily Word Guess",
    slug: "daily-word-guess",
    description:
      "Wordle-style vocabulary deduction! Guess the hidden 5-letter word in 6 attempts with color feedback, streaks, and shareable result tiles.",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/typing-sprint.png",
    difficulty: "MEDIUM",
    estimatedTime: "3 min",
    points: 35,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "act_hangman",
    title: "Hangman Word Mystery",
    slug: "hangman",
    description:
      "Classic vocabulary deduction! Guess letters before the 6-stage gallows completes.",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/activities/impossible-quiz.jpg",
    difficulty: "MEDIUM",
    estimatedTime: "2 min",
    points: 30,
    playCount: 0,
    rating: 4.7,
    active: true,
  },
  {
    id: "act_general_knowledge_quiz",
    title: "General Knowledge Arena",
    slug: "general-knowledge-quiz",
    description:
      "Live trivia showdown powered by Open Trivia DB across science, geography, history, and culture with Easy, Medium, and Hard modes.",
    category: "QUIZ",
    type: "TRIVIA",
    thumbnail: "/images/activities/general-knowledge-blitz.jpg",
    difficulty: "MEDIUM",
    estimatedTime: "3 min",
    points: 40,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "act_flag_country_quiz",
    title: "Flag & Country Quiz",
    slug: "flag-country-quiz",
    description:
      "Identify world flags and sovereign nations across dual challenge modes using live country data.",
    category: "QUIZ",
    type: "TRIVIA",
    thumbnail: "/images/activities/guess-the-country.png",
    difficulty: "MEDIUM",
    estimatedTime: "2 min",
    points: 35,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "act_science_quiz",
    title: "Science & Nature Quiz",
    slug: "science-quiz",
    description:
      "Explore physics, chemistry, biology, and astronomy with live Open Trivia DB challenges.",
    category: "QUIZ",
    type: "TRIVIA",
    thumbnail: "/images/activities/impossible-quiz.jpg",
    difficulty: "HARD",
    estimatedTime: "3 min",
    points: 40,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "act_guess_the_country",
    title: "Guess the Country",
    slug: "guess-the-country",
    description:
      "Cartographic detective game! Recognize nations through territory silhouettes, capitals, and live geography clues.",
    category: "QUIZ",
    type: "GUESSING_GAME",
    thumbnail: "/images/activities/guess-the-country.png",
    difficulty: "HARD",
    estimatedTime: "3 min",
    points: 45,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "act_true_or_false",
    title: "True or False Fact Blitz",
    slug: "true-or-false",
    description:
      "Rapid-fire true or false trivia powered dynamically by Open Trivia DB and algorithmic logic verification.",
    category: "QUIZ",
    type: "FACT",
    thumbnail: "/images/activities/reaction-test.jpg",
    difficulty: "EASY",
    estimatedTime: "2 min",
    points: 30,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "cmuz561680004nei0ffnhej3d",
    title: "How Fast Are Your Reflexes?",
    slug: "reaction-test",
    description:
      "Test your raw reaction speed in milliseconds when the color shifts. Can you beat the 200ms human reflex threshold?",
    category: "GAME",
    type: "REACTION_TEST",
    thumbnail: "/images/activities/reaction-test.jpg",
    difficulty: "MEDIUM",
    estimatedTime: "1 min",
    points: 25,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "cmuz5616q0005nei0zs60bzp1",
    title: "Can You Remember These Cards?",
    slug: "memory-game",
    description:
      "Flip cards, match pairs, and test your photographic memory! Solo, pass-and-play, and cross-device online multiplayer.",
    category: "GAME",
    type: "MEMORY_GAME",
    thumbnail: "/images/activities/memory-game.jpg",
    difficulty: "MEDIUM",
    estimatedTime: "2 min",
    points: 30,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "cmuz561750006nei0o99ntli2",
    title: "Guess the Secret Number",
    slug: "number-guess",
    description:
      "A mysterious number between 1 and 100 is chosen. Use hotter/colder hints to guess it in as few tries as possible.",
    category: "GAME",
    type: "GUESSING_GAME",
    thumbnail: "/images/activities/number-guess.jpg",
    difficulty: "EASY",
    estimatedTime: "1 min",
    points: 20,
    playCount: 0,
    rating: 4.7,
    active: true,
  },
  {
    id: "cmuz5617f0007nei01m0126vn",
    title: "Speed Typing Sprint",
    slug: "typing-test",
    description:
      "Test your words-per-minute (WPM) and accuracy against dynamically generated word passages.",
    category: "GAME",
    type: "TYPING_TEST",
    thumbnail: "/images/activities/typing-test.jpg",
    difficulty: "HARD",
    estimatedTime: "2 min",
    points: 35,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "cmuz5617r0008nei0szrhb0h4",
    title: "Would You Rather? Impossible Choices",
    slug: "would-you-rather",
    description:
      "Face excruciating dilemmas and see how your choices compare with other players.",
    category: "FUN",
    type: "WOULD_YOU_RATHER",
    thumbnail: "/images/activities/would-you-rather.jpg",
    difficulty: "EASY",
    estimatedTime: "2 min",
    points: 15,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "cmuz561850009nei0aa5sqi9k",
    title: "Pixel Art Studio",
    slug: "pixel-art",
    description:
      "Unleash your creativity on an 8-bit retro canvas! Draw sprites, select vibrant palettes, and download your artwork.",
    category: "CREATIVE",
    type: "PIXEL_ART",
    thumbnail: "/images/activities/pixel-art.png",
    difficulty: "EASY",
    estimatedTime: "4 min",
    points: 40,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "cmuz5618k000anei09s565hg4",
    title: "Lo-Fi Synth & Soundboard",
    slug: "soundboard",
    description:
      "Trigger 16 interactive soundboard pads powered by Howler.js with per-pad volume, loop toggles, mute, and keyboard shortcuts.",
    category: "CREATIVE",
    type: "SOUNDBOARD",
    thumbnail: "/images/activities/soundboard.jpg",
    difficulty: "EASY",
    estimatedTime: "3 min",
    points: 30,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "cmuz5618w000bnei0q95voq7k",
    title: "Shower Thoughts & Mindblown Facts",
    slug: "shower-thoughts",
    description:
      "Explore paradoxical thoughts and bizarre facts that will genuinely alter how you look at the universe today.",
    category: "RANDOM",
    type: "FACT",
    thumbnail: "/images/activities/shower-thoughts.jpg",
    difficulty: "EASY",
    estimatedTime: "1 min",
    points: 15,
    playCount: 0,
    rating: 4.7,
    active: true,
  },
  {
    id: "cmuz5619a000cnei0jqbczxdi",
    title: "Dad Joke & Pun Generator",
    slug: "dad-jokes",
    description:
      "Live batched dad jokes and puns fetched from icanhazdadjoke and Official Joke API.",
    category: "FUN",
    type: "JOKE_GEN",
    thumbnail: "/images/activities/dad-jokes.jpg",
    difficulty: "EASY",
    estimatedTime: "1 min",
    points: 15,
    playCount: 0,
    rating: 4.6,
    active: true,
  },
  {
    id: "cmuz5619l000dnei06bdms99o",
    title: "What Type of Bored Soul Are You?",
    slug: "personality-archetype",
    description:
      "A fast 5-question psychological archetype test. Are you the Chaos Gremlin, the Brainiac, or the Chill Sloth?",
    category: "QUIZ",
    type: "PERSONALITY_TEST",
    thumbnail: "/images/activities/personality-archetype.jpg",
    difficulty: "EASY",
    estimatedTime: "2 min",
    points: 40,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "cmuz5619v000enei0bav36oux",
    title: "The 10-Second Click Frenzy",
    slug: "click-frenzy",
    description:
      "How many times can you click in exactly 10 seconds? Test your jitter click and CPS (clicks per second).",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/activities/click-frenzy.jpg",
    difficulty: "EASY",
    estimatedTime: "10 sec",
    points: 20,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "cmuz561a2000fnei0kwanff1t",
    title: "Bizarre Dilemmas & Random Wheel",
    slug: "random-wheel",
    description:
      "Spin the digital wheel of spontaneous challenges with physics-based momentum.",
    category: "RANDOM",
    type: "RANDOM_GENERATOR",
    thumbnail: "/images/activities/random-wheel.jpg",
    difficulty: "MEDIUM",
    estimatedTime: "2 min",
    points: 25,
    playCount: 0,
    rating: 4.5,
    active: true,
  },
  {
    id: "cmuz561ab000gnei0yqk28mnj",
    title: "Quick General Knowledge Blitz",
    slug: "general-knowledge-blitz",
    description:
      "Rapid-fire general knowledge trivia powered live by Open Trivia DB.",
    category: "QUIZ",
    type: "TRIVIA",
    thumbnail: "/images/activities/general-knowledge-blitz.jpg",
    difficulty: "MEDIUM",
    estimatedTime: "3 min",
    points: 50,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
  {
    id: "cmuz561ai000hnei0y6xsfi4y",
    title: "The Impossible Logic Quiz",
    slug: "impossible-quiz",
    description:
      "Hard Open Trivia DB questions combined with procedurally generated logic and math riddles.",
    category: "QUIZ",
    type: "TRIVIA",
    thumbnail: "/images/activities/impossible-quiz.jpg",
    difficulty: "HARD",
    estimatedTime: "4 min",
    points: 60,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "cmuz561ap000inei0qmbh0zes",
    title: "Guess the Country Flag & Capital",
    slug: "guess-the-country",
    description:
      "Recognize world flags, capitals, and borders powered dynamically by live country data.",
    category: "QUIZ",
    type: "TRIVIA",
    thumbnail: "/images/activities/guess-the-country.png",
    difficulty: "MEDIUM",
    estimatedTime: "3 min",
    points: 45,
    playCount: 0,
    rating: 4.7,
    active: true,
  },
  {
    id: "cmuz561ax000jnei0umwgv97w",
    title: "Ultimate 90s & 2000s Nostalgia Quiz",
    slug: "nostalgia-quiz",
    description:
      "Music, retro video games, and pop history pulled live from Open Trivia DB.",
    category: "QUIZ",
    type: "TRIVIA",
    thumbnail: "/images/activities/nostalgia-quiz.jpg",
    difficulty: "EASY",
    estimatedTime: "3 min",
    points: 35,
    playCount: 0,
    rating: 4.8,
    active: true,
  },
  {
    id: "cmuzdqi6l0000d8i02m60cuyk",
    title: "Connect 4 Battles",
    slug: "connect-4",
    description:
      "Drop discs into 7 columns and connect 4 in a line! Play solo vs AI, pass-and-play, or live online multiplayer.",
    category: "GAME",
    type: "MINI_GAME",
    thumbnail: "/images/activities/connect-4.png",
    difficulty: "MEDIUM",
    estimatedTime: "2 min",
    points: 40,
    playCount: 0,
    rating: 4.9,
    active: true,
  },
];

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
  for (const act of activitiesData) {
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
