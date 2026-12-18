export type WordDifficulty = "easy" | "medium" | "hard" | "mixed";

export type WordCategory =
  | "all"
  | "animals"
  | "food"
  | "fruits"
  | "sports"
  | "objects"
  | "countries"
  | "nature"
  | "technology"
  | "vehicles"
  | "professions"
  | "household"
  | "school"
  | "places"
  | "actions"
  | "funny";

export type WordLanguage = "en" | "es" | "fr";

export interface DrawWordEntry {
  word: string;
  category: Exclude<WordCategory, "all">;
  difficulty: Exclude<WordDifficulty, "mixed">;
  aliases?: string[];
}

export const WORD_CATEGORY_LABELS: Record<WordCategory, string> = {
  all: "All Categories",
  animals: "Animals",
  food: "Food",
  fruits: "Fruits",
  sports: "Sports",
  objects: "Objects",
  countries: "Countries",
  nature: "Nature",
  technology: "Technology",
  vehicles: "Vehicles",
  professions: "Professions",
  household: "Household",
  school: "School",
  places: "Places",
  actions: "Actions",
  funny: "Funny & Random",
};

export const DRAW_WORD_BANK: DrawWordEntry[] = [
  // Animals
  { word: "Cat", category: "animals", difficulty: "easy", aliases: ["kitty", "kitten"] },
  { word: "Dog", category: "animals", difficulty: "easy", aliases: ["puppy"] },
  { word: "Fish", category: "animals", difficulty: "easy" },
  { word: "Duck", category: "animals", difficulty: "easy" },
  { word: "Frog", category: "animals", difficulty: "easy" },
  { word: "Bear", category: "animals", difficulty: "easy" },
  { word: "Lion", category: "animals", difficulty: "easy" },
  { word: "Penguin", category: "animals", difficulty: "medium" },
  { word: "Elephant", category: "animals", difficulty: "medium" },
  { word: "Giraffe", category: "animals", difficulty: "medium" },
  { word: "Octopus", category: "animals", difficulty: "medium" },
  { word: "Kangaroo", category: "animals", difficulty: "medium" },
  { word: "Dolphin", category: "animals", difficulty: "medium" },
  { word: "Flamingo", category: "animals", difficulty: "hard" },
  { word: "Chameleon", category: "animals", difficulty: "hard" },
  { word: "Hedgehog", category: "animals", difficulty: "hard" },
  { word: "Platypus", category: "animals", difficulty: "hard" },
  { word: "Peacock", category: "animals", difficulty: "hard" },

  // Food
  { word: "Pizza", category: "food", difficulty: "easy" },
  { word: "Burger", category: "food", difficulty: "easy", aliases: ["hamburger", "cheeseburger"] },
  { word: "Cake", category: "food", difficulty: "easy" },
  { word: "Egg", category: "food", difficulty: "easy" },
  { word: "Bread", category: "food", difficulty: "easy" },
  { word: "Ice Cream", category: "food", difficulty: "easy", aliases: ["icecream"] },
  { word: "Hot Dog", category: "food", difficulty: "easy", aliases: ["hotdog"] },
  { word: "Taco", category: "food", difficulty: "medium" },
  { word: "Sushi", category: "food", difficulty: "medium" },
  { word: "Popcorn", category: "food", difficulty: "medium" },
  { word: "Pancakes", category: "food", difficulty: "medium", aliases: ["pancake"] },
  { word: "Spaghetti", category: "food", difficulty: "medium", aliases: ["pasta"] },
  { word: "Donut", category: "food", difficulty: "easy", aliases: ["doughnut"] },
  { word: "Croissant", category: "food", difficulty: "hard" },
  { word: "Cupcake", category: "food", difficulty: "medium" },
  { word: "Cheese Fondue", category: "food", difficulty: "hard" },

  // Fruits
  { word: "Apple", category: "fruits", difficulty: "easy" },
  { word: "Banana", category: "fruits", difficulty: "easy" },
  { word: "Grapes", category: "fruits", difficulty: "easy", aliases: ["grape"] },
  { word: "Lemon", category: "fruits", difficulty: "easy" },
  { word: "Cherry", category: "fruits", difficulty: "easy", aliases: ["cherries"] },
  { word: "Orange", category: "fruits", difficulty: "easy" },
  { word: "Watermelon", category: "fruits", difficulty: "medium" },
  { word: "Pineapple", category: "fruits", difficulty: "medium" },
  { word: "Strawberry", category: "fruits", difficulty: "medium" },
  { word: "Avocado", category: "fruits", difficulty: "medium" },
  { word: "Coconut", category: "fruits", difficulty: "medium" },
  { word: "Kiwi", category: "fruits", difficulty: "medium" },
  { word: "Pomegranate", category: "fruits", difficulty: "hard" },
  { word: "Dragon Fruit", category: "fruits", difficulty: "hard", aliases: ["dragonfruit"] },

  // Sports
  { word: "Ball", category: "sports", difficulty: "easy" },
  { word: "Soccer", category: "sports", difficulty: "easy", aliases: ["football"] },
  { word: "Tennis", category: "sports", difficulty: "easy" },
  { word: "Golf", category: "sports", difficulty: "easy" },
  { word: "Basketball", category: "sports", difficulty: "medium" },
  { word: "Baseball", category: "sports", difficulty: "medium" },
  { word: "Bowling", category: "sports", difficulty: "medium" },
  { word: "Archery", category: "sports", difficulty: "medium" },
  { word: "Swimming", category: "sports", difficulty: "medium" },
  { word: "Skateboard", category: "sports", difficulty: "medium", aliases: ["skateboarding"] },
  { word: "Surfing", category: "sports", difficulty: "medium" },
  { word: "Fencing", category: "sports", difficulty: "hard" },
  { word: "Gymnastics", category: "sports", difficulty: "hard" },
  { word: "Ice Hockey", category: "sports", difficulty: "hard", aliases: ["hockey"] },

  // Objects
  { word: "Key", category: "objects", difficulty: "easy" },
  { word: "Hat", category: "objects", difficulty: "easy" },
  { word: "Cup", category: "objects", difficulty: "easy" },
  { word: "Clock", category: "objects", difficulty: "easy" },
  { word: "Glasses", category: "objects", difficulty: "easy", aliases: ["eyeglasses"] },
  { word: "Guitar", category: "objects", difficulty: "medium" },
  { word: "Umbrella", category: "objects", difficulty: "medium" },
  { word: "Camera", category: "objects", difficulty: "medium" },
  { word: "Trophy", category: "objects", difficulty: "medium" },
  { word: "Backpack", category: "objects", difficulty: "medium" },
  { word: "Compass", category: "objects", difficulty: "hard" },
  { word: "Telescope", category: "objects", difficulty: "hard" },
  { word: "Microscope", category: "objects", difficulty: "hard" },
  { word: "Hourglass", category: "objects", difficulty: "hard" },
  { word: "Magnet", category: "objects", difficulty: "medium" },

  // Countries
  { word: "Japan", category: "countries", difficulty: "medium" },
  { word: "Brazil", category: "countries", difficulty: "medium" },
  { word: "France", category: "countries", difficulty: "medium" },
  { word: "Egypt", category: "countries", difficulty: "medium" },
  { word: "Nepal", category: "countries", difficulty: "medium" },
  { word: "Italy", category: "countries", difficulty: "easy" },
  { word: "Canada", category: "countries", difficulty: "medium" },
  { word: "Australia", category: "countries", difficulty: "hard" },
  { word: "Iceland", category: "countries", difficulty: "hard" },
  { word: "Switzerland", category: "countries", difficulty: "hard" },

  // Nature
  { word: "Sun", category: "nature", difficulty: "easy" },
  { word: "Tree", category: "nature", difficulty: "easy" },
  { word: "Cloud", category: "nature", difficulty: "easy" },
  { word: "Star", category: "nature", difficulty: "easy" },
  { word: "Flower", category: "nature", difficulty: "easy" },
  { word: "Mountain", category: "nature", difficulty: "medium" },
  { word: "Rainbow", category: "nature", difficulty: "medium" },
  { word: "Volcano", category: "nature", difficulty: "medium" },
  { word: "Cactus", category: "nature", difficulty: "medium" },
  { word: "Waterfall", category: "nature", difficulty: "hard" },
  { word: "Tornado", category: "nature", difficulty: "hard" },
  { word: "Coral Reef", category: "nature", difficulty: "hard" },

  // Technology
  { word: "Phone", category: "technology", difficulty: "easy", aliases: ["smartphone", "mobile"] },
  { word: "Laptop", category: "technology", difficulty: "easy" },
  { word: "Robot", category: "technology", difficulty: "easy" },
  { word: "Mouse", category: "technology", difficulty: "easy" },
  { word: "Headphones", category: "technology", difficulty: "medium" },
  { word: "Keyboard", category: "technology", difficulty: "medium" },
  { word: "Controller", category: "technology", difficulty: "medium", aliases: ["gamepad"] },
  { word: "Satellite", category: "technology", difficulty: "hard" },
  { word: "3D Printer", category: "technology", difficulty: "hard" },
  { word: "Solar Panel", category: "technology", difficulty: "hard" },
  { word: "Drone", category: "technology", difficulty: "medium" },

  // Vehicles
  { word: "Car", category: "vehicles", difficulty: "easy" },
  { word: "Bus", category: "vehicles", difficulty: "easy" },
  { word: "Boat", category: "vehicles", difficulty: "easy", aliases: ["ship"] },
  { word: "Train", category: "vehicles", difficulty: "easy" },
  { word: "Bicycle", category: "vehicles", difficulty: "medium", aliases: ["bike"] },
  { word: "Airplane", category: "vehicles", difficulty: "medium", aliases: ["plane"] },
  { word: "Rocket", category: "vehicles", difficulty: "easy" },
  { word: "Helicopter", category: "vehicles", difficulty: "medium" },
  { word: "Submarine", category: "vehicles", difficulty: "hard" },
  { word: "Hot Air Balloon", category: "vehicles", difficulty: "hard" },
  { word: "Tractor", category: "vehicles", difficulty: "medium" },
  { word: "Scooter", category: "vehicles", difficulty: "medium" },

  // Professions
  { word: "Chef", category: "professions", difficulty: "easy", aliases: ["cook"] },
  { word: "Doctor", category: "professions", difficulty: "easy" },
  { word: "Pilot", category: "professions", difficulty: "medium" },
  { word: "Firefighter", category: "professions", difficulty: "medium" },
  { word: "Astronaut", category: "professions", difficulty: "hard" },
  { word: "Detective", category: "professions", difficulty: "hard" },
  { word: "Magician", category: "professions", difficulty: "medium" },
  { word: "Scientist", category: "professions", difficulty: "hard" },
  { word: "Farmer", category: "professions", difficulty: "medium" },
  { word: "Photographer", category: "professions", difficulty: "hard" },

  // Household items
  { word: "Bed", category: "household", difficulty: "easy" },
  { word: "Chair", category: "household", difficulty: "easy" },
  { word: "Lamp", category: "household", difficulty: "easy" },
  { word: "Sofa", category: "household", difficulty: "easy", aliases: ["couch"] },
  { word: "Door", category: "household", difficulty: "easy" },
  { word: "Mirror", category: "household", difficulty: "medium" },
  { word: "Toaster", category: "household", difficulty: "medium" },
  { word: "Vacuum", category: "household", difficulty: "hard", aliases: ["vacuum cleaner"] },
  { word: "Refrigerator", category: "household", difficulty: "hard", aliases: ["fridge"] },
  { word: "Washing Machine", category: "household", difficulty: "hard" },

  // School items
  { word: "Book", category: "school", difficulty: "easy" },
  { word: "Pencil", category: "school", difficulty: "easy" },
  { word: "Ruler", category: "school", difficulty: "easy" },
  { word: "Eraser", category: "school", difficulty: "easy" },
  { word: "Scissors", category: "school", difficulty: "medium" },
  { word: "Blackboard", category: "school", difficulty: "medium", aliases: ["chalkboard"] },
  { word: "Globe", category: "school", difficulty: "medium" },
  { word: "Calculator", category: "school", difficulty: "medium" },
  { word: "Protractor", category: "school", difficulty: "hard" },
  { word: "Locker", category: "school", difficulty: "medium" },

  // Places
  { word: "Beach", category: "places", difficulty: "easy" },
  { word: "Castle", category: "places", difficulty: "medium" },
  { word: "Hospital", category: "places", difficulty: "medium" },
  { word: "Library", category: "places", difficulty: "medium" },
  { word: "Lighthouse", category: "places", difficulty: "hard" },
  { word: "Eiffel Tower", category: "places", difficulty: "medium" },
  { word: "Amusement Park", category: "places", difficulty: "hard" },
  { word: "Treehouse", category: "places", difficulty: "medium" },
  { word: "Space Station", category: "places", difficulty: "hard" },
  { word: "Camping Tent", category: "places", difficulty: "medium", aliases: ["tent"] },

  // Actions
  { word: "Running", category: "actions", difficulty: "easy", aliases: ["run"] },
  { word: "Sleeping", category: "actions", difficulty: "easy", aliases: ["sleep"] },
  { word: "Dancing", category: "actions", difficulty: "easy", aliases: ["dance"] },
  { word: "Fishing", category: "actions", difficulty: "medium" },
  { word: "Cooking", category: "actions", difficulty: "medium" },
  { word: "Juggling", category: "actions", difficulty: "hard" },
  { word: "Skydiving", category: "actions", difficulty: "hard" },
  { word: "Painting", category: "actions", difficulty: "medium" },
  { word: "Climbing", category: "actions", difficulty: "medium" },
  { word: "Snowboarding", category: "actions", difficulty: "hard" },

  // Funny & random
  { word: "Disco Duck", category: "funny", difficulty: "medium" },
  { word: "Sleeping Alien", category: "funny", difficulty: "medium" },
  { word: "T-Rex", category: "funny", difficulty: "easy", aliases: ["trex", "dinosaur"] },
  { word: "Laser Cat", category: "funny", difficulty: "medium" },
  { word: "Banana Peel", category: "funny", difficulty: "easy" },
  { word: "Dancing Cactus", category: "funny", difficulty: "medium" },
  { word: "Ninja Turtle", category: "funny", difficulty: "medium" },
  { word: "Floating Pizza", category: "funny", difficulty: "medium" },
  { word: "Jetpack Pig", category: "funny", difficulty: "hard" },
  { word: "Selfie Stick", category: "funny", difficulty: "hard" },
];

const EXTRA_LANG_BANKS: Record<Exclude<WordLanguage, "en">, DrawWordEntry[]> = {
  es: [
    { word: "Gato", category: "animals", difficulty: "easy", aliases: ["cat"] },
    { word: "Sol", category: "nature", difficulty: "easy", aliases: ["sun"] },
    { word: "Arbol", category: "nature", difficulty: "easy", aliases: ["tree"] },
    { word: "Pelota", category: "sports", difficulty: "easy", aliases: ["ball"] },
    { word: "Manzana", category: "fruits", difficulty: "easy", aliases: ["apple"] },
    { word: "Pizza", category: "food", difficulty: "easy" },
    { word: "Guitarra", category: "objects", difficulty: "medium", aliases: ["guitar"] },
    { word: "Bicicleta", category: "vehicles", difficulty: "medium", aliases: ["bicycle"] },
    { word: "Volcan", category: "nature", difficulty: "medium", aliases: ["volcano"] },
    { word: "Pinguino", category: "animals", difficulty: "medium", aliases: ["penguin"] },
    { word: "Astronauta", category: "professions", difficulty: "hard", aliases: ["astronaut"] },
    { word: "Faro", category: "places", difficulty: "hard", aliases: ["lighthouse"] },
  ],
  fr: [
    { word: "Chat", category: "animals", difficulty: "easy", aliases: ["cat"] },
    { word: "Soleil", category: "nature", difficulty: "easy", aliases: ["sun"] },
    { word: "Arbre", category: "nature", difficulty: "easy", aliases: ["tree"] },
    { word: "Pomme", category: "fruits", difficulty: "easy", aliases: ["apple"] },
    { word: "Croissant", category: "food", difficulty: "medium" },
    { word: "Guitare", category: "objects", difficulty: "medium", aliases: ["guitar"] },
    { word: "Velo", category: "vehicles", difficulty: "medium", aliases: ["bicycle"] },
    { word: "Montagne", category: "nature", difficulty: "medium", aliases: ["mountain"] },
    { word: "Arc-en-ciel", category: "nature", difficulty: "hard", aliases: ["rainbow"] },
    { word: "Phare", category: "places", difficulty: "hard", aliases: ["lighthouse"] },
    { word: "Fusee", category: "vehicles", difficulty: "easy", aliases: ["rocket"] },
    { word: "Tour Eiffel", category: "places", difficulty: "medium", aliases: ["eiffel tower"] },
  ],
};

export function normalizeGuessText(raw: string): string {
  return (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-_']/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const dp = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) dp[j] = j;

  for (let i = 1; i <= la; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= lb; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[lb];
}

export function findWordEntry(word: string): DrawWordEntry | undefined {
  const norm = normalizeGuessText(word);
  return (
    DRAW_WORD_BANK.find((e) => normalizeGuessText(e.word) === norm) ??
    EXTRA_LANG_BANKS.es.find((e) => normalizeGuessText(e.word) === norm) ??
    EXTRA_LANG_BANKS.fr.find((e) => normalizeGuessText(e.word) === norm)
  );
}

export type GuessMatchResult = "exact" | "close" | "wrong";

export function evaluateGuessAgainstWord(
  rawGuess: string,
  secretWord: string,
  customAliases?: string[]
): GuessMatchResult {
  const normGuess = normalizeGuessText(rawGuess);
  const normTarget = normalizeGuessText(secretWord);
  if (!normGuess || !normTarget) return "wrong";

  // Compact comparison ignores spaces/hyphens too ("icecream" matches "Ice Cream", "trex" matches "T-Rex")
  const compactGuess = normGuess.replace(/\s+/g, "");
  const compactTarget = normTarget.replace(/\s+/g, "");

  if (normGuess === normTarget || compactGuess === compactTarget) {
    return "exact";
  }

  const entry = findWordEntry(secretWord);
  const aliases = [...(entry?.aliases ?? []), ...(customAliases ?? [])];
  for (const alias of aliases) {
    const normAlias = normalizeGuessText(alias);
    if (normGuess === normAlias || compactGuess === normAlias.replace(/\s+/g, "")) {
      return "exact";
    }
  }

  // Close-guess feedback ("so close!"): 1 typo on short words, <=2 edits on longer words
  const dist = Math.min(
    levenshteinDistance(normGuess, normTarget),
    levenshteinDistance(compactGuess, compactTarget)
  );
  const threshold = compactTarget.length <= 4 ? 1 : 2;
  if (dist > 0 && dist <= threshold && Math.abs(compactGuess.length - compactTarget.length) <= 2) {
    return "close";
  }

  return "wrong";
}

export interface WordSampleOptions {
  category?: WordCategory;
  difficulty?: WordDifficulty;
  language?: WordLanguage;
  customWords?: string[];
}

export function buildWordPool(options: WordSampleOptions): DrawWordEntry[] {
  const customEntries: DrawWordEntry[] = (options.customWords ?? [])
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && w.length <= 36)
    .map((w) => ({
      word: w,
      category: "funny" as const,
      difficulty: "medium" as const,
    }));

  const baseBank =
    options.language && options.language !== "en"
      ? [...EXTRA_LANG_BANKS[options.language], ...DRAW_WORD_BANK]
      : DRAW_WORD_BANK;

  const filtered = baseBank.filter((entry) => {
    if (options.category && options.category !== "all" && entry.category !== options.category) {
      return false;
    }
    if (
      options.difficulty &&
      options.difficulty !== "mixed" &&
      entry.difficulty !== options.difficulty
    ) {
      return false;
    }
    return true;
  });

  const combined = customEntries.length > 0 ? [...customEntries, ...filtered] : filtered;
  return combined.length >= 3 ? combined : DRAW_WORD_BANK;
}

export function sampleWordChoices(
  options: WordSampleOptions,
  usedWords: Set<string>,
  rng: () => number,
  count = 3
): { choices: DrawWordEntry[]; poolExhausted: boolean } {
  const pool = buildWordPool(options);
  let available = pool.filter((entry) => !usedWords.has(normalizeGuessText(entry.word)));
  let poolExhausted = false;

  if (available.length < count) {
    poolExhausted = true;
    // Fill with unused first, then remaining pool cleanly
    const extra = pool.filter(
      (entry) => !available.some((a) => normalizeGuessText(a.word) === normalizeGuessText(entry.word))
    );
    available = [...available, ...extra];
  }

  // Fair Fisher-Yates shuffle on copy
  const copy = [...available];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return { choices: copy.slice(0, count), poolExhausted };
}

/**
 * Formats a secret word into progressive hint mask (e.g. "_ L _ P _ _ _ _")
 * preserving spaces and hyphens cleanly.
 */
export function buildProgressiveHintMask(word: string, revealedIndices: number[]): string {
  const revealedSet = new Set(revealedIndices);
  const chars = [...word];
  return chars
    .map((ch, idx) => {
      if (ch === " ") return "   ";
      if (ch === "-" || ch === "'") return ch;
      if (!/[A-Za-z0-9\u00C0-\u024F]/.test(ch)) return ch;
      return revealedSet.has(idx) ? ch.toUpperCase() : "_";
    })
    .join(" ");
}

/**
 * Returns per-word letter counts like "3, 5" for "Ice Cream" or "8" for "Elephant".
 */
export function formatWordLengths(word: string): string {
  return word
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/[^A-Za-z0-9\u00C0-\u024F]/g, "").length)
    .filter((len) => len > 0)
    .join(", ");
}

/**
 * Returns candidate indices inside the word eligible for progressive reveal hints.
 */
export function getRevealableIndices(word: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < word.length; i++) {
    if (/[A-Za-z0-9\u00C0-\u024F]/.test(word[i])) {
      out.push(i);
    }
  }
  return out;
}
