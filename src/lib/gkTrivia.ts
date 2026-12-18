import {
  getQuestions,
  QuestionDifficulties,
  QuestionTypes,
  Session,
  type Question as OpenTdbQuestion,
} from "open-trivia-db";

export type GkDifficulty = "easy" | "medium" | "hard" | "mixed";
export type GkConcreteDifficulty = "easy" | "medium" | "hard";

export type GkCategoryKey =
  | "all"
  | "general"
  | "science"
  | "computers"
  | "math"
  | "geography"
  | "history"
  | "movies"
  | "music"
  | "games"
  | "sports"
  | "animals"
  | "vehicles";

export interface GkCategoryOption {
  key: GkCategoryKey;
  label: string;
  openTdbId?: number;
}

export const GK_CATEGORIES: GkCategoryOption[] = [
  { key: "all", label: "All Topics" },
  { key: "general", label: "General Knowledge", openTdbId: 9 },
  { key: "science", label: "Science & Nature", openTdbId: 17 },
  { key: "computers", label: "Computers", openTdbId: 18 },
  { key: "math", label: "Mathematics", openTdbId: 19 },
  { key: "geography", label: "Geography", openTdbId: 22 },
  { key: "history", label: "History", openTdbId: 23 },
  { key: "movies", label: "Movies", openTdbId: 11 },
  { key: "music", label: "Music", openTdbId: 12 },
  { key: "games", label: "Video Games", openTdbId: 15 },
  { key: "sports", label: "Sports", openTdbId: 21 },
  { key: "animals", label: "Animals", openTdbId: 27 },
  { key: "vehicles", label: "Vehicles", openTdbId: 28 },
];

export interface GkQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  category: string;
  difficulty: GkConcreteDifficulty;
  source: "opentdb" | "curated";
}

interface CuratedEntry {
  question: string;
  options: [string, string, string, string];
  correctAnswer: number;
  explanation: string;
  categoryKey: Exclude<GkCategoryKey, "all">;
  categoryLabel: string;
  difficulty: GkConcreteDifficulty;
}

export const CURATED_GK_BANK: CuratedEntry[] = [
  // EASY
  {
    question: "What is the only mammal capable of true sustained flight?",
    options: ["Flying Squirrel", "Bat", "Sugar Glider", "Colugo"],
    correctAnswer: 1,
    explanation: "Bats have membranous wings allowing true sustained aerodynamic flight.",
    categoryKey: "animals",
    categoryLabel: "Animals",
    difficulty: "easy",
  },
  {
    question: "What is the capital city of Australia?",
    options: ["Sydney", "Melbourne", "Canberra", "Brisbane"],
    correctAnswer: 2,
    explanation: "Canberra was chosen as a compromise between rivals Sydney and Melbourne in 1908.",
    categoryKey: "geography",
    categoryLabel: "Geography",
    difficulty: "easy",
  },
  {
    question: "Who invented the World Wide Web in 1989 while working at CERN?",
    options: ["Tim Berners-Lee", "Bill Gates", "Steve Jobs", "Alan Turing"],
    correctAnswer: 0,
    explanation: "Sir Tim Berners-Lee created the World Wide Web in 1989.",
    categoryKey: "computers",
    categoryLabel: "Computers",
    difficulty: "easy",
  },
  {
    question: "What is the hardest naturally occurring mineral on Earth?",
    options: ["Titanium", "Diamond", "Graphene", "Tungsten"],
    correctAnswer: 1,
    explanation: "Diamond ranks 10 out of 10 on the Mohs hardness scale.",
    categoryKey: "science",
    categoryLabel: "Science & Nature",
    difficulty: "easy",
  },
  {
    question: "In which year did the RMS Titanic sink in the North Atlantic?",
    options: ["1905", "1912", "1918", "1923"],
    correctAnswer: 1,
    explanation: "The Titanic sank on April 14–15, 1912 during its maiden voyage.",
    categoryKey: "history",
    categoryLabel: "History",
    difficulty: "easy",
  },
  {
    question: "Which sea is famous as one of the saltiest natural lakes on Earth?",
    options: ["Dead Sea", "Red Sea", "Baltic Sea", "Mediterranean Sea"],
    correctAnswer: 0,
    explanation: "The Dead Sea is nearly ten times saltier than normal ocean water.",
    categoryKey: "geography",
    categoryLabel: "Geography",
    difficulty: "easy",
  },
  {
    question: "Who painted 'The Starry Night' in 1889?",
    options: ["Pablo Picasso", "Vincent van Gogh", "Claude Monet", "Salvador Dali"],
    correctAnswer: 1,
    explanation: "Vincent van Gogh painted The Starry Night at Saint-Remy-de-Provence.",
    categoryKey: "general",
    categoryLabel: "General Knowledge",
    difficulty: "easy",
  },
  {
    question: "What is the primary gas found in Earth's atmosphere?",
    options: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"],
    correctAnswer: 2,
    explanation: "Nitrogen makes up roughly 78% of dry Earth air.",
    categoryKey: "science",
    categoryLabel: "Science & Nature",
    difficulty: "easy",
  },
  {
    question: "Which ancient civilization built Machu Picchu in the Andes?",
    options: ["Aztec", "Maya", "Inca", "Olmec"],
    correctAnswer: 2,
    explanation: "The Inca Empire built Machu Picchu around 1450 AD.",
    categoryKey: "history",
    categoryLabel: "History",
    difficulty: "easy",
  },
  {
    question: "How many sides does a standard hexagon have?",
    options: ["5", "6", "7", "8"],
    correctAnswer: 1,
    explanation: "Hexa- comes from the Greek word for six.",
    categoryKey: "math",
    categoryLabel: "Mathematics",
    difficulty: "easy",
  },
  {
    question: "Which fast yellow arcade character gobbles dots while dodging ghosts?",
    options: ["Sonic", "Pac-Man", "Kirby", "Pikachu"],
    correctAnswer: 1,
    explanation: "Namco released Pac-Man in arcades in 1980.",
    categoryKey: "games",
    categoryLabel: "Video Games",
    difficulty: "easy",
  },
  {
    question: "How many players are on a standard soccer team on the field at once?",
    options: ["9", "10", "11", "12"],
    correctAnswer: 2,
    explanation: "Each soccer team fields 11 players including the goalkeeper.",
    categoryKey: "sports",
    categoryLabel: "Sports",
    difficulty: "easy",
  },

  // MEDIUM
  {
    question: "Which planet in our solar system currently has the most confirmed moons?",
    options: ["Jupiter", "Saturn", "Uranus", "Neptune"],
    correctAnswer: 1,
    explanation: "Saturn leads with more than 140 confirmed natural satellites.",
    categoryKey: "science",
    categoryLabel: "Science & Nature",
    difficulty: "medium",
  },
  {
    question: "In what year did Apollo 11 first land humans on the Moon?",
    options: ["1965", "1969", "1972", "1975"],
    correctAnswer: 1,
    explanation: "Apollo 11 landed on the Sea of Tranquility on July 20, 1969.",
    categoryKey: "history",
    categoryLabel: "History",
    difficulty: "medium",
  },
  {
    question: "Which country has the longest total coastline in the world?",
    options: ["Russia", "Australia", "Canada", "Chile"],
    correctAnswer: 2,
    explanation: "Canada's vast northern archipelago gives it over 202,080 km of coastline.",
    categoryKey: "geography",
    categoryLabel: "Geography",
    difficulty: "medium",
  },
  {
    question: "Which programming language did Brendan Eich create in 10 days in 1995?",
    options: ["Python", "Java", "JavaScript", "C++"],
    correctAnswer: 2,
    explanation: "Brendan Eich designed JavaScript at Netscape in May 1995.",
    categoryKey: "computers",
    categoryLabel: "Computers",
    difficulty: "medium",
  },
  {
    question: "How many bones are in a typical adult human skeleton?",
    options: ["186", "206", "216", "230"],
    correctAnswer: 1,
    explanation: "Adults have 206 bones after several childhood bones fuse together.",
    categoryKey: "science",
    categoryLabel: "Science & Nature",
    difficulty: "medium",
  },
  {
    question: "What does the web acronym HTTP stand for?",
    options: [
      "Hypertext Transfer Protocol",
      "High Transmission Transit Protocol",
      "Hyper Transfer Text Path",
      "Hybrid Text Transmission Portal",
    ],
    correctAnswer: 0,
    explanation: "HTTP stands for Hypertext Transfer Protocol.",
    categoryKey: "computers",
    categoryLabel: "Computers",
    difficulty: "medium",
  },
  {
    question: "What is the square root of 225 minus 4 squared?",
    options: ["-1", "1", "3", "7"],
    correctAnswer: 0,
    explanation: "The square root of 225 is 15, and 4 squared is 16; 15 minus 16 equals -1.",
    categoryKey: "math",
    categoryLabel: "Mathematics",
    difficulty: "medium",
  },
  {
    question: "Which film studio released 'Spirited Away' in 2001?",
    options: ["Pixar", "Studio Ghibli", "DreamWorks", "Kyoto Animation"],
    correctAnswer: 1,
    explanation: "Hayao Miyazaki directed Spirited Away for Studio Ghibli.",
    categoryKey: "movies",
    categoryLabel: "Movies",
    difficulty: "medium",
  },
  {
    question: "Which classical instrument traditionally uses 88 black and white keys?",
    options: ["Harpsichord", "Accordion", "Grand Piano", "Celesta"],
    correctAnswer: 2,
    explanation: "A modern concert piano features 52 white keys and 36 black keys.",
    categoryKey: "music",
    categoryLabel: "Music",
    difficulty: "medium",
  },
  {
    question: "Which automotive manufacturer uses the Prancing Horse emblem?",
    options: ["Porsche", "Lamborghini", "Ferrari", "Maserati"],
    correctAnswer: 2,
    explanation: "Enzo Ferrari adopted the black Prancing Horse (Cavallino Rampante) crest.",
    categoryKey: "vehicles",
    categoryLabel: "Vehicles",
    difficulty: "medium",
  },
  {
    question: "Which mammal is known to have the highest resting blood pressure due to its height?",
    options: ["African Elephant", "Giraffe", "Blue Whale", "Cheetah"],
    correctAnswer: 1,
    explanation: "A giraffe's heart maintains roughly twice human blood pressure to reach its brain.",
    categoryKey: "animals",
    categoryLabel: "Animals",
    difficulty: "medium",
  },
  {
    question: "Which board-style fantasy game introduced the hero series 'Link' and 'Zelda'?",
    options: ["Final Fantasy", "Chrono Trigger", "The Legend of Zelda", "Dragon Quest"],
    correctAnswer: 2,
    explanation: "Nintendo released The Legend of Zelda in 1986.",
    categoryKey: "games",
    categoryLabel: "Video Games",
    difficulty: "medium",
  },

  // HARD
  {
    question: "Which element has atomic number 74 and the chemical symbol W?",
    options: ["Tungsten", "Wolframite", "Bismuth", "Yttrium"],
    correctAnswer: 0,
    explanation: "Tungsten takes its symbol W from its older German mineral name, Wolfram.",
    categoryKey: "science",
    categoryLabel: "Science & Nature",
    difficulty: "hard",
  },
  {
    question: "Which treaty in 1648 ended the Thirty Years' War in Central Europe?",
    options: [
      "Treaty of Utrecht",
      "Peace of Westphalia",
      "Treaty of Tordesillas",
      "Congress of Vienna",
    ],
    correctAnswer: 1,
    explanation: "The Peace of Westphalia established modern diplomatic principles of sovereignty.",
    categoryKey: "history",
    categoryLabel: "History",
    difficulty: "hard",
  },
  {
    question: "What is the time complexity of finding shortest paths from one source via standard Dijkstra with a binary heap?",
    options: ["O(V + E)", "O((V + E) log V)", "O(V^3)", "O(E log E^2)"],
    correctAnswer: 1,
    explanation: "Each vertex extraction and edge relaxation takes O(log V) in a binary heap.",
    categoryKey: "computers",
    categoryLabel: "Computers",
    difficulty: "hard",
  },
  {
    question: "Which sovereign nation lies entirely inside South Africa's borders?",
    options: ["Eswatini", "Lesotho", "Andorra", "San Marino"],
    correctAnswer: 1,
    explanation: "Lesotho is an enclave country completely surrounded by South Africa.",
    categoryKey: "geography",
    categoryLabel: "Geography",
    difficulty: "hard",
  },
  {
    question: "Who proved that every even integer greater than 2 is... wait: who proved Fermat's Last Theorem in 1994?",
    options: ["Terence Tao", "Grigori Perelman", "Andrew Wiles", "Maryam Mirzakhani"],
    correctAnswer: 2,
    explanation: "Sir Andrew Wiles completed the celebrated proof of Fermat's Last Theorem in 1994.",
    categoryKey: "math",
    categoryLabel: "Mathematics",
    difficulty: "hard",
  },
  {
    question: "In music theory, what interval spans six whole tones?",
    options: ["Major Seventh", "Perfect Octave", "Tritone", "Minor Ninth"],
    correctAnswer: 1,
    explanation: "Six whole tones equal 12 semitones, forming a Perfect Octave.",
    categoryKey: "music",
    categoryLabel: "Music",
    difficulty: "hard",
  },
  {
    question: "Which Japanese director helmed the 1954 samurai classic 'Seven Samurai'?",
    options: ["Yasujiro Ozu", "Akira Kurosawa", "Kenji Mizoguchi", "Masaki Kobayashi"],
    correctAnswer: 1,
    explanation: "Akira Kurosawa directed Seven Samurai, shaping modern ensemble action cinema.",
    categoryKey: "movies",
    categoryLabel: "Movies",
    difficulty: "hard",
  },
  {
    question: "Which grand tour cycling race awards the 'Maglia Rosa' to its overall leader?",
    options: ["Tour de France", "Vuelta a Espana", "Giro d'Italia", "Paris-Roubaix"],
    correctAnswer: 2,
    explanation: "The Giro d'Italia leader wears the pink jersey (Maglia Rosa).",
    categoryKey: "sports",
    categoryLabel: "Sports",
    difficulty: "hard",
  },
  {
    question: "Which marine animal possesses three hearts and copper-based blue hemocyanin blood?",
    options: ["Manta Ray", "Giant Octopus", "Narwhal", "Sea Lion"],
    correctAnswer: 1,
    explanation: "Octopuses circulate oxygen using copper-rich hemocyanin via three hearts.",
    categoryKey: "animals",
    categoryLabel: "Animals",
    difficulty: "hard",
  },
  {
    question: "Which British sports car engine configuration powered the original 1992 McLaren F1?",
    options: [
      "Cosworth V8",
      "BMW S70/2 V12",
      "Honda NSX V6",
      "Jaguar XJ220 V6",
    ],
    correctAnswer: 1,
    explanation: "Gordon Murray's McLaren F1 used a naturally aspirated 6.1L BMW Motorsport V12.",
    categoryKey: "vehicles",
    categoryLabel: "Vehicles",
    difficulty: "hard",
  },
  {
    question: "Which 1993 first-person shooter popularized binary space partitioning (BSP) trees on PC?",
    options: ["Quake", "Doom", "Duke Nukem 3D", "System Shock"],
    correctAnswer: 1,
    explanation: "John Carmack implemented 2D BSP rendering for id Software's Doom in 1993.",
    categoryKey: "games",
    categoryLabel: "Video Games",
    difficulty: "hard",
  },
  {
    question: "Which architectural wonder was commissioned in 532 AD by Byzantine Emperor Justinian I?",
    options: ["Alhambra", "Hagia Sophia", "Parthenon", "Pantheon"],
    correctAnswer: 1,
    explanation: "Isidore of Miletus and Anthemius of Tralles designed Hagia Sophia in Constantinople.",
    categoryKey: "general",
    categoryLabel: "General Knowledge",
    difficulty: "hard",
  },
];

function shuffleArray<T>(items: T[], rng = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Normalize an OpenTDB question object into our unified `GkQuestionItem`. */
export function normalizeOpenTdbQuestion(
  raw: OpenTdbQuestion,
  rng = Math.random
): GkQuestionItem {
  const combined = shuffleArray([raw.correctAnswer, ...raw.incorrectAnswers], rng);
  const correctAnswer = combined.indexOf(raw.correctAnswer);
  const diff: GkConcreteDifficulty =
    raw.difficulty === "hard"
      ? "hard"
      : raw.difficulty === "medium"
        ? "medium"
        : "easy";

  return {
    id: `otdb-${Buffer.from(raw.value).toString("base64url").slice(0, 18)}`,
    question: raw.value,
    options: combined,
    correctAnswer: correctAnswer >= 0 ? correctAnswer : 0,
    explanation: `Verified Open Trivia DB answer: "${raw.correctAnswer}". Category: ${raw.category.name}.`,
    category: raw.category.name || "General Knowledge",
    difficulty: diff,
    source: "opentdb",
  };
}

/** Filter curated offline bank strictly by difficulty & category and shuffle options. */
export function getCuratedGkQuestions({
  difficulty = "mixed",
  category = "all",
  amount = 10,
  rng = Math.random,
}: {
  difficulty?: GkDifficulty;
  category?: GkCategoryKey;
  amount?: number;
  rng?: () => number;
}): GkQuestionItem[] {
  const matchesDiff = (entry: CuratedEntry) =>
    difficulty === "mixed" || entry.difficulty === difficulty;
  const matchesCat = (entry: CuratedEntry) =>
    category === "all" || entry.categoryKey === category;

  let pool = CURATED_GK_BANK.filter((q) => matchesDiff(q) && matchesCat(q));
  // If a narrow category + difficulty yields fewer items, widen category while keeping strict difficulty first
  if (pool.length < amount && category !== "all") {
    const extra = CURATED_GK_BANK.filter((q) => matchesDiff(q) && !matchesCat(q));
    pool = [...pool, ...shuffleArray(extra, rng)];
  }
  if (pool.length === 0) {
    pool = CURATED_GK_BANK.filter(matchesDiff);
  }

  return shuffleArray(pool, rng)
    .slice(0, Math.max(1, amount))
    .map((entry, idx) => {
      const correctText = entry.options[entry.correctAnswer];
      const shuffledOptions = shuffleArray([...entry.options], rng);
      const newIdx = shuffledOptions.indexOf(correctText);
      return {
        id: `cur-${entry.difficulty}-${idx}-${Buffer.from(entry.question).toString("base64url").slice(0, 10)}`,
        question: entry.question,
        options: shuffledOptions,
        correctAnswer: newIdx >= 0 ? newIdx : 0,
        explanation: entry.explanation,
        category: entry.categoryLabel,
        difficulty: entry.difficulty,
        source: "curated" as const,
      };
    });
}

interface CacheEntry {
  questions: GkQuestionItem[];
  fetchedAt: number;
}

interface OpenTdbStore {
  session: Session | null;
  lastUpstreamAt: number;
  inflight: Promise<void> | null;
  cache: Map<string, CacheEntry>;
}

declare global {
  var __openTdbStore: OpenTdbStore | undefined;
}

function getStore(): OpenTdbStore {
  if (!globalThis.__openTdbStore) {
    globalThis.__openTdbStore = {
      session: null,
      lastUpstreamAt: 0,
      inflight: null,
      cache: new Map<string, CacheEntry>(),
    };
  }
  return globalThis.__openTdbStore;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const OPENTDB_RATE_LIMIT_MS = 5200;

function toOpenTdbDifficulty(diff: GkDifficulty): QuestionDifficulties | undefined {
  if (diff === "easy") return QuestionDifficulties.Easy;
  if (diff === "medium") return QuestionDifficulties.Medium;
  if (diff === "hard") return QuestionDifficulties.Hard;
  return undefined;
}

/**
 * Fetch GK questions from Open Trivia DB using rate-limit protection,
 * session deduplication, local pool caching, and curated fallback.
 */
export async function fetchGkQuestions({
  difficulty = "mixed",
  category = "all",
  amount = 10,
}: {
  difficulty?: GkDifficulty;
  category?: GkCategoryKey;
  amount?: number;
}): Promise<{
  questions: GkQuestionItem[];
  source: "opentdb" | "curated" | "mixed";
}> {
  const safeAmount = Math.max(1, Math.min(25, Math.floor(amount)));
  const cacheKey = `${category}:${difficulty}`;
  const store = getStore();
  const cached = store.cache.get(cacheKey);
  const now = Date.now();

  if (cached && now - cached.fetchedAt < CACHE_TTL_MS && cached.questions.length >= safeAmount) {
    const picked = shuffleArray(cached.questions).slice(0, safeAmount);
    // Keep cache fresh by returning freshly shuffled option order
    return {
      questions: picked.map((q) => {
        const correctText = q.options[q.correctAnswer];
        const nextOptions = shuffleArray(q.options);
        return { ...q, options: nextOptions, correctAnswer: nextOptions.indexOf(correctText) };
      }),
      source: "opentdb",
    };
  }

  // Respect OpenTDB 5-second per-IP rate limit: if a request occurred <5.2s ago,
  // serve stale cache or curated bank immediately without triggering 429 errors.
  const canHitUpstream = now - store.lastUpstreamAt >= OPENTDB_RATE_LIMIT_MS;

  if (canHitUpstream) {
    try {
      store.lastUpstreamAt = now;
      if (!store.session) {
        const s = new Session();
        await s.start();
        store.session = s;
      }

      const catEntry = GK_CATEGORIES.find((c) => c.key === category);
      const rawQuestions = await getQuestions({
        amount: Math.min(30, Math.max(safeAmount * 2, 15)),
        category: catEntry?.openTdbId,
        difficulty: toOpenTdbDifficulty(difficulty),
        type: QuestionTypes.Multiple,
        session: catEntry?.openTdbId || difficulty !== "mixed" ? undefined : store.session,
      });

      const normalized = rawQuestions.map((q) => normalizeOpenTdbQuestion(q));
      if (normalized.length > 0) {
        store.cache.set(cacheKey, { questions: normalized, fetchedAt: Date.now() });
        return {
          questions: shuffleArray(normalized).slice(0, safeAmount),
          source: "opentdb",
        };
      }
    } catch {
      // Fall back cleanly to cache or curated difficulty pool
    }
  }

  if (cached && cached.questions.length >= safeAmount) {
    return {
      questions: shuffleArray(cached.questions).slice(0, safeAmount),
      source: "opentdb",
    };
  }

  const curated = getCuratedGkQuestions({ difficulty, category, amount: safeAmount });
  return {
    questions: curated,
    source: "curated",
  };
}
