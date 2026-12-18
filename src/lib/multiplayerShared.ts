export type MultiplayerGameType =
  | "dots-and-boxes"
  | "nine-mens-morris"
  | "connect-4"
  | "memory-duel"
  | "tic-tac-toe"
  | "quiz-battle"
  | "bomb-pass"
  | "rps-arena"
  | "reaction-duel"
  | "number-guess"
  | "find-the-imposter"
  | "typing-race"
  | "word-chain"
  | "two-truths-and-a-lie"
  | "emoji-movie-challenge"
  | "draw-and-guess"
  | "guess-the-location"
  | "snake-battle"
  | "balloon-battle"
  | "archery-duel"
  | "air-hockey"
  | "pool-battle"
  | "territory-wars"
  | "king-of-the-platform"
  | "last-one-standing"
  | "alien-arena"
  | "alien-racing"
  | "exact-match";

export const GAME_TITLES: Record<MultiplayerGameType, string> = {
  "dots-and-boxes": "Dots & Boxes Duel",
  "nine-mens-morris": "Nine Men's Morris",
  "connect-4": "Connect 4 Duel",
  "memory-duel": "Memory Card Duel",
  "tic-tac-toe": "Tic-Tac-Toe Blitz",
  "quiz-battle": "Quiz Battle",
  "bomb-pass": "Bomb Pass",
  "rps-arena": "Rock Paper Scissors Arena",
  "reaction-duel": "Reaction Duel",
  "number-guess": "Number Guess Duel",
  "find-the-imposter": "Find the Imposter",
  "typing-race": "Typing Race",
  "word-chain": "Word Chain",
  "two-truths-and-a-lie": "Two Truths and a Lie",
  "emoji-movie-challenge": "Emoji Movie Challenge",
  "draw-and-guess": "Draw & Guess",
  "guess-the-location": "Guess the Location",
  "snake-battle": "Snake Battle",
  "balloon-battle": "Balloon Battle",
  "archery-duel": "Archery Duel",
  "air-hockey": "Air Hockey",
  "pool-battle": "Pool Battle",
  "territory-wars": "Territory Wars",
  "king-of-the-platform": "King of the Platform",
  "last-one-standing": "Last One Standing",
  "alien-arena": "Alien Arena",
  "alien-racing": "Alien Racing",
  "exact-match": "Exact Match 1–5",
};

export const VALID_GAME_TYPES: MultiplayerGameType[] = [
  "dots-and-boxes",
  "nine-mens-morris",
  "connect-4",
  "memory-duel",
  "tic-tac-toe",
  "quiz-battle",
  "bomb-pass",
  "rps-arena",
  "reaction-duel",
  "number-guess",
  "find-the-imposter",
  "typing-race",
  "word-chain",
  "two-truths-and-a-lie",
  "emoji-movie-challenge",
  "draw-and-guess",
  "guess-the-location",
  "snake-battle",
  "balloon-battle",
  "archery-duel",
  "air-hockey",
  "pool-battle",
  "territory-wars",
  "king-of-the-platform",
  "last-one-standing",
  "alien-arena",
  "alien-racing",
  "exact-match",
];

export const MORRIS_ADJACENCY: Record<number, number[]> = {
  0: [1, 7],
  1: [0, 2, 9],
  2: [1, 3],
  3: [2, 4, 11],
  4: [3, 5],
  5: [4, 6, 13],
  6: [5, 7],
  7: [0, 6, 15],

  8: [9, 15],
  9: [1, 8, 10, 17],
  10: [9, 11],
  11: [3, 10, 12, 19],
  12: [11, 13],
  13: [5, 12, 14, 21],
  14: [13, 15],
  15: [7, 8, 14, 23],

  16: [17, 23],
  17: [9, 16, 18],
  18: [17, 19],
  19: [11, 18, 20],
  20: [19, 21],
  21: [13, 20, 22],
  22: [21, 23],
  23: [15, 16, 22],
};

export const MORRIS_MILLS: number[][] = [
  // Outer square
  [0, 1, 2],
  [2, 3, 4],
  [4, 5, 6],
  [6, 7, 0],
  // Middle square
  [8, 9, 10],
  [10, 11, 12],
  [12, 13, 14],
  [14, 15, 8],
  // Inner square
  [16, 17, 18],
  [18, 19, 20],
  [20, 21, 22],
  [22, 23, 16],
  // Cross bridges
  [1, 9, 17],
  [3, 11, 19],
  [5, 13, 21],
  [7, 15, 23],
];

export function checkMorrisMillFormed(board: (1 | 2 | null)[], pos: number, player: 1 | 2): boolean {
  for (const mill of MORRIS_MILLS) {
    if (mill.includes(pos)) {
      if (mill.every((p) => board[p] === player)) {
        return true;
      }
    }
  }
  return false;
}

export function isPartOfAnyMill(board: (1 | 2 | null)[], pos: number, player: 1 | 2): boolean {
  return checkMorrisMillFormed(board, pos, player);
}

export interface CardImageItem {
  key: string;
  name: string;
  image: string;
}

export const CARD_IMAGE_ITEMS: CardImageItem[] = [
  { key: "balmond", name: "Balmond", image: "/images/balmond-card.png" },
  { key: "banana", name: "Banana", image: "/images/banana-card.png" },
  { key: "burger", name: "Burger", image: "/images/burger-card.png" },
  { key: "diamond", name: "Diamond", image: "/images/diamond-card.png" },
  { key: "dragon", name: "Dragon", image: "/images/dragon-card.png" },
  { key: "fox", name: "Fox", image: "/images/fox-card.png" },
  { key: "franco", name: "Franco", image: "/images/franco-card.png" },
  { key: "heart", name: "Heart", image: "/images/heart-card.png" },
  { key: "lightning", name: "Lightning", image: "/images/lightning-card.png" },
  { key: "lion", name: "Lion", image: "/images/lion-card.png" },
  { key: "moon", name: "Moon", image: "/images/moon-card.png" },
  { key: "muzan", name: "Muzan", image: "/images/muzan-card.png" },
  { key: "panda", name: "Panda", image: "/images/panda-card.png" },
  { key: "pizza", name: "Pizza", image: "/images/pizza-card.png" },
  { key: "rocket", name: "Rocket", image: "/images/rocket-card.png" },
  { key: "sun", name: "Sun", image: "/images/sun-card.png" },
];

export const RICH_MEMORY_ITEMS = [
  "🚀", "💎", "⚡", "🔥", "❤️", "⭐", "🛡️", "👑", "🏆", "🔑",
  "🎁", "🎵", "🌙", "☀️", "🧭", "🍕", "🍔", "🍦", "🍩", "🍎",
  "🥑", "🐶", "🐱", "🦊", "🦁", "🐯", "🐼", "🐸", "🐙", "🦋",
  "🦄", "⚽", "🏀", "🎮", "🎲", "🎸", "🎨", "🚗", "✈️", "🛸",
  "🌈", "🌊", "🌋", "🪐", "💡", "🔮", "💣", "🎯", "🏹", "🪄",
  "🏰", "🏝️", "🎪", "🎭", "🧩", "🧸", "⚔️", "🔔", "🧲", "🔦",
  "🔬", "🔭", "📡", "🔋", "💻", "📱", "⌚", "🪙", "💰", "📦",
  "⏰", "⏳", "🔒", "⚙️", "🧪", "🧬", "🎈", "🪩", "🧿", "🍄",
];

export function checkConnectFourWinner(board: (1 | 2 | null)[]): { winner: 1 | 2; cells: number[] } | null {
  const ROWS = 6;
  const COLS = 7;

  const getCell = (r: number, c: number) => {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    return board[r * COLS + c];
  };

  const getIndex = (r: number, c: number) => r * COLS + c;

  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const val = getCell(r, c);
      if (!val) continue;

      for (const [dr, dc] of directions) {
        const cells: number[] = [getIndex(r, c)];
        let count = 1;

        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (getCell(nr, nc) === val) {
            cells.push(getIndex(nr, nc));
            count++;
          } else {
            break;
          }
        }

        if (count === 4) {
          return { winner: val, cells };
        }
      }
    }
  }

  return null;
}

export function capacity(type: MultiplayerGameType) {
  if (type === "quiz-battle") return 20;
  if (type === "draw-and-guess") return 16;
  if (type === "find-the-imposter" || type === "two-truths-and-a-lie")
    return 12;
  if (
    type === "bomb-pass" ||
    type === "word-chain" ||
    type === "emoji-movie-challenge" ||
    type === "snake-battle" ||
    type === "last-one-standing"
  )
    return 10;
  if (
    type === "typing-race" ||
    type === "guess-the-location" ||
    type === "king-of-the-platform" ||
    type === "alien-arena"
  )
    return 8;
  if (type === "territory-wars" || type === "alien-racing") return 6;
  if (type === "balloon-battle") return 4;
  return 2;
}
