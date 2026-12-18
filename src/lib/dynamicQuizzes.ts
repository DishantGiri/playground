import crypto from "node:crypto";
import {
  getQuestions,
  QuestionDifficulties,
  QuestionTypes,
  type Question as OpenTdbQuestion,
} from "open-trivia-db";
import { generate as generateRandomWords } from "random-words";
import words from "an-array-of-english-words";

export interface DynamicQuizMeta {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  timeLimit: number;
  thumbnail: string;
  questionType: "multiple" | "boolean" | "countries" | "impossible";
  openTdbCategories?: number[];
  openTdbDifficulty?: "easy" | "medium" | "hard";
  pointsPerQuestion: number;
}

export interface DynamicQuestionPublic {
  id: string;
  question: string;
  options: string[];
  points: number;
  category: string;
  difficulty: string;
  source: "opentdb" | "restcountries" | "procedural";
  flagUrl?: string;
  countryCode?: string;
}

export interface DynamicQuestionServer extends DynamicQuestionPublic {
  correctAnswer: number;
  explanation: string;
}

export interface CountryRecord {
  name: string;
  code: string;
  capital: string;
  region: string;
  subregion: string;
  population: number;
  borders: string[];
  flagUrl: string;
}

const ENGLISH_WORD_SET = new Set<string>(words);

export const QUIZ_CATALOG: DynamicQuizMeta[] = [
  {
    id: "cmuz561cl000knei0vamw9wb9",
    slug: "general-knowledge-quiz",
    title: "Ultimate General Knowledge Quiz",
    description:
      "Live trivia pulled dynamically from Open Trivia DB across history, geography, science, and world culture.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 15,
    thumbnail: "/images/activities/general-knowledge-blitz.jpg",
    questionType: "multiple",
    openTdbCategories: [9],
    pointsPerQuestion: 20,
  },
  {
    id: "cmuz561d7000onei01x5s6c0l",
    slug: "flag-country-quiz",
    title: "World Flags & Capitals",
    description:
      "Identify flags, capitals, and world regions generated dynamically from live country data.",
    category: "QUIZ",
    difficulty: "EASY",
    timeLimit: 15,
    thumbnail: "/images/activities/guess-the-country.png",
    questionType: "countries",
    openTdbCategories: [22],
    pointsPerQuestion: 20,
  },
  {
    id: "cmuz561dp000snei0slr77z1q",
    slug: "science-quiz",
    title: "Science & Universe",
    description:
      "Physics, chemistry, biology, and cosmic questions generated dynamically via Open Trivia DB.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 15,
    thumbnail: "/images/activities/science-quiz.jpg",
    questionType: "multiple",
    openTdbCategories: [17],
    pointsPerQuestion: 20,
  },
  {
    id: "cmuz561ee0010nei051d2peea",
    slug: "true-or-false",
    title: "Lightning True or False",
    description:
      "Fast-paced true or false statements powered dynamically by Open Trivia DB and algorithmic logic checks.",
    category: "QUIZ",
    difficulty: "EASY",
    timeLimit: 10,
    thumbnail: "/images/activities/general-knowledge-blitz.jpg",
    questionType: "boolean",
    openTdbCategories: [9, 17, 22, 23],
    pointsPerQuestion: 15,
  },
  {
    id: "cmuz561eo0013nei05n0e65n6",
    slug: "general-knowledge-blitz",
    title: "General Knowledge Blitz",
    description:
      "Rapid-fire general knowledge trivia powered by Open Trivia DB with medium and hard questions.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 12,
    thumbnail: "/images/activities/general-knowledge-blitz.jpg",
    questionType: "multiple",
    openTdbCategories: [9],
    openTdbDifficulty: "medium",
    pointsPerQuestion: 20,
  },
  {
    id: "cmuz561fd0019nei0l44jxhk2",
    slug: "impossible-quiz",
    title: "The Impossible Logic Quiz",
    description:
      "Hard trivia combined with procedurally generated math traps, sequences, and wordplay puzzles.",
    category: "QUIZ",
    difficulty: "HARD",
    timeLimit: 20,
    thumbnail: "/images/activities/impossible-quiz.jpg",
    questionType: "impossible",
    openTdbCategories: [9, 18, 19],
    openTdbDifficulty: "hard",
    pointsPerQuestion: 25,
  },
  {
    id: "cmuz561g5001enei02n47i73k",
    slug: "guess-the-country",
    title: "World Geography & Borders",
    description:
      "Test your knowledge of world nations, capitals, borders, and geography from live REST Countries data.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 15,
    thumbnail: "/images/activities/guess-the-country.png",
    questionType: "countries",
    openTdbCategories: [22],
    pointsPerQuestion: 20,
  },
  {
    id: "cmuz561gw001jnei0f03e88l4",
    slug: "nostalgia-quiz",
    title: "Retro Culture & History",
    description:
      "Classic music, retro video games, and history questions pulled fresh from Open Trivia DB.",
    category: "QUIZ",
    difficulty: "EASY",
    timeLimit: 15,
    thumbnail: "/images/activities/nostalgia-quiz.jpg",
    questionType: "multiple",
    openTdbCategories: [12, 15, 23],
    pointsPerQuestion: 20,
  },
  {
    id: "quiz-science-wonders",
    slug: "science-wonders",
    title: "Science, Tech & Math Wonders",
    description:
      "Explore natural science, computer science, and mathematics with fresh API questions every round.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 15,
    thumbnail: "/images/activities/science-quiz.jpg",
    questionType: "multiple",
    openTdbCategories: [17, 18, 19],
    pointsPerQuestion: 20,
  },
  {
    id: "quiz-movie-buff",
    slug: "movie-buff",
    title: "Cinema & Movie Buff",
    description:
      "Film classics, directors, box office hits, and cinema trivia sourced live from Open Trivia DB.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 15,
    thumbnail: "/images/activities/nostalgia-quiz.jpg",
    questionType: "multiple",
    openTdbCategories: [11],
    pointsPerQuestion: 20,
  },
  {
    id: "quiz-bizarre-true-false",
    slug: "bizarre-true-false",
    title: "Bizarre True or False",
    description:
      "Surprising medium and hard true-or-false trivia sourced dynamically from Open Trivia DB.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 12,
    thumbnail: "/images/activities/general-knowledge-blitz.jpg",
    questionType: "boolean",
    openTdbCategories: [9, 17, 27],
    openTdbDifficulty: "medium",
    pointsPerQuestion: 20,
  },
  {
    id: "quiz-gaming-legends",
    slug: "gaming-legends",
    title: "Gaming Legends Trivia",
    description:
      "Video game history, consoles, franchises, and arcade lore pulled dynamically from Open Trivia DB.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    timeLimit: 15,
    thumbnail: "/images/activities/nostalgia-quiz.jpg",
    questionType: "multiple",
    openTdbCategories: [15],
    pointsPerQuestion: 20,
  },
];

export function getDynamicQuizMeta(slug: string): DynamicQuizMeta | undefined {
  return QUIZ_CATALOG.find((q) => q.slug === slug);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRoundSecret(): Buffer {
  const raw =
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.DATABASE_URL ||
    "bored-dynamic-quiz-round-key";
  return crypto.createHash("sha256").update(raw).digest();
}

interface SealedRoundPayload {
  quizSlug: string;
  exp: number;
  answers: Record<
    string,
    {
      question: string;
      correctAnswer: number;
      explanation: string;
      points: number;
    }
  >;
}

export function sealDynamicRoundToken(
  quizSlug: string,
  questions: DynamicQuestionServer[],
  ttlMs = 30 * 60 * 1000
): string {
  const answers: SealedRoundPayload["answers"] = {};
  for (const q of questions) {
    answers[q.id] = {
      question: q.question,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      points: q.points,
    };
  }
  const payload: SealedRoundPayload = {
    quizSlug,
    exp: Date.now() + ttlMs,
    answers,
  };
  const key = getRoundSecret();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function verifyDynamicRoundToken(
  token: string,
  expectedSlug: string
): SealedRoundPayload["answers"] | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const encrypted = Buffer.from(dataB64, "base64url");

    const key = getRoundSecret();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf8");

    const parsed = JSON.parse(decrypted) as SealedRoundPayload;
    if (parsed.quizSlug !== expectedSlug) return null;
    if (!Number.isFinite(parsed.exp) || Date.now() > parsed.exp) return null;
    return parsed.answers ?? null;
  } catch {
    return null;
  }
}

export function stripAnswersForClient(
  questions: DynamicQuestionServer[]
): DynamicQuestionPublic[] {
  return questions.map(
    ({ id, question, options, points, category, difficulty, source, flagUrl, countryCode }) => ({
      id,
      question,
      options,
      points,
      category,
      difficulty,
      source,
      ...(flagUrl ? { flagUrl } : {}),
      ...(countryCode ? { countryCode } : {}),
    })
  );
}

// --- Server-side caches so OpenTDB (1 req / 5s) & REST Countries stay fast ---
interface DynamicCacheStore {
  countries: { items: CountryRecord[]; fetchedAt: number } | null;
  openTdbCache: Map<string, { items: DynamicQuestionServer[]; fetchedAt: number }>;
  lastOpenTdbAt: number;
}

declare global {
  var __dynamicQuizStore: DynamicCacheStore | undefined;
}

function getCacheStore(): DynamicCacheStore {
  if (!globalThis.__dynamicQuizStore) {
    globalThis.__dynamicQuizStore = {
      countries: null,
      openTdbCache: new Map(),
      lastOpenTdbAt: 0,
    };
  }
  return globalThis.__dynamicQuizStore;
}

export async function fetchCountriesDataset(
  fetchImpl: typeof fetch = fetch
): Promise<CountryRecord[]> {
  const store = getCacheStore();
  if (store.countries && Date.now() - store.countries.fetchedAt < 30 * 60 * 1000) {
    return store.countries.items;
  }

  try {
    const res = await fetchImpl(
      "https://restcountries.com/v3.1/all?fields=name,capital,region,subregion,flags,population,borders,cca2",
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal:
          typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
            ? AbortSignal.timeout(4500)
            : undefined,
      }
    );

    if (res.ok) {
      const raw = (await res.json()) as Array<{
        name?: { common?: string };
        capital?: string[];
        region?: string;
        subregion?: string;
        flags?: { svg?: string; png?: string };
        population?: number;
        borders?: string[];
        cca2?: string;
      }>;

      const parsed: CountryRecord[] = raw
        .filter(
          (c) =>
            Boolean(c.name?.common) &&
            Array.isArray(c.capital) &&
            Boolean(c.capital[0]) &&
            Boolean(c.cca2) &&
            Boolean(c.region)
        )
        .map((c) => ({
          name: c.name!.common!,
          code: c.cca2!.toUpperCase(),
          capital: c.capital![0],
          region: c.region!,
          subregion: c.subregion || c.region!,
          population: typeof c.population === "number" ? c.population : 0,
          borders: Array.isArray(c.borders) ? c.borders : [],
          flagUrl:
            c.flags?.svg ||
            c.flags?.png ||
            `https://flagcdn.com/${c.cca2!.toLowerCase()}.svg`,
        }));

      if (parsed.length >= 20) {
        store.countries = { items: parsed, fetchedAt: Date.now() };
        return parsed;
      }
    }
  } catch {
    // Fall back to Node Intl region codes if REST Countries is offline
  }

  return [];
}

function normalizeOpenTdbToServer(
  raw: OpenTdbQuestion,
  points: number
): DynamicQuestionServer {
  const isBool = raw.type === "boolean";
  const options = isBool
    ? ["True", "False"]
    : shuffle([raw.correctAnswer, ...raw.incorrectAnswers]);
  const correctAnswer = options.indexOf(raw.correctAnswer);

  return {
    id: `otdb-${crypto.randomBytes(6).toString("hex")}`,
    question: raw.value,
    options,
    correctAnswer: correctAnswer >= 0 ? correctAnswer : 0,
    explanation: `Answer from Open Trivia DB: ${raw.correctAnswer} (${raw.category.name}).`,
    points,
    category: raw.category.name || "Trivia",
    difficulty: raw.difficulty,
    source: "opentdb",
  };
}

async function fetchOpenTdbForMeta(
  meta: DynamicQuizMeta,
  amount: number
): Promise<DynamicQuestionServer[]> {
  const store = getCacheStore();
  const categories = meta.openTdbCategories ?? [9];
  const chosenCat = categories[Math.floor(Math.random() * categories.length)];
  const cacheKey = `${chosenCat}:${meta.questionType}:${meta.openTdbDifficulty ?? "any"}`;
  const cached = store.openTdbCache.get(cacheKey);

  if (cached && Date.now() - cached.fetchedAt < 10 * 60 * 1000 && cached.items.length >= amount) {
    return shuffle(cached.items).slice(0, amount);
  }

  // Respect OpenTDB 5-second rate window without failing
  if (Date.now() - store.lastOpenTdbAt < 5200 && cached && cached.items.length > 0) {
    return shuffle(cached.items).slice(0, amount);
  }

  try {
    store.lastOpenTdbAt = Date.now();
    const diffEnum =
      meta.openTdbDifficulty === "easy"
        ? QuestionDifficulties.Easy
        : meta.openTdbDifficulty === "medium"
          ? QuestionDifficulties.Medium
          : meta.openTdbDifficulty === "hard"
            ? QuestionDifficulties.Hard
            : undefined;

    const rawQuestions = await getQuestions({
      amount: Math.min(20, Math.max(amount, 10)),
      category: chosenCat,
      difficulty: diffEnum,
      type:
        meta.questionType === "boolean"
          ? QuestionTypes.Boolean
          : QuestionTypes.Multiple,
    });

    const normalized = rawQuestions.map((q) =>
      normalizeOpenTdbToServer(q, meta.pointsPerQuestion)
    );

    if (normalized.length > 0) {
      store.openTdbCache.set(cacheKey, {
        items: normalized,
        fetchedAt: Date.now(),
      });
      return shuffle(normalized).slice(0, amount);
    }
  } catch {
    if (cached && cached.items.length > 0) {
      return shuffle(cached.items).slice(0, amount);
    }
  }

  return [];
}

function buildCountryQuestionsFromRecords(
  countries: CountryRecord[],
  amount: number,
  points: number,
  slug: string
): DynamicQuestionServer[] {
  const picked = shuffle(countries).slice(0, amount);
  const questions: DynamicQuestionServer[] = [];

  for (let i = 0; i < picked.length; i++) {
    const target = picked[i];
    const distractors = shuffle(
      countries.filter((c) => c.code !== target.code && c.capital !== target.capital)
    ).slice(0, 3);

    if (distractors.length < 3) continue;

    if (slug === "flag-country-quiz" && i % 2 === 0) {
      const options = shuffle([
        target.name,
        ...distractors.map((d) => d.name),
      ]);
      questions.push({
        id: `cnt-${target.code}-${crypto.randomBytes(3).toString("hex")}`,
        question: `Which country does this flag (${target.code}) belong to?`,
        options,
        correctAnswer: options.indexOf(target.name),
        explanation: `${target.name} (${target.code}) is in ${target.region} and its capital is ${target.capital}.`,
        points,
        category: "World Flags",
        difficulty: "easy",
        source: "restcountries",
        flagUrl: target.flagUrl,
        countryCode: target.code,
      });
    } else if (i % 3 === 1) {
      const options = shuffle([
        target.capital,
        ...distractors.map((d) => d.capital),
      ]);
      questions.push({
        id: `cap-${target.code}-${crypto.randomBytes(3).toString("hex")}`,
        question: `What is the capital city of ${target.name}?`,
        options,
        correctAnswer: options.indexOf(target.capital),
        explanation: `${target.capital} is the capital of ${target.name} (${target.subregion}).`,
        points,
        category: "World Capitals",
        difficulty: "medium",
        source: "restcountries",
        flagUrl: target.flagUrl,
        countryCode: target.code,
      });
    } else {
      const options = shuffle([
        target.name,
        ...distractors.map((d) => d.name),
      ]);
      questions.push({
        id: `geo-${target.code}-${crypto.randomBytes(3).toString("hex")}`,
        question: `Which country in ${target.subregion} has ${target.capital} as its capital?`,
        options,
        correctAnswer: options.indexOf(target.name),
        explanation: `${target.name} is located in ${target.subregion} with capital ${target.capital}.`,
        points,
        category: "Geography",
        difficulty: "medium",
        source: "restcountries",
        flagUrl: target.flagUrl,
        countryCode: target.code,
      });
    }
  }

  return questions;
}

/**
 * Algorithmic fallback generators using Node built-in `Intl.DisplayNames`,
 * `random-words`, `an-array-of-english-words`, and randomized math/logic expressions.
 * Guarantees zero static trivia banks even when offline/rate-limited.
 */
export function generateProceduralQuestions(
  meta: DynamicQuizMeta,
  amount: number
): DynamicQuestionServer[] {
  const results: DynamicQuestionServer[] = [];

  if (meta.questionType === "boolean") {
    for (let i = 0; i < amount; i++) {
      const mode = i % 3;
      if (mode === 0) {
        const a = Math.floor(Math.random() * 19) + 12;
        const b = Math.floor(Math.random() * 9) + 3;
        const truth = Math.random() > 0.5;
        const shown = truth ? a * b : a * b + (Math.random() > 0.5 ? 2 : -2);
        results.push({
          id: `proc-bool-${crypto.randomBytes(4).toString("hex")}`,
          question: `True or False: ${a} × ${b} = ${shown}.`,
          options: ["True", "False"],
          correctAnswer: truth ? 0 : 1,
          explanation: `${a} × ${b} equals ${a * b}.`,
          points: meta.pointsPerQuestion,
          category: "Logic Check",
          difficulty: "easy",
          source: "procedural",
        });
      } else if (mode === 1) {
        const w = String(generateRandomWords({ minLength: 5, maxLength: 8 }));
        const makeFake = Math.random() > 0.5;
        const candidate = makeFake ? `${w.slice(0, -1)}qx` : w;
        const isValid = ENGLISH_WORD_SET.has(candidate.toLowerCase());
        results.push({
          id: `proc-word-${crypto.randomBytes(4).toString("hex")}`,
          question: `True or False: "${candidate}" is a recognized English dictionary word.`,
          options: ["True", "False"],
          correctAnswer: isValid ? 0 : 1,
          explanation: isValid
            ? `"${candidate}" is in the English dictionary.`
            : `"${candidate}" is not a valid English dictionary word.`,
          points: meta.pointsPerQuestion,
          category: "Word Logic",
          difficulty: "medium",
          source: "procedural",
        });
      } else {
        const n = Math.floor(Math.random() * 40) + 11;
        let prime = n > 1;
        for (let d = 2; d * d <= n; d++) {
          if (n % d === 0) {
            prime = false;
            break;
          }
        }
        results.push({
          id: `proc-prime-${crypto.randomBytes(4).toString("hex")}`,
          question: `True or False: ${n} is a prime number.`,
          options: ["True", "False"],
          correctAnswer: prime ? 0 : 1,
          explanation: prime
            ? `${n} is divisible only by 1 and itself.`
            : `${n} has divisors other than 1 and itself.`,
          points: meta.pointsPerQuestion,
          category: "Number Theory",
          difficulty: "medium",
          source: "procedural",
        });
      }
    }
    return results;
  }

  if (meta.questionType === "countries") {
    const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
    const isoPool = [
      "JP", "FR", "BR", "CA", "DE", "IT", "ES", "IN", "AU", "MX",
      "KR", "EG", "NO", "SE", "PT", "AR", "CL", "TH", "VN", "PL",
    ];
    const pickedCodes = shuffle(isoPool).slice(0, amount);
    for (const code of pickedCodes) {
      const name = regionNames.of(code) ?? code;
      const wrongCodes = shuffle(isoPool.filter((c) => c !== code)).slice(0, 3);
      const options = shuffle([
        name,
        ...wrongCodes.map((c) => regionNames.of(c) ?? c),
      ]);
      results.push({
        id: `proc-iso-${code}-${crypto.randomBytes(3).toString("hex")}`,
        question: `Which country corresponds to the ISO-3166 alpha-2 code "${code}"?`,
        options,
        correctAnswer: options.indexOf(name),
        explanation: `"${code}" is the official two-letter ISO country code for ${name}.`,
        points: meta.pointsPerQuestion,
        category: "Country Codes",
        difficulty: "medium",
        source: "procedural",
        countryCode: code,
      });
    }
    return results;
  }

  // Procedural multiple-choice math, word-length, & pattern challenges
  for (let i = 0; i < amount; i++) {
    const kind = i % 3;
    if (kind === 0) {
      const base = Math.floor(Math.random() * 14) + 6;
      const step = Math.floor(Math.random() * 7) + 3;
      const seq = [base, base + step, base + step * 2, base + step * 3];
      const ans = base + step * 4;
      const options = shuffle([
        String(ans),
        String(ans + step),
        String(ans - 2),
        String(ans + 3),
      ]);
      results.push({
        id: `proc-seq-${crypto.randomBytes(4).toString("hex")}`,
        question: `What comes next in the sequence: ${seq.join(", ")}, ?`,
        options,
        correctAnswer: options.indexOf(String(ans)),
        explanation: `Each term increases by +${step}, so ${seq[3]} + ${step} = ${ans}.`,
        points: meta.pointsPerQuestion,
        category: "Logic Sequence",
        difficulty: "medium",
        source: "procedural",
      });
    } else if (kind === 1) {
      const a = Math.floor(Math.random() * 18) + 7;
      const b = Math.floor(Math.random() * 12) + 4;
      const c = Math.floor(Math.random() * 9) + 2;
      const ans = a + b * c;
      const wrong1 = (a + b) * c;
      const wrong2 = ans + 4;
      const wrong3 = Math.max(1, ans - 5);
      const uniqueWrong = Array.from(new Set([wrong1, wrong2, wrong3, ans + 9])).filter(
        (x) => x !== ans
      );
      const options = shuffle([String(ans), ...uniqueWrong.slice(0, 3).map(String)]);
      results.push({
        id: `proc-order-${crypto.randomBytes(4).toString("hex")}`,
        question: `Evaluate carefully using order of operations: ${a} + ${b} × ${c}`,
        options,
        correctAnswer: options.indexOf(String(ans)),
        explanation: `Multiplication runs before addition: ${b} × ${c} = ${b * c}, plus ${a} = ${ans}.`,
        points: meta.pointsPerQuestion,
        category: "Order of Operations",
        difficulty: "hard",
        source: "procedural",
      });
    } else {
      const targetWord = String(generateRandomWords({ minLength: 6, maxLength: 9 }));
      const vowels = (targetWord.match(/[aeiou]/gi) ?? []).length;
      const candidateNums = Array.from(
        new Set([vowels, vowels + 1, Math.max(0, vowels - 1), vowels + 2, vowels + 3])
      ).slice(0, 4);
      const options = shuffle(candidateNums.map(String));
      results.push({
        id: `proc-lex-${crypto.randomBytes(4).toString("hex")}`,
        question: `How many vowels (A, E, I, O, U) appear in the word "${targetWord.toUpperCase()}"?`,
        options,
        correctAnswer: options.indexOf(String(vowels)),
        explanation: `"${targetWord.toUpperCase()}" contains ${vowels} vowel(s).`,
        points: meta.pointsPerQuestion,
        category: "Word Puzzle",
        difficulty: "easy",
        source: "procedural",
      });
    }
  }

  return results;
}

export async function generateDynamicQuizRound(
  slug: string,
  amount = 8
): Promise<{
  meta: DynamicQuizMeta;
  questions: DynamicQuestionPublic[];
  roundToken: string;
  source: "opentdb" | "restcountries" | "procedural" | "hybrid";
} | null> {
  const meta = getDynamicQuizMeta(slug);
  if (!meta) return null;

  const safeAmount = Math.max(4, Math.min(20, amount));
  let serverQuestions: DynamicQuestionServer[] = [];
  let source: "opentdb" | "restcountries" | "procedural" | "hybrid" = "procedural";

  if (meta.questionType === "countries") {
    const countries = await fetchCountriesDataset();
    if (countries.length >= 12) {
      serverQuestions = buildCountryQuestionsFromRecords(
        countries,
        safeAmount,
        meta.pointsPerQuestion,
        meta.slug
      );
      source = "restcountries";
    }
    if (serverQuestions.length < safeAmount) {
      const otdb = await fetchOpenTdbForMeta(meta, safeAmount - serverQuestions.length);
      if (otdb.length > 0) {
        serverQuestions = [...serverQuestions, ...otdb];
        source = serverQuestions.length === otdb.length ? "opentdb" : "hybrid";
      }
    }
  } else if (meta.questionType === "impossible") {
    const otdb = await fetchOpenTdbForMeta(meta, Math.ceil(safeAmount * 0.6));
    const proc = generateProceduralQuestions(meta, safeAmount - otdb.length);
    serverQuestions = shuffle([...otdb, ...proc]);
    source = otdb.length > 0 ? "hybrid" : "procedural";
  } else {
    const otdb = await fetchOpenTdbForMeta(meta, safeAmount);
    if (otdb.length > 0) {
      serverQuestions = otdb;
      source = "opentdb";
    }
  }

  if (serverQuestions.length < safeAmount) {
    const fill = generateProceduralQuestions(
      meta,
      safeAmount - serverQuestions.length
    );
    serverQuestions = [...serverQuestions, ...fill];
    if (source !== "procedural" && fill.length > 0) {
      source = "hybrid";
    }
  }

  const finalQuestions = serverQuestions.slice(0, safeAmount);
  const roundToken = sealDynamicRoundToken(meta.slug, finalQuestions);

  return {
    meta,
    questions: stripAnswersForClient(finalQuestions),
    roundToken,
    source,
  };
}
