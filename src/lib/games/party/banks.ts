import englishWords from "an-array-of-english-words";

const WORD_SET = new Set<string>(
  englishWords.filter((w) => /^[a-z]{3,}$/i.test(w)).map((w) => w.toLowerCase())
);

export const IMPOSTER_TOPICS: Array<{ category: string; word: string }> = [
  { category: "Fruit", word: "Pineapple" },
  { category: "Space", word: "Astronaut" },
  { category: "Sport", word: "Basketball" },
  { category: "Ocean", word: "Submarine" },
  { category: "Music", word: "Saxophone" },
  { category: "Weather", word: "Lightning" },
  { category: "Food", word: "Croissant" },
  { category: "Place", word: "Volcano" },
  { category: "Animal", word: "Chameleon" },
  { category: "Tech", word: "Keyboard" },
  { category: "Travel", word: "Passport" },
  { category: "Game", word: "Chessboard" },
  { category: "Mountain", word: "Himalayas" },
  { category: "Drink", word: "Espresso" },
  { category: "Fantasy", word: "Dragon" },
  { category: "Tool", word: "Compass" },
];

export const TYPING_PASSAGES: string[] = [
  "Neon signs flicker across the midnight arcade while rival players lock eyes on the glowing finish line.",
  "Precision beats panic when every keystroke launches your starship past tumbling asteroid fields.",
  "From Kathmandu valleys to orbital stations, crisp rhythm and clean focus always win the speedrun.",
  "Secret chambers unlock smoothly once two coordinates align beneath the emerald beacon.",
  "Great puzzle designers hide simple elegance behind layers of playful motion and sharp timing.",
  "Hold steady along the skyline track as synth bass pulses push every jump closer to perfection.",
];

export const EMOJI_MOVIE_PUZZLES: Array<{
  emojis: string;
  title: string;
  aliases?: string[];
  hint: string;
  year: number;
}> = [
  { emojis: "🦁 👑 🌅", title: "The Lion King", aliases: ["lion king"], hint: "Savanna royal cub learns Hakuna Matata.", year: 1994 },
  { emojis: "🚢 🧊 💔", title: "Titanic", hint: "Unsinkable ocean liner meets an iceberg.", year: 1997 },
  { emojis: "🕷️ 🕸️ 🏙️", title: "Spider-Man", aliases: ["spiderman", "spider man"], hint: "Friendly neighborhood wall-crawler in NYC.", year: 2002 },
  { emojis: "🧙‍♂️ 💍 🌋", title: "The Lord of the Rings", aliases: ["lord of the rings", "lotr"], hint: "Quest to destroy One Ring in Mount Doom.", year: 2001 },
  { emojis: "🦖 🦕 🏞️", title: "Jurassic Park", hint: "Cloned dinosaurs escape their island theme park.", year: 1993 },
  { emojis: "🚀 👨‍🚀 🕳️", title: "Interstellar", hint: "Through a wormhole to save humanity's future.", year: 2014 },
  { emojis: "🤡 🦇 🃏", title: "The Dark Knight", aliases: ["dark knight", "batman"], hint: "Gotham's masked vigilante faces chaotic Joker.", year: 2008 },
  { emojis: "🎈 🏠 👴", title: "Up", hint: "Floating house carried to Paradise Falls by balloons.", year: 2009 },
  { emojis: "🤖 🌱 🚀", title: "WALL-E", aliases: ["walle", "wall e"], hint: "Tiny trash-compacting robot finds a sprout.", year: 2008 },
  { emojis: "❄️ 👸 ⛄", title: "Frozen", hint: "Two royal sisters and an enchanted winter kingdom.", year: 2013 },
  { emojis: "🐠 🔍 🌊", title: "Finding Nemo", hint: "Clownfish father crosses the ocean to Sydney.", year: 2003 },
  { emojis: "🐀 👨‍🍳 🍲", title: "Ratatouille", hint: "Gourmet rodent secretly cooks in Paris.", year: 2007 },
  { emojis: "🕶️ 💊 💻", title: "The Matrix", aliases: ["matrix"], hint: "Red pill reveals simulated reality.", year: 1999 },
  { emojis: "🌀 🧠 🛏️", title: "Inception", hint: "Thieves plant an idea deep inside shared dreams.", year: 2010 },
  { emojis: "⚡ 🚗 🕰️", title: "Back to the Future", hint: "DeLorean hits 88 mph to jump decades.", year: 1985 },
  { emojis: "🦈 🏖️ 🚤", title: "Jaws", hint: "Giant great white terrorizes Amity Island.", year: 1975 },
  { emojis: "👻 🚫 🔫", title: "Ghostbusters", hint: "Who you gonna call in New York?", year: 1984 },
  { emojis: "🎸 💀 🌺", title: "Coco", hint: "Young musician visits the vibrant Land of the Dead.", year: 2017 },
  { emojis: "🐉 🏮 🏯", title: "Spirited Away", hint: "Girl works in a bathhouse of spirits to free parents.", year: 2001 },
  { emojis: "🤠 🚀 🧸", title: "Toy Story", hint: "Pull-string cowboy meets an astronaut action figure.", year: 1995 },
  { emojis: "🐼 🥋 🍜", title: "Kung Fu Panda", hint: "Noodle-loving panda becomes Dragon Warrior.", year: 2008 },
  { emojis: "🎩 🍫 🏭", title: "Charlie and the Chocolate Factory", aliases: ["willy wonka"], hint: "Five golden tickets grant tour of sweet factory.", year: 2005 },
  { emojis: "🏎️ ⚡ 🏁", title: "Cars", hint: "Rookie racecar gets stranded in Radiator Springs.", year: 2006 },
  { emojis: "🧪 🧟 🌧️", title: "Frankenstein", hint: "Scientist brings stitched creation to life.", year: 1931 },
  { emojis: "👽 🚲 🌕", title: "E.T.", aliases: ["et", "et the extraterrestrial"], hint: "Alien phones home by bicycle silhouette.", year: 1982 },
  { emojis: "🏴‍☠️ 🧭 🐙", title: "Pirates of the Caribbean", hint: "Captain Jack Sparrow sails the Black Pearl.", year: 2003 },
  { emojis: "🦊 🐰 🚓", title: "Zootopia", hint: "Rookie rabbit cop teams up with slick fox.", year: 2016 },
  { emojis: "🧝‍♀️ 🏹 🔥", title: "The Hunger Games", aliases: ["hunger games"], hint: "Mockingjay tribute competes across Capitol arenas.", year: 2012 },
  { emojis: "🥊 🪜 🏆", title: "Rocky", hint: "Underdog boxer runs up Philadelphia steps.", year: 1976 },
  { emojis: "🌋 🏝️ ⛵", title: "Moana", hint: "Polynesian wayfinder sails beyond the reef.", year: 2016 },
];

export const DRAW_WORDS: string[] = [
  "Rocket", "Elephant", "Volcano", "Guitar", "Lighthouse", "Penguin", "Helicopter",
  "Cactus", "Submarine", "Castle", "Bicycle", "Telescope", "Crown", "Pizza",
  "Octopus", "Mountain", "Spaceship", "Anchor", "Compass", "Snowman", "Dragon",
  "Microscope", "Rainbow", "Campfire", "Tornado", "Trophy", "Backpack", "Robot",
  "Sailboat", "Dinosaur", "Umbrella", "Pyramid", "Surfboard", "Wizard",
];

export const SAMPLE_TWO_TRUTHS: Array<{ statements: [string, string, string]; lieIndex: 0 | 1 | 2 }> = [
  {
    statements: [
      "Honey never spoils and remains edible for thousands of years.",
      "Bananas grow underground like potatoes.",
      "Octopuses have three hearts.",
    ],
    lieIndex: 1,
  },
  {
    statements: [
      "Venus spins clockwise compared to most planets.",
      "Sound travels faster through steel than through air.",
      "Mount Everest is located in South America.",
    ],
    lieIndex: 2,
  },
  {
    statements: [
      "A group of flamingos is called a flamboyance.",
      "Sharks have more bones in their bodies than humans.",
      "Wombat droppings are naturally cube-shaped.",
    ],
    lieIndex: 1,
  },
];

export function normalizeGuessText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isValidDictionaryWord(word: string): boolean {
  const clean = word.trim().toLowerCase();
  return clean.length >= 3 && WORD_SET.has(clean);
}

export function matchesMovieGuess(
  guess: string,
  puzzle: (typeof EMOJI_MOVIE_PUZZLES)[number]
): boolean {
  const norm = normalizeGuessText(guess);
  if (!norm) return false;
  if (norm === normalizeGuessText(puzzle.title)) return true;
  return Boolean(puzzle.aliases?.some((a) => normalizeGuessText(a) === norm));
}
