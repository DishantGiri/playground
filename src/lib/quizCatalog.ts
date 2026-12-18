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
