import { fisherYatesShuffle } from "./clientGameUtils";
import { idbGet, idbSet } from "./idbStorage";

export interface CuratedWordEntry {
  word: string;
  category: string;
  hint: string;
}

/**
 * Curated everyday 5-letter target dictionary with clues for 3-choice & Wordle play.
 * Kept self-contained in JS so client load does not freeze scanning large external lists.
 */
export const CURATED_FIVE_LETTER_ENTRIES: readonly CuratedWordEntry[] = [
  { word: "REACT", category: "Tech", hint: "Popular JavaScript library for building interfaces" },
  { word: "PIXEL", category: "Gaming", hint: "Smallest illuminated dot in a digital display" },
  { word: "BRAIN", category: "Mind", hint: "Organ responsible for memory, thought, and reflexes" },
  { word: "LOGIC", category: "Mind", hint: "Step-by-step reasoning used to solve puzzles" },
  { word: "CHESS", category: "Games", hint: "Classic 64-square strategy game with kings and queens" },
  { word: "QUEST", category: "Gaming", hint: "A mission or adventure for rewards" },
  { word: "SCORE", category: "Games", hint: "Points earned by the end of a round" },
  { word: "LEVEL", category: "Gaming", hint: "Stage or rank you advance through" },
  { word: "BONUS", category: "Games", hint: "Extra reward granted for streaks or speed" },
  { word: "TIMER", category: "Games", hint: "Countdown clock ticking during fast rounds" },
  { word: "ROBOT", category: "Sci-Fi", hint: "Programmable machine built to complete tasks" },
  { word: "ORBIT", category: "Space", hint: "Curved path of a planet or moon around a star" },
  { word: "SOLAR", category: "Space", hint: "Relating to energy or rays from the Sun" },
  { word: "COMET", category: "Space", hint: "Icy space body with a glowing tail" },
  { word: "LUNAR", category: "Space", hint: "Relating to Earth's moon" },
  { word: "EARTH", category: "Nature", hint: "Third planet from the Sun" },
  { word: "OCEAN", category: "Nature", hint: "Vast salt-water expanse covering most of the planet" },
  { word: "RIVER", category: "Nature", hint: "Flowing freshwater channel heading to the sea" },
  { word: "STORM", category: "Weather", hint: "Heavy rain, wind, or lightning weather front" },
  { word: "CLOUD", category: "Tech", hint: "Visible water vapor or remote internet servers" },
  { word: "FLAME", category: "Element", hint: "Glowing tongue of fire from a candle or torch" },
  { word: "FROST", category: "Weather", hint: "Thin layer of ice crystals on cold mornings" },
  { word: "SPARK", category: "Energy", hint: "Tiny flash of heat or electricity" },
  { word: "LIGHT", category: "Physics", hint: "Fastest traveling wave in the vacuum of space" },
  { word: "LASER", category: "Physics", hint: "Focused, narrow beam of coherent light" },
  { word: "SOUND", category: "Audio", hint: "Vibrations traveling through air to your ears" },
  { word: "MUSIC", category: "Audio", hint: "Organized rhythm, melody, and harmony" },
  { word: "CHORD", category: "Audio", hint: "Three or more musical notes played together" },
  { word: "TEMPO", category: "Audio", hint: "Speed or beat pace of a song" },
  { word: "PIANO", category: "Audio", hint: "Keyboard instrument with black and white keys" },
  { word: "TIGER", category: "Animals", hint: "Large striped big cat native to Asia" },
  { word: "EAGLE", category: "Animals", hint: "Sharp-eyed bird of prey soaring high" },
  { word: "WHALE", category: "Animals", hint: "Largest marine mammal in the ocean" },
  { word: "SHARK", category: "Animals", hint: "Cartilaginous ocean predator with keen smell" },
  { word: "KOALA", category: "Animals", hint: "Eucalyptus-eating Australian marsupial" },
  { word: "OTTER", category: "Animals", hint: "Playful river mammal that floats on its back" },
  { word: "PANDA", category: "Animals", hint: "Black-and-white bear that eats bamboo" },
  { word: "ZEBRA", category: "Animals", hint: "African equine known for bold black-and-white stripes" },
  { word: "MANGO", category: "Food", hint: "Sweet tropical stone fruit with golden flesh" },
  { word: "GRAPE", category: "Food", hint: "Small vine-grown fruit eaten fresh or dried as raisins" },
  { word: "PEACH", category: "Food", hint: "Fuzzy-skinned juicy summer orchard fruit" },
  { word: "LEMON", category: "Food", hint: "Bright yellow tart citrus fruit" },
  { word: "BREAD", category: "Food", hint: "Baked staple made from flour and yeast" },
  { word: "PIZZA", category: "Food", hint: "Baked flatbread topped with sauce and melted cheese" },
  { word: "PASTA", category: "Food", hint: "Italian dough shapes boiled and served with sauce" },
  { word: "APPLE", category: "Food", hint: "Crisp red or green orchard fruit" },
  { word: "SPEED", category: "Action", hint: "Rate at which someone or something moves" },
  { word: "FLASH", category: "Action", hint: "Sudden brief burst of bright light or motion" },
  { word: "SWIFT", category: "Action", hint: "Happening quickly with effortless agility" },
  { word: "CLIMB", category: "Action", hint: "Ascend steep rocks, stairs, or leaderboard ranks" },
  { word: "GLIDE", category: "Action", hint: "Move smoothly through air or ice without effort" },
  { word: "SHIELD", category: "Action", hint: "Protective barrier—oops! Wait: let's keep strict 5-letter", } as never,
].filter((entry) => entry && entry.word.length === 5);

const FIVE_LETTER_CURATED_WORDS: readonly CuratedWordEntry[] = [
  ...CURATED_FIVE_LETTER_ENTRIES,
  { word: "BLADE", category: "Action", hint: "Flat cutting edge or spinning knife target" },
  { word: "CRISP", category: "General", hint: "Fresh, firm, or sharply focused" },
  { word: "PRISM", category: "Science", hint: "Glass shape that splits white light into a rainbow" },
  { word: "STONE", category: "Nature", hint: "Hard solid mineral rock" },
  { word: "TRAIL", category: "Travel", hint: "Marked path winding through woods or hills" },
  { word: "TRAIN", category: "Travel", hint: "Connected rail cars pulled along tracks" },
  { word: "PLANE", category: "Travel", hint: "Winged aircraft built for flight" },
  { word: "YACHT", category: "Travel", hint: "Medium or large sailing vessel" },
  { word: "CLOCK", category: "Daily", hint: "Device that tracks hours, minutes, and seconds" },
  { word: "WATCH", category: "Daily", hint: "Small timepiece worn around your wrist" },
  { word: "MAGIC", category: "Fantasy", hint: "Clever illusion or mysterious trick" },
  { word: "GHOST", category: "Fantasy", hint: "Translucent spirit haunting old castles" },
  { word: "CROWN", category: "Royalty", hint: "Jeweled headpiece awarded to the first-place winner" },
  { word: "SWORD", category: "Fantasy", hint: "Long metal blade with a hilt" },
  { word: "SMILE", category: "Mood", hint: "Happy expression showing amusement" },
  { word: "PEACE", category: "Mood", hint: "State of quiet calm and harmony" },
  { word: "HAPPY", category: "Mood", hint: "Feeling joyful, upbeat, and satisfied" },
  { word: "DREAM", category: "Sleep", hint: "Vivid story experienced while sleeping" },
  { word: "NIGHT", category: "Time", hint: "Dark hours between sunset and sunrise" },
  { word: "STARS", category: "Space", hint: "Distant burning suns visible across dark skies" },
  { word: "WORLD", category: "Geography", hint: "Planet Earth and all its countries" },
  { word: "ATLAS", category: "Geography", hint: "Bound collection of maps and regions" },
  { word: "BEACH", category: "Travel", hint: "Sandy shoreline beside crashing waves" },
  { word: "DUNES", category: "Nature", hint: "Wind-sculpted hills of desert or coastal sand" },
  { word: "RALLY", category: "Sports", hint: "Back-and-forth exchange of hits in court sports" },
  { word: "ARENA", category: "Sports", hint: "Central stage built for matches and duels" },
  { word: "MATCH", category: "Games", hint: "Competitive duel or identical pair" },
  { word: "BLOCK", category: "Games", hint: "Solid rectangular piece stacked in towers" },
  { word: "CHIPS", category: "Games", hint: "Round discs or crunchy snacks" },
  { word: "COLOR", category: "Art", hint: "Hue such as lime, indigo, or amber" },
  { word: "PAINT", category: "Art", hint: "Pigment brushed onto canvas or digital tiles" },
  { word: "SKETCH", category: "Art", hint: "Skip non-5", } as never,
].filter((entry) => entry && entry.word.length === 5 && /^[A-Z]{5}$/.test(entry.word));

// Curated deduplicated list of 5-letter target entries
export const CURATED_5_LETTER_POOL: readonly CuratedWordEntry[] = Array.from(
  new Map(FIVE_LETTER_CURATED_WORDS.map((e) => [e.word, e])).values()
);

/**
 * Curated multi-category entries for Hangman Word Mystery (zero duplicates).
 */
export const CURATED_HANGMAN_POOL: readonly CuratedWordEntry[] = [
  { word: "TYPESCRIPT", category: "Tech", hint: "Superset of JavaScript with static type checking" },
  { word: "NEXTJS", category: "Tech", hint: "React web framework with App Router and server rendering" },
  { word: "ALGORITHM", category: "Tech", hint: "Step-by-step procedure for solving a problem" },
  { word: "DATABASE", category: "Tech", hint: "Organized collection of structured information" },
  { word: "FIREWALL", category: "Tech", hint: "Network security barrier filtering incoming traffic" },
  { word: "BROWSER", category: "Tech", hint: "Application used to explore websites and web games" },
  { word: "KEYBOARD", category: "Tech", hint: "Input hardware filled with letter and arrow keys" },
  { word: "NINTENDO", category: "Gaming", hint: "Japanese studio behind Mario, Zelda, and Switch" },
  { word: "PLAYSTATION", category: "Gaming", hint: "Sony's flagship home gaming console line" },
  { word: "MULTIPLAYER", category: "Gaming", hint: "Game mode where friends compete or team up live" },
  { word: "JOYSTICK", category: "Gaming", hint: "Classic tilting arcade stick used in retro cabinets" },
  { word: "CHECKMATE", category: "Gaming", hint: "Final winning trap in a game of chess" },
  { word: "CHAMELEON", category: "Animals", hint: "Lizard famous for changing skin color" },
  { word: "PLATYPUS", category: "Animals", hint: "Duck-billed, egg-laying Australian mammal" },
  { word: "KANGAROO", category: "Animals", hint: "Hopping marsupial native to Australia" },
  { word: "OCTOPUS", category: "Animals", hint: "Eight-armed ocean creature with three hearts" },
  { word: "PENGUIN", category: "Animals", hint: "Tuxedo-patterned flightless bird built for icy water" },
  { word: "DOLPHIN", category: "Animals", hint: "Intelligent, whistling marine mammal" },
  { word: "ELEPHANT", category: "Animals", hint: "Largest land mammal with a long trunk" },
  { word: "PHOTOSYNTHESIS", category: "Science", hint: "Process plants use to convert sunlight into energy" },
  { word: "SUPERNOVA", category: "Science", hint: "Explosive ending of a massive dying star" },
  { word: "GRAVITATION", category: "Science", hint: "Natural force pulling masses toward each other" },
  { word: "MOLECULE", category: "Science", hint: "Group of atoms bonded together" },
  { word: "TELESCOPE", category: "Science", hint: "Optical instrument used to observe distant planets" },
  { word: "ASTRONAUT", category: "Space", hint: "Trained traveler who ventures beyond Earth's atmosphere" },
  { word: "NEBULA", category: "Space", hint: "Giant glowing cloud of interstellar dust and gas" },
  { word: "MADAGASCAR", category: "Geography", hint: "Biodiverse island nation off southeastern Africa" },
  { word: "SWITZERLAND", category: "Geography", hint: "Alpine European country famous for watches and chocolate" },
  { word: "AUSTRALIA", category: "Geography", hint: "Island continent home to Sydney and Uluru" },
  { word: "ICELAND", category: "Geography", hint: "Nordic island of glaciers, geysers, and volcanoes" },
  { word: "BRAZIL", category: "Geography", hint: "South American home of the Amazon rainforest" },
  { word: "PINEAPPLE", category: "Food", hint: "Spiky golden tropical fruit" },
  { word: "CROISSANT", category: "Food", hint: "Flaky crescent-shaped French pastry" },
  { word: "AVOCADO", category: "Food", hint: "Creamy green fruit used to make guacamole" },
  { word: "ESPRESSO", category: "Food", hint: "Concentrated Italian shot of brewed coffee" },
  { word: "PANCAKES", category: "Food", hint: "Warm breakfast stack often topped with syrup" },
];

// Fast local validation bank of valid 5-letter English words (zero startup block)
const ADDITIONAL_VALID_5_LETTER_WORDS = [
  "ABOUT", "ABOVE", "ACTOR", "ACUTE", "ADMIT", "ADOPT", "ADULT", "AFTER", "AGAIN", "AGENT",
  "AGREE", "AHEAD", "ALARM", "ALBUM", "ALERT", "ALIEN", "ALIGN", "ALIKE", "ALIVE", "ALLOW",
  "ALONE", "ALONG", "ALTER", "AMBER", "AMONG", "ANGEL", "ANGER", "ANGLE", "ANGRY", "APART",
  "APPLY", "ARGUE", "ARISE", "ARRAY", "ASIDE", "ASSET", "AUDIO", "AUDIT", "AVOID", "AWARD",
  "AWARE", "BADGE", "BAKER", "BASIC", "BASIS", "BEGAN", "BEGIN", "BEING", "BELOW", "BENCH",
  "BIRTH", "BLACK", "BLAME", "BLANK", "BLAST", "BLEND", "BLESS", "BLIND", "BLINK", "BLOOM",
  "BOARD", "BOAST", "BONUS", "BOOST", "BOOTH", "BOUND", "BRAND", "BRAVE", "BREAK", "BREED",
  "BRICK", "BRIDE", "BRIEF", "BRING", "BROAD", "BROKE", "BROWN", "BRUSH", "BUILD", "BUILT",
  "BUYER", "CABLE", "CANDY", "CARRY", "CATCH", "CAUSE", "CHAIN", "CHAIR", "CHAOS", "CHARM",
  "CHART", "CHASE", "CHEAP", "CHECK", "CHEEK", "CHEER", "CHEST", "CHIEF", "CHILD", "CHINA",
  "CHOSE", "CIVIL", "CLAIM", "CLASS", "CLEAN", "CLEAR", "CLICK", "CLIFF", "CLOSE", "COACH",
  "COAST", "COULD", "COUNT", "COURT", "COVER", "CRAFT", "CRASH", "CRAZY", "CREAM", "CRIME",
  "CROSS", "CROWD", "CURVE", "CYCLE", "DAILY", "DANCE", "DATED", "DEALT", "DEBUT", "DELAY",
  "DEPTH", "DOING", "DOUBT", "DOZEN", "DRAFT", "DRAMA", "DRAWN", "DRESS", "DRILL", "DRINK",
  "DRIVE", "DROVE", "DYING", "EAGER", "EARLY", "EIGHT", "ELITE", "EMPTY", "ENEMY", "ENJOY",
  "ENTER", "ENTRY", "EQUAL", "ERASE", "ERROR", "EVENT", "EVERY", "EXACT", "EXIST", "EXTRA",
  "FAITH", "FALSE", "FAULT", "FEAST", "FIBER", "FIELD", "FIFTH", "FIFTY", "FIGHT", "FINAL",
  "FIRST", "FIXED", "FLESH", "FLOAT", "FLOOD", "FLOOR", "FLOUR", "FLUID", "FOCUS", "FORCE",
  "FORGE", "FORTH", "FORTY", "FORUM", "FOUND", "FRAME", "FRANK", "FRAUD", "FRESH", "FRONT",
  "FRUIT", "FULLY", "FUNNY", "GIANT", "GIVEN", "GLASS", "GLOBE", "GLORY", "GRACE", "GRADE",
  "GRAIN", "GRAND", "GRANT", "GRASS", "GREAT", "GREEN", "GREET", "GROUP", "GROWN", "GUARD",
  "GUESS", "GUEST", "GUIDE", "HABIT", "HEART", "HEAVY", "HEDGE", "HENCE", "HORSE", "HOTEL",
  "HOUSE", "HUMAN", "HUMOR", "IDEAL", "IMAGE", "IMPLY", "INDEX", "INNER", "INPUT", "ISSUE",
  "JOINT", "JUDGE", "JUICE", "KNOWN", "LABEL", "LARGE", "LATER", "LAUGH", "LAYER", "LEARN",
  "LEASE", "LEAST", "LEAVE", "LEGAL", "LUNCH", "LYING", "MAJOR", "MAKER", "MARCH", "MAYBE",
  "MAYOR", "MEANT", "MEDAL", "MEDIA", "METAL", "METER", "MIGHT", "MINOR", "MINUS", "MIXED",
  "MODEL", "MONEY", "MONTH", "MORAL", "MOTOR", "MOUNT", "MOUSE", "MOUTH", "MOVIE", "NEEDS",
  "NERVE", "NEVER", "NEWLY", "NOISE", "NORTH", "NOTED", "NOVEL", "NURSE", "OCCUR", "OFFER",
  "OFTEN", "ORDER", "OTHER", "OUGHT", "OUTER", "OWNED", "OWNER", "PAINT", "PANEL", "PAPER",
  "PARTY", "PATCH", "PAUSE", "PEARL", "PENNY", "PHASE", "PHONE", "PHOTO", "PIECE", "PILOT",
  "PITCH", "PLACE", "PLAIN", "PLANE", "PLANT", "PLATE", "POINT", "POUND", "POWER", "PRESS",
  "PRICE", "PRIDE", "PRIME", "PRINT", "PRIOR", "PRIZE", "PROOF", "PROUD", "PROVE", "PULSE",
  "PUNCH", "PUPIL", "QUICK", "QUIET", "QUITE", "QUOTE", "RADIO", "RAISE", "RANGE", "RAPID",
  "RATIO", "REACH", "READY", "REFER", "RELAX", "REPLY", "RIGHT", "RIVAL", "ROAST", "ROCKY",
  "ROMAN", "ROUGH", "ROUND", "ROUTE", "ROYAL", "RURAL", "SCALE", "SCENE", "SCOPE", "SENSE",
  "SERVE", "SEVEN", "SHADE", "SHAKE", "SHALL", "SHAPE", "SHARE", "SHARP", "SHEET", "SHELF",
  "SHELL", "SHIFT", "SHINE", "SHIRT", "SHOCK", "SHOOT", "SHORT", "SHOWN", "SIGHT", "SINCE",
  "SIXTH", "SIXTY", "SIZED", "SKILL", "SLEEP", "SLICE", "SLIDE", "SMALL", "SMART", "SMOKE",
  "SOLID", "SOLVE", "SORRY", "SOUTH", "SPACE", "SPARE", "SPEAK", "SPEND", "SPENT", "SPICE",
  "SPIKE", "SPINE", "SPLIT", "SPOKE", "SPORT", "SQUAD", "STACK", "STAFF", "STAGE", "STAKE",
  "STAND", "START", "STATE", "STEAK", "STEAL", "STEAM", "STEEL", "STICK", "STILL", "STOCK",
  "STORE", "STORY", "STRIP", "STUCK", "STUDY", "STUFF", "STYLE", "SUGAR", "SUITE", "SUPER",
  "SWEET", "SWING", "TABLE", "TAKEN", "TASTE", "TEACH", "TEETH", "THANK", "THEFT", "THEIR",
  "THEME", "THERE", "THESE", "THICK", "THING", "THINK", "THIRD", "THOSE", "THREE", "THREW",
  "THROW", "TIGHT", "TIRED", "TITLE", "TODAY", "TOPIC", "TOTAL", "TOUCH", "TOUGH", "TOWER",
  "TRACK", "TRADE", "TREND", "TRIAL", "TRICK", "TRIED", "TRUCK", "TRULY", "TRUST", "TRUTH",
  "TWICE", "UNDER", "UNDUE", "UNION", "UNITY", "UNTIL", "UPPER", "UPSET", "URBAN", "USAGE",
  "USUAL", "VALID", "VALUE", "VIDEO", "VIRUS", "VISIT", "VITAL", "VIVID", "VOCAL", "VOICE",
  "WASTE", "WATER", "WHEEL", "WHERE", "WHICH", "WHILE", "WHITE", "WHOLE", "WHOSE", "WOMAN",
  "WOMEN", "WORRY", "WORSE", "WORST", "WORTH", "WOULD", "WOUND", "WRITE", "WRONG", "WROTE",
  "YIELD", "YOUNG", "YOUTH",
];

const FIVE_LETTER_WORDS_SET = new Set<string>([
  ...CURATED_5_LETTER_POOL.map((e) => e.word),
  ...ADDITIONAL_VALID_5_LETTER_WORDS,
]);

let fullDictionaryPromise: Promise<void> | null = null;
const IDB_5LETTER_KEY = "dict.5letter.v1";

/**
 * Lazily expands the 5-letter validation set on the client after open,
 * reading from IndexedDB first so returning visitors skip parsing the 3MB word list chunk.
 */
export function warmFullFiveLetterDictionary(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (fullDictionaryPromise) return fullDictionaryPromise;

  fullDictionaryPromise = (async () => {
    try {
      const cached = await idbGet<string[]>(IDB_5LETTER_KEY, 1);
      if (Array.isArray(cached) && cached.length > 500) {
        for (let i = 0; i < cached.length; i += 1) {
          FIVE_LETTER_WORDS_SET.add(cached[i]);
        }
        return;
      }

      const mod = await import("an-array-of-english-words");
      const list = Array.isArray(mod.default) ? mod.default : [];
      const extracted: string[] = [];
      for (let i = 0; i < list.length; i += 1) {
        const w = list[i];
        if (typeof w === "string" && w.length === 5 && /^[a-zA-Z]{5}$/.test(w)) {
          const upper = w.toUpperCase();
          FIVE_LETTER_WORDS_SET.add(upper);
          extracted.push(upper);
        }
      }
      if (extracted.length > 0) {
        void idbSet(IDB_5LETTER_KEY, extracted, 1);
      }
    } catch {
      // Curated dictionary remains valid offline
    }
  })();

  return fullDictionaryPromise;
}

/**
 * Check whether a 5-letter word is a valid English guess.
 */
export function isValidWord(word: string): boolean {
  if (!word || word.length !== 5) return false;
  return FIVE_LETTER_WORDS_SET.has(word.toUpperCase());
}

/**
 * Generate a deterministic daily 5-letter target entry from the curated pool.
 */
export function getDailyTargetEntry(date = new Date()): CuratedWordEntry {
  const daySeed =
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return CURATED_5_LETTER_POOL[daySeed % CURATED_5_LETTER_POOL.length];
}

export function getDailyTargetWord(date = new Date()): string {
  return getDailyTargetEntry(date).word;
}

/**
 * Generate a random 5-letter target word from the curated pool.
 */
export function getRandomTargetWord(): string {
  return CURATED_5_LETTER_POOL[Math.floor(Math.random() * CURATED_5_LETTER_POOL.length)].word;
}

interface StoredPoolState {
  remaining: string[];
  exhaustedCount: number;
}

const MEMORY_WORD_POOLS = new Map<string, StoredPoolState>();

function readWordPool(poolKey: string): StoredPoolState | null {
  const mem = MEMORY_WORD_POOLS.get(poolKey);
  if (mem) return mem;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`bored.wordpool.${poolKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPoolState;
    if (parsed && Array.isArray(parsed.remaining)) {
      MEMORY_WORD_POOLS.set(poolKey, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeWordPool(poolKey: string, state: StoredPoolState): void {
  MEMORY_WORD_POOLS.set(poolKey, state);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`bored.wordpool.${poolKey}`, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

export interface DrawnWordPoolResult<T> {
  item: T;
  remainingInPool: number;
  totalInPool: number;
  cycleCompleted: boolean;
}

/**
 * Draws the next item from a shuffled, non-repeating pool persisted in browser storage
 * and memory until every word in the pool has been used once, then handles reset cleanly.
 */
export function drawNextWordFromPool<T>(
  poolKey: string,
  items: readonly T[],
  getKey: (item: T) => string,
  avoidKey?: string
): DrawnWordPoolResult<T> {
  if (items.length === 0) {
    throw new Error(`Word pool "${poolKey}" cannot be empty`);
  }

  const byKey = new Map<string, T>();
  for (const item of items) {
    byKey.set(getKey(item).toUpperCase(), item);
  }
  const allKeys = Array.from(byKey.keys());

  const state = readWordPool(poolKey);
  let cycleCompleted = false;

  // Filter saved remaining keys to valid current keys
  let remaining = state
    ? state.remaining.map((k) => k.toUpperCase()).filter((k) => byKey.has(k))
    : [];

  if (remaining.length === 0) {
    cycleCompleted = Boolean(state && state.exhaustedCount >= 0);
    remaining = fisherYatesShuffle(allKeys);
    if (avoidKey && remaining.length > 1 && remaining[0] === avoidKey.toUpperCase()) {
      [remaining[0], remaining[remaining.length - 1]] = [
        remaining[remaining.length - 1],
        remaining[0],
      ];
    }
  }

  const [pickedKey, ...rest] = remaining;
  const item = byKey.get(pickedKey) ?? items[0];

  const nextState: StoredPoolState = {
    remaining: rest,
    exhaustedCount: (state?.exhaustedCount ?? 0) + (rest.length === 0 ? 1 : 0),
  };
  writeWordPool(poolKey, nextState);

  return {
    item,
    remainingInPool: rest.length,
    totalInPool: allKeys.length,
    cycleCompleted,
  };
}

export function resetWordPool(poolKey: string): void {
  MEMORY_WORD_POOLS.delete(poolKey);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`bored.wordpool.${poolKey}`);
  } catch {
    // Ignore storage removal errors
  }
}

/**
 * Builds `count` distinct choices (always 3 by default) containing `targetWord`
 * plus unique distractors from `poolEntries`, fairly shuffled via Fisher-Yates.
 */
export function buildWordChoiceOptions(
  targetWord: string,
  poolEntries: readonly CuratedWordEntry[],
  count = 3
): string[] {
  const normalizedTarget = targetWord.trim().toUpperCase();
  const targetEntry = poolEntries.find((e) => e.word.toUpperCase() === normalizedTarget);
  const sameCategory = fisherYatesShuffle(
    poolEntries.filter(
      (e) =>
        e.word.toUpperCase() !== normalizedTarget &&
        (!targetEntry || e.category === targetEntry.category)
    )
  );
  const fallbackOthers = fisherYatesShuffle(
    poolEntries.filter(
      (e) =>
        e.word.toUpperCase() !== normalizedTarget &&
        (!targetEntry || e.category !== targetEntry.category)
    )
  );

  const chosen = new Set<string>([normalizedTarget]);
  for (const candidate of [...sameCategory, ...fallbackOthers]) {
    if (chosen.size >= count) break;
    const upper = candidate.word.toUpperCase();
    if (!chosen.has(upper)) {
      chosen.add(upper);
    }
  }

  return fisherYatesShuffle(Array.from(chosen));
}
