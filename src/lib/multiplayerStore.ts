import {createRps, advanceRps, chooseRps, type Rps} from "./games/rps";
// Server-side in-memory store for cross-device multiplayer games
// Attached to globalThis to persist across hot reloads in Next.js development

import {
  ReactionDuelState,
  advanceReactionDuelClock,
  createReactionDuelState,
  readyUpReactionRound,
  submitReactionTap,
} from "@/lib/games/reactionDuel";

export type { ReactionDuelState };

export type MultiplayerGameType =
  | "dots-and-boxes"
  | "nine-mens-morris"
  | "connect-4"
  | "memory-duel"
  | "tic-tac-toe"
  | "rps-arena"
  | "reaction-duel"
  | "number-guess";

export const GAME_TITLES: Record<MultiplayerGameType, string> = {
  "dots-and-boxes": "Dots & Boxes Duel",
  "nine-mens-morris": "Nine Men's Morris",
  "connect-4": "Connect 4 Duel",
  "memory-duel": "Memory Card Duel",
  "tic-tac-toe": "Tic-Tac-Toe Blitz",
  "rps-arena": "Rock Paper Scissors Arena",
  "reaction-duel": "Reaction Duel",
  "number-guess": "Number Guess Duel",
};

export const VALID_GAME_TYPES: MultiplayerGameType[] = [
  "dots-and-boxes",
  "nine-mens-morris",
  "connect-4",
  "memory-duel",
  "tic-tac-toe",
  "rps-arena",
  "reaction-duel",
  "number-guess",
];

export interface Player {
  id: string; // unique token for the player
  clientId?: string; // persistent browser/device ID to prevent duplicates & enable reconnect
  name: string;
  avatar?: string;
  role: "host" | "guest";
  playerNumber: 1 | 2;
  ready?: boolean;
  connected?: boolean;
  lastSeen: number;
}

export interface GuessRecord {
  player: 1 | 2;
  playerName: string;
  guess: number;
  hint: string;
  type: "too-high" | "too-low" | "hot" | "warm" | "correct";
  timestamp: number;
}

export interface NumberGuessState {
  targetNumber: number;
  maxAttemptsPerPlayer: number;
  history: GuessRecord[];
  currentTurn: 1 | 2;
  p1Attempts: number;
  p2Attempts: number;
}

export interface TicTacToeState {
  board: (string | null)[]; // 9 cells
  currentTurn: 1 | 2;
  winningLine: number[] | null;
}

export interface ConnectFourState {
  board: (1 | 2 | null)[]; // 42 cells: 6 rows x 7 cols. index = row * 7 + col.
  currentTurn: 1 | 2;
  winningCells: number[] | null;
  lastMove: { row: number; col: number; player: 1 | 2 } | null;
}

export interface MemoryCardItem {
  id: number;
  iconKey: string;
  image?: string;
  isWildcard?: boolean;
  isNullCard?: boolean;
  matched: boolean;
  matchedBy?: 1 | 2;
}

export interface MemoryDuelState {
  cards: MemoryCardItem[];
  flippedIndices: number[]; // indices of currently face-up cards
  flipTimestamp?: number | null; // when non-matching cards were revealed
  currentTurn: 1 | 2;
  p1Score: number;
  p2Score: number;
  totalPairs: number;
  cols: number;
  gridSize: string;
}

export interface DotsAndBoxesState {
  gridSize: number; // 3, 4, 5, 11
  edges: string[]; // ["h-0-0", "v-1-2", ...]
  boxes: Record<string, 1 | 2>; // "r-c": 1 | 2
  currentTurn: 1 | 2;
  p1Score: number;
  p2Score: number;
  lastEdge: string | null;
}

export interface NineMensMorrisState {
  board: (1 | 2 | null)[]; // 24 spots
  p1Hand: number;
  p2Hand: number;
  p1Alive: number;
  p2Alive: number;
  currentTurn: 1 | 2;
  phase: "place" | "move" | "fly";
  millToClaim: boolean;
  flyAllowed: boolean;
}

export interface CustomRoomOptions {
  isPublic?: boolean;
  lobbyMode?: boolean;
  roomName?: string;
  timerSeconds?: number;
  dotsGridSize?: number;
  memoryGridSize?: string;
  morrisFlyAllowed?: boolean;
  reactionTargetScore?: number;
  numberGuessMaxAttempts?: number;
}

export interface QuickMessage {
  id: string;
  sender: 1 | 2;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface MultiplayerRoom {
  code: string;
  name?: string;
  gameType: MultiplayerGameType;
  createdAt: number;
  lastActivity: number;
  status: "waiting" | "playing" | "finished";
  lobbyMode?: boolean;
  maxPlayers: number;
  round: number;
  turnStartedAt: number | null;
  players: Player[];
  scores: { p1: number; p2: number };
  winner: 1 | 2 | "draw" | null;
  winReason?: string;
  startingPlayer: 1 | 2;
  isPublic: boolean;
  customOptions?: CustomRoomOptions;

  // Game specific state
  numberGuess?: NumberGuessState;
  ticTacToe?: TicTacToeState;
  rps?: Rps;
  reactionDuel?: ReactionDuelState;
  connectFour?: ConnectFourState;
  memoryDuel?: MemoryDuelState;
  dotsAndBoxes?: DotsAndBoxesState;
  nineMensMorris?: NineMensMorrisState;

  messages: QuickMessage[];
}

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

type RoomSubscriber = (event: { type: "room_update" | "room_closed"; room?: MultiplayerRoom; serverTime: number }) => void;

declare global {
  var __multiplayerRooms: Map<string, MultiplayerRoom> | undefined;
  var __multiplayerSubscribers: Map<string, Set<RoomSubscriber>> | undefined;
  var __multiplayerTimers: Map<string, ReturnType<typeof setTimeout>> | undefined;
}

const rooms: Map<string, MultiplayerRoom> =
  globalThis.__multiplayerRooms ?? new Map<string, MultiplayerRoom>();
globalThis.__multiplayerRooms = rooms;

const subscribers: Map<string, Set<RoomSubscriber>> =
  globalThis.__multiplayerSubscribers ?? new Map<string, Set<RoomSubscriber>>();
globalThis.__multiplayerSubscribers = subscribers;

const activeTimers: Map<string, ReturnType<typeof setTimeout>> =
  globalThis.__multiplayerTimers ?? new Map<string, ReturnType<typeof setTimeout>>();
globalThis.__multiplayerTimers = activeTimers;

export function clearRoomTimer(code: string) {
  const existing = activeTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    activeTimers.delete(code);
  }
}

export function subscribeToRoom(code: string, listener: RoomSubscriber): () => void {
  const normalized = extractRoomCode(code);
  if (!subscribers.has(normalized)) {
    subscribers.set(normalized, new Set());
  }
  subscribers.get(normalized)!.add(listener);
  return () => {
    const set = subscribers.get(normalized);
    if (set) {
      set.delete(listener);
      if (set.size === 0) {
        subscribers.delete(normalized);
      }
    }
  };
}

export function notifyRoomSubscribers(
  code: string,
  type: "room_update" | "room_closed" = "room_update"
) {
  const normalized = extractRoomCode(code);
  const set = subscribers.get(normalized);
  if (!set || set.size === 0) return;

  const room = rooms.get(normalized);
  const payload = {
    type,
    room: room ? sanitizeRoomForClient(room) : undefined,
    serverTime: Date.now(),
  };

  for (const listener of set) {
    try {
      listener(payload);
    } catch {
      // ignore broken stream listeners
    }
  }
}

export function roomSeat(code: string, token?: string) {
  return rooms.get(code)?.players.find(p => p.id === token)?.playerNumber;
}

export function sanitizeRoomForClient(room: MultiplayerRoom): MultiplayerRoom {
  // Never expose raw future reaction goTimestamp or secret number-guess targetNumber while playing
  const clone: MultiplayerRoom = {
    ...room,
    players: room.players.map((p) => ({ ...p, id: "seat-" + p.playerNumber, clientId: undefined })),
    scores: { ...room.scores },
    customOptions: room.customOptions ? { ...room.customOptions } : undefined,
    messages: [...room.messages],
  };

  if (room.reactionDuel) {
    clone.reactionDuel = {
      ...room.reactionDuel,
      scheduledGoTime:
        room.reactionDuel.phase === "ready" ? null : room.reactionDuel.scheduledGoTime,
      pendingResolveAt:
        room.reactionDuel.phase === "ready" || room.reactionDuel.phase === "go"
          ? null
          : room.reactionDuel.pendingResolveAt,
    };
  }

  return clone;
}

/**
 * Extract and normalize a room code from raw input or full invitation URL.
 * Supports:
 *   - "4829", "4 8 2 9", "epic" -> "4829", "EPIC"
 *   - "https://example.com/room/4829" -> "4829"
 *   - "https://example.com/multiplayer?room=4829&game=connect-4" -> "4829"
 */
export function extractRoomCode(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";

  // Check if input looks like a URL or path containing /room/, /multiplayer/join/, or ?room=
  if (
    trimmed.includes("://") ||
    trimmed.includes("/room/") ||
    trimmed.includes("/multiplayer/join/") ||
    trimmed.includes("room=")
  ) {
    try {
      const normalizedUrl = trimmed.startsWith("http")
        ? trimmed
        : `https://local.host${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
      const url = new URL(normalizedUrl);
      const queryCode = url.searchParams.get("room") || url.searchParams.get("code");
      if (queryCode) {
        return queryCode.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8);
      }
      const match = url.pathname.match(/\/(?:room|multiplayer\/join)\/([A-Za-z0-9_-]+)/i);
      if (match?.[1]) {
        return match[1].replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8);
      }
    } catch {
      const queryMatch = trimmed.match(/[?&]room=([A-Za-z0-9]+)/i);
      if (queryMatch?.[1]) {
        return queryMatch[1].toUpperCase().slice(0, 8);
      }
      const pathMatch = trimmed.match(/\/(?:room|multiplayer\/join)\/([A-Za-z0-9]+)/i);
      if (pathMatch?.[1]) {
        return pathMatch[1].toUpperCase().slice(0, 8);
      }
    }
  }

  return trimmed.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8);
}

// Generate an easy 4-digit code (e.g. 4829)
export function generateRoomCode(): string {
  let code = "";
  let attempts = 0;
  while (attempts < 100) {
    code = Math.floor(1000 + Math.random() * 9000).toString();
    if (!rooms.has(code)) return code;
    attempts++;
  }
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

// Clean rooms inactive for > 2 hours & stale disconnected lobby guests (> 45s)
function pruneStaleRooms() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.lastActivity > 2 * 60 * 60 * 1000) {
      clearRoomTimer(code);
      rooms.delete(code);
      notifyRoomSubscribers(code, "room_closed");
      continue;
    }

    // If waiting in lobby and a guest disconnected > 45s without reconnecting, free slot
    if (room.status === "waiting" && room.players.length > 1) {
      const before = room.players.length;
      room.players = room.players.filter(
        (p) => p.role === "host" || p.connected !== false || now - p.lastSeen < 45000
      );
      if (room.players.length !== before) {
        notifyRoomSubscribers(code, "room_update");
      }
    }
  }
}

// Initialize specific game state
function initGameState(
  gameType: MultiplayerGameType,
  startingPlayer: 1 | 2 = 1,
  config?: CustomRoomOptions
) {
  const state: Partial<MultiplayerRoom> = {};

  if (gameType === "number-guess") {
    state.numberGuess = {
      targetNumber: Math.floor(Math.random() * 100) + 1,
      maxAttemptsPerPlayer: config?.numberGuessMaxAttempts || 5,
      history: [],
      currentTurn: startingPlayer,
      p1Attempts: 0,
      p2Attempts: 0,
    };
  } else if (gameType === "tic-tac-toe") {
    state.ticTacToe = {
      board: Array(9).fill(null),
      currentTurn: startingPlayer,
      winningLine: null,
    };
  } else if (gameType === "reaction-duel") {
    state.reactionDuel = createReactionDuelState(config?.reactionTargetScore || 3);
  } else if (gameType === "connect-4") {
    state.connectFour = {
      board: Array(42).fill(null),
      currentTurn: startingPlayer,
      winningCells: null,
      lastMove: null,
    };
  } else if (gameType === "memory-duel") {
    const size = config?.memoryGridSize || "4x6";
    let pairs = 12;
    let cols = 6;
    if (size === "3x4") {
      pairs = 6;
      cols = 4;
    } else if (size === "4x4") {
      pairs = 8;
      cols = 4;
    }

    state.memoryDuel = {
      cards: generateMemoryCards(pairs, size),
      flippedIndices: [],
      flipTimestamp: null,
      currentTurn: startingPlayer,
      p1Score: 0,
      p2Score: 0,
      totalPairs: pairs,
      cols,
      gridSize: size,
    };
  } else if (gameType === "dots-and-boxes") {
    const gridSize = config?.dotsGridSize || 3;
    state.dotsAndBoxes = {
      gridSize,
      edges: [],
      boxes: {},
      currentTurn: startingPlayer,
      p1Score: 0,
      p2Score: 0,
      lastEdge: null,
    };
  } else if (gameType === "nine-mens-morris") {
    state.nineMensMorris = {
      board: Array(24).fill(null),
      p1Hand: 9,
      p2Hand: 9,
      p1Alive: 0,
      p2Alive: 0,
      currentTurn: startingPlayer,
      phase: "place",
      millToClaim: false,
      flyAllowed: config?.morrisFlyAllowed ?? true,
    };
  }

  return state;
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

export function generateMemoryCards(pairCount = 12, _gridSize = "4x6"): MemoryCardItem[] {
  void _gridSize;
  const count = Math.min(pairCount, CARD_IMAGE_ITEMS.length);
  const chosen = [...CARD_IMAGE_ITEMS].sort(() => Math.random() - 0.5).slice(0, count);
  const deck: MemoryCardItem[] = [];
  let idCounter = 1;

  chosen.forEach((c) => {
    deck.push({ id: idCounter++, iconKey: c.key, image: c.image, matched: false });
    deck.push({ id: idCounter++, iconKey: c.key, image: c.image, matched: false });
  });

  if (deck.length < pairCount * 2) {
    const remainingNeeded = pairCount - Math.floor(deck.length / 2);
    const chosenEmojis = [...RICH_MEMORY_ITEMS].sort(() => Math.random() - 0.5).slice(0, remainingNeeded);
    chosenEmojis.forEach((emoji, idx) => {
      deck.push({ id: idCounter++, iconKey: `item-${idx}`, image: emoji, matched: false });
      deck.push({ id: idCounter++, iconKey: `item-${idx}`, image: emoji, matched: false });
    });
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

export interface CreateRoomMeta {
  clientId?: string;
  avatar?: string;
}

export function createRoom(
  gameType: MultiplayerGameType,
  hostName: string,
  preferredCode?: string,
  customOptions?: CustomRoomOptions,
  meta?: CreateRoomMeta
): { room: MultiplayerRoom; playerToken: string } {
  pruneStaleRooms();

  let code = "";
  if (preferredCode && preferredCode.trim().length >= 3) {
    const sanitized = extractRoomCode(preferredCode);
    if (sanitized.length >= 3 && !rooms.has(sanitized)) {
      code = sanitized;
    }
  }

  if (!code) {
    code = generateRoomCode();
  }

  const safeName = hostName.trim().slice(0, 20) || "Player 1";
  const playerToken = "tok_" + crypto.randomUUID();
  const host: Player = {
    id: playerToken,
    clientId: meta?.clientId,
    name: safeName,
    avatar: meta?.avatar || "fox",
    role: "host",
    playerNumber: 1,
    ready: true,
    connected: true,
    lastSeen: Date.now(),
  };

  const initialGameData = initGameState(gameType, 1, customOptions);
  const lobbyMode = customOptions?.lobbyMode ?? false;

  const room: MultiplayerRoom = {
    code,
    name: customOptions?.roomName?.trim() || `${safeName}'s Room`,
    gameType,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    status: "waiting",
    lobbyMode,
    maxPlayers: 2,
    round: 1,
    turnStartedAt: null,
    players: [host],
    scores: { p1: 0, p2: 0 },
    winner: null,
    startingPlayer: 1,
    isPublic: customOptions?.isPublic ?? true,
    customOptions,
    messages: [],
    ...initialGameData,
  };

  rooms.set(code, room);
  return { room: sanitizeRoomForClient(room), playerToken };
}

export function listOpenRooms(filterGameType?: MultiplayerGameType): {
  code: string;
  name?: string;
  gameType: MultiplayerGameType;
  hostName: string;
  hostAvatar?: string;
  playerCount: number;
  maxPlayers: number;
  status: "waiting" | "playing" | "finished";
  createdAt: number;
  customOptions?: CustomRoomOptions;
}[] {
  pruneStaleRooms();
  const now = Date.now();
  const openRooms: {
    code: string;
    name?: string;
    gameType: MultiplayerGameType;
    hostName: string;
    hostAvatar?: string;
    playerCount: number;
    maxPlayers: number;
    status: "waiting" | "playing" | "finished";
    createdAt: number;
    customOptions?: CustomRoomOptions;
  }[] = [];

  for (const room of rooms.values()) {
    const host = room.players[0];
    const isAbandonedHost =
      room.players.length === 1 &&
      host &&
      host.connected === false &&
      now - host.lastSeen > 20000;
    if (
      !isAbandonedHost &&
      room.status === "waiting" &&
      room.isPublic !== false &&
      room.players.length < room.maxPlayers
    ) {
      if (filterGameType && room.gameType !== filterGameType) {
        continue;
      }
      openRooms.push({
        code: room.code,
        name: room.name,
        gameType: room.gameType,
        hostName: host?.name || "Host",
        hostAvatar: host?.avatar,
        playerCount: room.players.length,
        maxPlayers: room.maxPlayers,
        status: room.status,
        createdAt: room.createdAt,
        customOptions: room.customOptions,
      });
    }
  }

  return openRooms.sort((a, b) => b.createdAt - a.createdAt);
}

export function getMultiplayerStats(): {
  onlinePlayers: number;
  waitingRooms: number;
  activeMatches: number;
  openRoomsByGame: Partial<Record<MultiplayerGameType, number>>;
} {
  pruneStaleRooms();
  const now = Date.now();
  let onlinePlayers = 0;
  let waitingRooms = 0;
  let activeMatches = 0;
  const openRoomsByGame: Partial<Record<MultiplayerGameType, number>> = {};

  for (const room of rooms.values()) {
    const activeInRoom = room.players.filter(
      (p) => p.connected !== false || now - p.lastSeen < 25000
    ).length;
    onlinePlayers += activeInRoom;

    if (room.status === "waiting" && room.isPublic !== false && room.players.length < room.maxPlayers) {
      const host = room.players[0];
      const isAbandoned = host && host.connected === false && now - host.lastSeen > 20000;
      if (!isAbandoned) {
        waitingRooms += 1;
        openRoomsByGame[room.gameType] = (openRoomsByGame[room.gameType] || 0) + 1;
      }
    } else if (room.status === "playing") {
      activeMatches += 1;
    }
  }

  return { onlinePlayers, waitingRooms, activeMatches, openRoomsByGame };
}

export function matchmakeRoom(
  gameType: MultiplayerGameType,
  playerName: string,
  meta?: CreateRoomMeta
): {
  matched: boolean;
  room: MultiplayerRoom;
  playerToken: string;
  playerNumber: 1 | 2;
} {
  pruneStaleRooms();
  const now = Date.now();
  // Search for waiting public room of THIS SPECIFIC GAME ONLY (avoid matching with self or stale host)
  for (const room of rooms.values()) {
    const isSameClient =
      meta?.clientId && room.players.some((p) => p.clientId === meta.clientId);
    const host = room.players[0];
    const isAbandonedHost = host && host.connected === false && now - host.lastSeen > 15000;
    if (
      !isSameClient &&
      !isAbandonedHost &&
      room.gameType === gameType &&
      room.status === "waiting" &&
      room.isPublic !== false &&
      room.players.length === 1 &&
      !room.lobbyMode
    ) {
      const joinResult = joinRoom(room.code, playerName, meta);
      if (joinResult.success && joinResult.room && joinResult.playerToken) {
        return {
          matched: true,
          room: joinResult.room,
          playerToken: joinResult.playerToken,
          playerNumber: joinResult.playerNumber || 2,
        };
      }
    }
  }

  // No open room waiting for this game: create a public auto-start room for this game
  const createResult = createRoom(
    gameType,
    playerName,
    undefined,
    { isPublic: true, lobbyMode: false },
    meta
  );
  return {
    matched: false,
    room: createResult.room,
    playerToken: createResult.playerToken,
    playerNumber: 1,
  };
}

export function cancelMatchmaking(roomCode: string, playerToken: string): { success: boolean } {
  const code = extractRoomCode(roomCode);
  const room = rooms.get(code);
  if (!room) return { success: true };

  const player = room.players.find((p) => p.id === playerToken);
  if (!player) return { success: false };

  const remaining = room.players.filter((p) => p.id !== playerToken);
  clearRoomTimer(code);
  if (remaining.length === 0) {
    rooms.delete(code);
    notifyRoomSubscribers(code, "room_closed");
  } else {
    room.players = remaining;
    if (remaining[0]) {
      remaining[0].role = "host";
      remaining[0].playerNumber = 1;
      remaining[0].ready = true;
    }
    notifyRoomSubscribers(code, "room_update");
  }
  return { success: true };
}

export interface JoinRoomOptions {
  reconnectOnly?: boolean;
  clientId?: string;
  playerToken?: string;
  avatar?: string;
}

export function joinRoom(
  roomCode: string,
  playerName: string,
  options?: JoinRoomOptions
): {
  success: boolean;
  room?: MultiplayerRoom;
  playerToken?: string;
  playerNumber?: 1 | 2;
  reconnected?: boolean;
  error?: string;
} {
  pruneStaleRooms();
  const code = extractRoomCode(roomCode);
  if (!code) {
    return { success: false, error: "Please enter a valid room code." };
  }

  const room = rooms.get(code);
  if (!room) {
    return { success: false, error: "Room not found. Check your code and try again." };
  }

  const safeName = playerName.trim().slice(0, 20) || "Player 2";

  // 1. Check if this client or token is already in the room (reconnection / duplicate request guard)
  const existingPlayer = room.players.find(
    (p) =>
      (options?.playerToken && p.id === options.playerToken) ||
      (options?.clientId && p.clientId === options.clientId)
  );

  if (existingPlayer) {
    existingPlayer.connected = true;
    existingPlayer.lastSeen = Date.now();
    if (playerName.trim()) existingPlayer.name = safeName;
    if (options?.avatar) existingPlayer.avatar = options.avatar;
    room.lastActivity = Date.now();
    notifyRoomSubscribers(code, "room_update");
    return {
      success: true,
      room: sanitizeRoomForClient(room),
      playerToken: existingPlayer.id,
      playerNumber: existingPlayer.playerNumber,
      reconnected: true,
    };
  }

  if (options?.reconnectOnly) return {success: false, error: "No existing seat."};

  // 2. Prevent joining a finished or full room
  if (room.players.length >= room.maxPlayers) {
    return { success: false, error: "This room is full. Try another room." };
  }

  if (room.status === "playing") {
    return { success: false, error: "This match has already started." };
  }

  if (room.status === "finished") {
    return { success: false, error: "This match has already ended." };
  }

  // Assign available player number (normally 2, or 1 if host slot is somehow open)
  const takenNums = new Set(room.players.map((p) => p.playerNumber));
  const assignedNumber: 1 | 2 = !takenNums.has(1) ? 1 : 2;
  const assignedRole: "host" | "guest" = room.players.length === 0 ? "host" : "guest";

  const playerToken = "tok_" + crypto.randomUUID();
  const guest: Player = {
    id: playerToken,
    clientId: options?.clientId,
    name: safeName,
    avatar: options?.avatar || "bolt",
    role: assignedRole,
    playerNumber: assignedNumber,
    ready: room.lobbyMode ? false : true,
    connected: true,
    lastSeen: Date.now(),
  };

  room.players.push(guest);
  room.lastActivity = Date.now();

  if (!room.lobbyMode) {
    room.status = "playing";
    room.turnStartedAt = Date.now();
    beginRps(room);
  }

  notifyRoomSubscribers(code, "room_update");

  return {
    success: true,
    room: sanitizeRoomForClient(room),
    playerToken,
    playerNumber: assignedNumber,
  };
}

const graceTimers: Map<string, ReturnType<typeof setTimeout>> =
  (globalThis as Record<string, unknown>).__multiplayerGraceTimers as
    | Map<string, ReturnType<typeof setTimeout>>
    | undefined ?? new Map<string, ReturnType<typeof setTimeout>>();
(globalThis as Record<string, unknown>).__multiplayerGraceTimers = graceTimers;

function clearPlayerGraceTimer(code: string, playerToken: string) {
  const key = `${code}:${playerToken}`;
  const t = graceTimers.get(key);
  if (t) {
    clearTimeout(t);
    graceTimers.delete(key);
  }
}

export function setPlayerConnection(code: string, playerToken: string, connected: boolean) {
  const normalized = extractRoomCode(code);
  const room = rooms.get(normalized);
  if (!room) return;
  const player = room.players.find((p) => p.id === playerToken);
  if (!player) return;

  if (connected) {
    clearPlayerGraceTimer(normalized, playerToken);
  }

  if (player.connected !== connected) {
    player.connected = connected;
    player.lastSeen = Date.now();
    notifyRoomSubscribers(normalized, "room_update");
  }

  if (!connected && room.status === "playing") {
    clearPlayerGraceTimer(normalized, playerToken);
    const timer = setTimeout(() => {
      graceTimers.delete(`${normalized}:${playerToken}`);
      const liveRoom = rooms.get(normalized);
      if (!liveRoom || liveRoom.status !== "playing") return;
      const departed = liveRoom.players.find((p) => p.id === playerToken);
      if (!departed || departed.connected !== false) return;

      const connectedPlayers = liveRoom.players.filter((p) => p.connected !== false);
      if (connectedPlayers.length === 0) {
        clearRoomTimer(normalized);
        rooms.delete(normalized);
        notifyRoomSubscribers(normalized, "room_closed");
        return;
      }

      if (departed.role === "host") {
        departed.role = "guest";
        connectedPlayers[0].role = "host";
      }

      if (liveRoom.maxPlayers === 2 && connectedPlayers.length === 1) {
        clearRoomTimer(normalized);
        const survivor = connectedPlayers[0];
        liveRoom.status = "finished";
        liveRoom.winner = survivor.playerNumber;
        liveRoom.winReason = `${departed.name} disconnected for over 20 seconds (forfeit).`;
        liveRoom.turnStartedAt = null;
        notifyRoomSubscribers(normalized, "room_update");
      }
    }, 20000);
    graceTimers.set(`${normalized}:${playerToken}`, timer);
  }
}

export function getRoom(
  roomCode: string,
  playerToken?: string
): { room?: MultiplayerRoom; playerNumber?: 1 | 2; error?: string } {
  const code = extractRoomCode(roomCode);
  const room = rooms.get(code);

  if (!room) {
    return { error: "Room not found. Check your code and try again." };
  }

  updateRps(room);
  checkReactionTimer(room);
  checkMemoryDuelTimer(room);
  checkTurnTimer(room);

  let playerNumber: 1 | 2 | undefined;
  if (playerToken) {
    const player = room.players.find((p) => p.id === playerToken);
    if (player) {
      player.lastSeen = Date.now();
      player.connected = true;
      playerNumber = player.playerNumber;
    }
  }

  room.lastActivity = Date.now();
  return { room: sanitizeRoomForClient(room), playerNumber };
}

function checkMemoryDuelTimer(room: MultiplayerRoom) {
  if (room.gameType !== "memory-duel" || !room.memoryDuel) return;
  const md = room.memoryDuel;
  if (md.flippedIndices.length >= 2 && md.flipTimestamp) {
    if (Date.now() - md.flipTimestamp >= 1200) {
      md.flippedIndices = [];
      md.flipTimestamp = null;
      notifyRoomSubscribers(room.code, "room_update");
    }
  }
}

function getReactionPlayerNames(room: MultiplayerRoom) {
  return {
    p1: room.players.find((p) => p.playerNumber === 1)?.name,
    p2: room.players.find((p) => p.playerNumber === 2)?.name,
  };
}

function scheduleReactionPendingTimer(room: MultiplayerRoom) {
  if (!room.reactionDuel) return;
  clearRoomTimer(room.code);
  const rd = room.reactionDuel;
  const now = Date.now();

  if (rd.phase === "ready" && rd.scheduledGoTime !== null) {
    const delay = Math.max(1, rd.scheduledGoTime - now);
    const timer = setTimeout(() => {
      const liveRoom = rooms.get(room.code);
      if (!liveRoom || !liveRoom.reactionDuel || liveRoom.status !== "playing") return;
      checkReactionTimer(liveRoom);
      if (liveRoom.reactionDuel.phase === "go") {
        scheduleReactionPendingTimer(liveRoom);
      }
    }, delay);
    activeTimers.set(room.code, timer);
    return;
  }

  if (rd.phase === "go" && rd.pendingResolveAt !== null) {
    const delay = Math.max(1, rd.pendingResolveAt - now);
    const timer = setTimeout(() => {
      const liveRoom = rooms.get(room.code);
      if (!liveRoom || !liveRoom.reactionDuel || liveRoom.status !== "playing") return;
      checkReactionTimer(liveRoom);
    }, delay);
    activeTimers.set(room.code, timer);
  }
}

function checkReactionTimer(room: MultiplayerRoom) {
  if (room.gameType !== "reaction-duel" || !room.reactionDuel || room.status !== "playing") return;
  const prevPhase = room.reactionDuel.phase;
  const transition = advanceReactionDuelClock(
    room.reactionDuel,
    room.scores,
    Date.now(),
    getReactionPlayerNames(room)
  );
  if (transition.changed) {
    room.reactionDuel = transition.state;
    room.scores = transition.scores;
    if (transition.matchEnded) {
      clearRoomTimer(room.code);
      room.status = "finished";
      room.winner = transition.matchWinner;
      room.winReason = transition.winReason;
      room.turnStartedAt = null;
    } else if (prevPhase === "ready" && transition.state.phase === "go") {
      scheduleReactionPendingTimer(room);
    }
    notifyRoomSubscribers(room.code, "room_update");
  }
}

function beginRps(room: MultiplayerRoom) {
  if (room.gameType !== "rps-arena") return;
  room.rps = createRps(Date.now());
  room.scores = {p1:0,p2:0};
  updateRps(room,true);
}

function updateRps(room: MultiplayerRoom, changed=false) {
  const state=room.rps;
  if (!state || room.status !== "playing") return;
  if (!advanceRps(state,Date.now()) && !changed) return;
  clearRoomTimer(room.code);
  const [p1,p2]=state.points;
  room.scores={p1,p2};
  if (state.phase==="done") {
    room.status="finished";
    room.winner=p1===5?1:p2===5?2:"draw";
    room.winReason=state.idle>=3?"Three rounds without a move.":"First to five wins.";
    room.turnStartedAt=null;
  } else {
    const timer=setTimeout(()=>{
      if(rooms.get(room.code)===room && room.rps===state) updateRps(room,true);
    },Math.max(1,state.until-Date.now()));
    timer.unref?.();
    activeTimers.set(room.code,timer);
  }
  notifyRoomSubscribers(room.code);
}

function checkTurnTimer(room: MultiplayerRoom) {
  if (room.status !== "playing") return;
  const limitSec = room.customOptions?.timerSeconds || 0;
  if (limitSec <= 0 || !room.turnStartedAt) return;
  if (room.gameType === "reaction-duel" || room.rps) return;

  const elapsed = Date.now() - room.turnStartedAt;
  if (elapsed < limitSec * 1000) return;

  // Authoritatively pass turn on timeout
  const nextTurn = (current: 1 | 2): 1 | 2 => (current === 1 ? 2 : 1);
  if (room.dotsAndBoxes) {
    room.dotsAndBoxes.currentTurn = nextTurn(room.dotsAndBoxes.currentTurn);
  } else if (room.connectFour) {
    room.connectFour.currentTurn = nextTurn(room.connectFour.currentTurn);
  } else if (room.ticTacToe) {
    room.ticTacToe.currentTurn = nextTurn(room.ticTacToe.currentTurn);
  } else if (room.numberGuess) {
    room.numberGuess.currentTurn = nextTurn(room.numberGuess.currentTurn);
  } else if (room.memoryDuel) {
    room.memoryDuel.flippedIndices = [];
    room.memoryDuel.flipTimestamp = null;
    room.memoryDuel.currentTurn = nextTurn(room.memoryDuel.currentTurn);
  } else if (room.nineMensMorris) {
    room.nineMensMorris.millToClaim = false;
    room.nineMensMorris.currentTurn = nextTurn(room.nineMensMorris.currentTurn);
  }

  room.turnStartedAt = Date.now();
  notifyRoomSubscribers(room.code, "room_update");
}

export interface RoomActionPayload {
  name?: string;
  avatar?: string;
  gameType?: MultiplayerGameType;
  roomName?: string;
  isPublic?: boolean;
  customOptions?: CustomRoomOptions;
  playerNumber?: number | string;
  playerId?: string;
  text?: string;
  guess?: number | string;
  index?: number | string;
  col?: number | string;
  edge?: string;
  pos?: number | string;
  from?: number | string;
  to?: number | string;
  match?: string;
  round?: number;
  move?: string;
  clientReactionMs?: number;
}

// Handle in-game and lobby actions
export function handleRoomAction(
  roomCode: string,
  playerToken: string,
  action: string,
  payload?: RoomActionPayload
): { success: boolean; room?: MultiplayerRoom; error?: string } {
  const code = extractRoomCode(roomCode);
  const room = rooms.get(code);

  if (!room) {
    return { success: false, error: "Room not found." };
  }

  const player = room.players.find((p) => p.id === playerToken);
  if (!player) {
    return { success: false, error: "Your session in this room is invalid or expired." };
  }

  room.lastActivity = Date.now();
  player.lastSeen = Date.now();
  player.connected = true;

  // 0A. Leave room cleanly
  if (action === "leave_room") {
    clearRoomTimer(code);
    const remaining = room.players.filter((p) => p.id !== playerToken);

    if (remaining.length === 0) {
      rooms.delete(code);
      notifyRoomSubscribers(code, "room_closed");
      return { success: true };
    }

    if (room.status === "waiting") {
      room.players = remaining;
      // Promote remaining player to host and P1 in waiting lobby
      const newHost = room.players[0];
      newHost.role = "host";
      newHost.playerNumber = 1;
      newHost.ready = true;
      room.name = `${newHost.name}'s Room`;
      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }

    if (room.status === "playing") {
      const remainingPlayer = remaining[0];
      if (player.role === "host") {
        remainingPlayer.role = "host";
      }
      room.players = remaining;
      room.status = "finished";
      room.winner = remainingPlayer.playerNumber;
      room.winReason = `${player.name} left the match.`;
      room.scores[remainingPlayer.playerNumber === 1 ? "p1" : "p2"] += 1;
      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }

    // Finished state
    if (player.role === "host" && remaining[0]) {
      remaining[0].role = "host";
    }
    room.players = remaining;
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 0B. Toggle ready in waiting lobby
  if (action === "toggle_ready") {
    if (room.status !== "waiting") {
      return { success: false, error: "Match is already in progress." };
    }
    player.ready = !player.ready;
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 0C. Update player avatar / nickname inside lobby
  if (action === "update_profile") {
    if (payload?.name && typeof payload.name === "string") {
      const trimmed = payload.name.trim().slice(0, 20);
      if (trimmed) player.name = trimmed;
    }
    if (payload?.avatar && typeof payload.avatar === "string") {
      player.avatar = payload.avatar;
    }
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 0D. Host updates room settings in waiting lobby
  if (action === "update_settings") {
    if (player.role !== "host") {
      return { success: false, error: "Only the host can change room settings." };
    }
    if (room.status !== "waiting") {
      return { success: false, error: "Settings can only be changed before starting." };
    }

    if (payload?.gameType && VALID_GAME_TYPES.includes(payload.gameType)) {
      room.gameType = payload.gameType;
    }
    if (typeof payload?.roomName === "string" && payload.roomName.trim()) {
      room.name = payload.roomName.trim().slice(0, 32);
    }
    if (typeof payload?.isPublic === "boolean") {
      room.isPublic = payload.isPublic;
    }

    const nextOptions: CustomRoomOptions = {
      ...room.customOptions,
      ...(payload?.customOptions || {}),
      isPublic: room.isPublic,
      lobbyMode: room.lobbyMode,
    };
    room.customOptions = nextOptions;

    // Reset game state preview cleanly to match updated settings
    room.dotsAndBoxes = undefined;
    room.nineMensMorris = undefined;
    room.connectFour = undefined;
    room.memoryDuel = undefined;
    room.ticTacToe = undefined;
    room.rps = undefined;
    room.reactionDuel = undefined;
    room.numberGuess = undefined;
    Object.assign(room, initGameState(room.gameType, room.startingPlayer, nextOptions));

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 0E. Host kicks a player in waiting lobby
  if (action === "kick_player") {
    if (player.role !== "host") {
      return { success: false, error: "Only the host can remove players." };
    }
    if (room.status !== "waiting") {
      return { success: false, error: "Cannot remove players after match starts." };
    }
    const targetNum = Number(payload?.playerNumber);
    const targetId = payload?.playerId;
    room.players = room.players.filter(
      (p) =>
        p.role === "host" ||
        (targetId ? "seat-" + p.playerNumber !== targetId : p.playerNumber !== targetNum)
    );
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 0F. Host starts the match from lobby
  if (action === "start_game") {
    if (room.status !== "waiting") return {success:false,error:"Match already started."};
    if (player.role !== "host") {
      return { success: false, error: "Waiting for the host to start the match." };
    }
    if (room.players.length < 2) {
      return { success: false, error: "Waiting for one more player to join." };
    }
    const unreadyGuest = room.players.find((p) => p.role !== "host" && p.ready === false);
    if (unreadyGuest) {
      return { success: false, error: `${unreadyGuest.name} is not ready yet.` };
    }

    room.status = "playing";
    room.winner = null;
    room.winReason = undefined;
    room.turnStartedAt = Date.now();
    Object.assign(room, initGameState(room.gameType, room.startingPlayer, room.customOptions));
    beginRps(room);

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 0G. Return to lobby after match ends
  if (action === "return_to_lobby") {
    if (room.rps && room.status !== "finished") return {success:false,error:"Finish this match first."};
    room.rps = undefined;
    clearRoomTimer(code);
    room.status = "waiting";
    room.lobbyMode = true;
    room.winner = null;
    room.winReason = undefined;
    room.turnStartedAt = null;
    if (room.gameType === "reaction-duel") {
      room.scores = { p1: 0, p2: 0 };
    }
    room.players.forEach((p) => {
      p.ready = p.role === "host";
    });
    Object.assign(room, initGameState(room.gameType, room.startingPlayer, room.customOptions));
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 1. Temporary In-Game Chat message (ephemeral, in-memory only)
  if (action === "send_message" || action === "send_chat") {
    const text = String(payload?.text || "").trim();
    if (text) {
      const msg: QuickMessage = {
        id: "msg_" + Math.random().toString(36).substring(2, 8),
        sender: player.playerNumber,
        senderName: player.name,
        text: text.slice(0, 160),
        timestamp: Date.now(),
      };
      room.messages.push(msg);
      if (room.messages.length > 40) {
        room.messages.shift();
      }
      notifyRoomSubscribers(code, "room_update");
    }
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  if (action === "clear_chat") {
    room.messages = [];
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 2. Rematch
  if (action === "rematch") {
    if (room.gameType === "rps-arena" && room.status !== "finished") return {success:false,error:"Finish this match first."};
    if (room.players.length < 2) {
      return { success: false, error: "Need 2 players in the room to start a rematch." };
    }
    clearRoomTimer(code);
    room.winner = null;
    room.winReason = undefined;
    room.status = "playing";
    room.round = (room.round || 1) + 1;
    room.startingPlayer = room.startingPlayer === 1 ? 2 : 1;
    room.turnStartedAt = Date.now();
    if (room.gameType === "reaction-duel") {
      room.scores = { p1: 0, p2: 0 };
    }

    const config = room.customOptions;
    const newGame = initGameState(room.gameType, room.startingPlayer, config);
    Object.assign(room, newGame);
    beginRps(room);

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  if (room.gameType==="rps-arena") {
    updateRps(room);
    if(action!=="choose"||room.status!=="playing"||!room.rps||
        !chooseRps(room.rps,player.playerNumber,payload?.match,payload?.round,payload?.move,Date.now())){
      return {success:false,error:"This choice is no longer available."};
    }
    updateRps(room,true);
    return {success:true,room:sanitizeRoomForClient(room)};
  }

  // Check if turn timer expired before processing gameplay moves
  checkTurnTimer(room);

  // 3. Number Guessing Action
  if (room.gameType === "number-guess" && action === "guess") {
    const state = room.numberGuess;
    if (!state) return { success: false, error: "Game not initialized" };
    if (room.status !== "playing") return { success: false, error: "Game is not active" };

    if (state.currentTurn !== player.playerNumber) {
      return { success: false, error: "It is not your turn yet!" };
    }

    const num = parseInt(String(payload?.guess ?? ""), 10);
    if (isNaN(num) || num < 1 || num > 100) {
      return { success: false, error: "Guess must be a number between 1 and 100" };
    }

    if (state.history.some((h) => h.guess === num)) {
      return { success: false, error: `Number ${num} was already guessed!` };
    }

    if (player.playerNumber === 1) state.p1Attempts++;
    else state.p2Attempts++;

    if (num === state.targetNumber) {
      state.history.unshift({
        player: player.playerNumber,
        playerName: player.name,
        guess: num,
        hint: "Correct! That was the secret number!",
        type: "correct",
        timestamp: Date.now(),
      });
      room.status = "finished";
      room.winner = player.playerNumber;
      room.winReason = `${player.name} guessed the secret number ${num}!`;
      room.scores[player.playerNumber === 1 ? "p1" : "p2"] += 1;
      room.turnStartedAt = null;
      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }

    const isTooLow = num < state.targetNumber;
    const diff = Math.abs(state.targetNumber - num);
    let hint = "";
    let type: GuessRecord["type"] = isTooLow ? "too-low" : "too-high";

    if (diff <= 5) {
      hint = isTooLow ? "Boiling Hot! (Go slightly higher)" : "Boiling Hot! (Go slightly lower)";
      type = "hot";
    } else if (diff <= 15) {
      hint = isTooLow ? "Warm! (Go higher)" : "Warm! (Go lower)";
      type = "warm";
    } else {
      hint = isTooLow ? "Too Low! (Go much higher)" : "Too High! (Go much lower)";
      type = isTooLow ? "too-low" : "too-high";
    }

    state.history.unshift({
      player: player.playerNumber,
      playerName: player.name,
      guess: num,
      hint,
      type,
      timestamp: Date.now(),
    });

    if (state.p1Attempts >= state.maxAttemptsPerPlayer && state.p2Attempts >= state.maxAttemptsPerPlayer) {
      room.status = "finished";
      room.winner = "draw";
      room.winReason = `Both players used all attempts! Secret number was ${state.targetNumber}.`;
      room.turnStartedAt = null;
    } else {
      state.currentTurn = state.currentTurn === 1 ? 2 : 1;
      room.turnStartedAt = Date.now();
    }

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 4. Tic-Tac-Toe Action
  if (room.gameType === "tic-tac-toe" && action === "move") {
    const state = room.ticTacToe;
    if (!state) return { success: false, error: "Game not initialized" };
    if (room.status !== "playing") return { success: false, error: "Game is not active" };

    if (state.currentTurn !== player.playerNumber) {
      return { success: false, error: "It is not your turn!" };
    }

    const cellIndex = Number(payload?.index);
    if (isNaN(cellIndex) || cellIndex < 0 || cellIndex > 8 || state.board[cellIndex] !== null) {
      return { success: false, error: "Invalid move" };
    }

    const mark = player.playerNumber === 1 ? "X" : "O";
    state.board[cellIndex] = mark;

    const winPatterns = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];

    let hasWon = false;
    for (const pattern of winPatterns) {
      const [a, b, c] = pattern;
      if (state.board[a] && state.board[a] === state.board[b] && state.board[a] === state.board[c]) {
        state.winningLine = pattern;
        hasWon = true;
        break;
      }
    }

    if (hasWon) {
      room.status = "finished";
      room.winner = player.playerNumber;
      room.winReason = `${player.name} (${mark}) lined up 3 in a row!`;
      room.scores[player.playerNumber === 1 ? "p1" : "p2"] += 1;
      room.turnStartedAt = null;
    } else if (state.board.every((cell) => cell !== null)) {
      room.status = "finished";
      room.winner = "draw";
      room.winReason = "Grid is full! It's a draw.";
      room.turnStartedAt = null;
    } else {
      state.currentTurn = state.currentTurn === 1 ? 2 : 1;
      room.turnStartedAt = Date.now();
    }

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 5. Reaction Duel Action
  if (room.gameType === "reaction-duel") {
    if (!room.reactionDuel) return { success: false, error: "Game not initialized" };
    if (room.status !== "playing") return { success: false, error: "Game is not active" };
    checkReactionTimer(room);
    const rd = room.reactionDuel;
    if (!rd) return { success: false, error: "Game not initialized" };

    if (action === "ready_round" || action === "start_round") {
      const res = readyUpReactionRound(rd, player.playerNumber, Date.now(), Math.random());
      room.reactionDuel = res.state;
      if (res.started) {
        scheduleReactionPendingTimer(room);
      }
      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }

    if (action === "tap") {
      const transition = submitReactionTap(
        rd,
        room.scores,
        player.playerNumber,
        Date.now(),
        {
          playerNames: getReactionPlayerNames(room),
          clientReactionMs:
            typeof payload?.clientReactionMs === "number" ? payload.clientReactionMs : undefined,
        }
      );

      room.reactionDuel = transition.state;
      room.scores = transition.scores;

      if (transition.matchEnded) {
        clearRoomTimer(code);
        room.status = "finished";
        room.winner = transition.matchWinner;
        room.winReason = transition.winReason;
        room.turnStartedAt = null;
      } else if (transition.state.phase === "ready") {
        // still waiting for GO
      } else if (transition.state.phase === "go") {
        scheduleReactionPendingTimer(room);
      } else if (transition.state.phase === "round-over") {
        clearRoomTimer(code);
      }

      if (transition.changed) {
        notifyRoomSubscribers(code, "room_update");
      }
      return { success: true, room: sanitizeRoomForClient(room) };
    }
  }

  // 6. Connect 4 Action
  if (room.gameType === "connect-4" && action === "drop_disc") {
    const state = room.connectFour;
    if (!state) return { success: false, error: "Game not initialized" };
    if (room.status !== "playing") return { success: false, error: "Game is not active" };

    if (state.currentTurn !== player.playerNumber) {
      return { success: false, error: "It is not your turn!" };
    }

    const col = Number(payload?.col);
    if (isNaN(col) || col < 0 || col > 6) {
      return { success: false, error: "Invalid column (must be 0 to 6)" };
    }

    let targetRow = -1;
    for (let r = 5; r >= 0; r--) {
      if (state.board[r * 7 + col] === null) {
        targetRow = r;
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, error: "This column is already full!" };
    }

    const cellIndex = targetRow * 7 + col;
    state.board[cellIndex] = player.playerNumber;
    state.lastMove = { row: targetRow, col, player: player.playerNumber };

    const winInfo = checkConnectFourWinner(state.board);
    if (winInfo) {
      state.winningCells = winInfo.cells;
      room.status = "finished";
      room.winner = player.playerNumber;
      const colorName = player.playerNumber === 1 ? "Red" : "Yellow";
      room.winReason = `${player.name} (${colorName}) connected 4 in a row!`;
      room.scores[player.playerNumber === 1 ? "p1" : "p2"] += 1;
      room.turnStartedAt = null;
    } else if (state.board.every((cell) => cell !== null)) {
      room.status = "finished";
      room.winner = "draw";
      room.winReason = "The grid is completely full! It's a draw.";
      room.turnStartedAt = null;
    } else {
      state.currentTurn = state.currentTurn === 1 ? 2 : 1;
      room.turnStartedAt = Date.now();
    }

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 7. Memory Duel Action
  if (room.gameType === "memory-duel") {
    const state = room.memoryDuel;
    if (!state) return { success: false, error: "Game not initialized" };
    if (room.status !== "playing") return { success: false, error: "Game is not active" };

    if (action === "flip_card") {
      if (state.currentTurn !== player.playerNumber) {
        return { success: false, error: "It is not your turn!" };
      }

      const cardIdx = Number(payload?.index);
      if (isNaN(cardIdx) || cardIdx < 0 || cardIdx >= state.cards.length) {
        return { success: false, error: "Invalid card index" };
      }

      if (state.cards[cardIdx].matched || state.cards[cardIdx].isWildcard) {
        return { success: false, error: "Card is already matched" };
      }

      if (state.flippedIndices.length >= 2) {
        state.flippedIndices = [];
        state.flipTimestamp = null;
      }

      if (state.flippedIndices.includes(cardIdx)) {
        return { success: true, room: sanitizeRoomForClient(room) };
      }

      if (state.flippedIndices.length === 0) {
        state.flippedIndices = [cardIdx];
        state.flipTimestamp = null;
      } else if (state.flippedIndices.length === 1) {
        const firstIdx = state.flippedIndices[0];
        state.flippedIndices = [firstIdx, cardIdx];

        if (state.cards[firstIdx].iconKey === state.cards[cardIdx].iconKey) {
          state.cards[firstIdx].matched = true;
          state.cards[cardIdx].matched = true;
          state.cards[firstIdx].matchedBy = player.playerNumber;
          state.cards[cardIdx].matchedBy = player.playerNumber;

          if (player.playerNumber === 1) state.p1Score++;
          else state.p2Score++;

          state.flippedIndices = [];
          state.flipTimestamp = null;
          room.turnStartedAt = Date.now();

          if (state.cards.every((c) => c.matched)) {
            room.status = "finished";
            if (state.p1Score > state.p2Score) room.winner = 1;
            else if (state.p2Score > state.p1Score) room.winner = 2;
            else room.winner = "draw";

            room.scores.p1 = state.p1Score;
            room.scores.p2 = state.p2Score;
            room.turnStartedAt = null;
            room.winReason =
              room.winner === "draw"
                ? `Stalemate! Tied at ${state.p1Score} pairs each.`
                : `${player.name} won with ${player.playerNumber === 1 ? state.p1Score : state.p2Score} matched pairs!`;
          }
        } else {
          state.flipTimestamp = Date.now();
          state.currentTurn = state.currentTurn === 1 ? 2 : 1;
          room.turnStartedAt = Date.now();

          // Schedule server-side flip clear & notify
          setTimeout(() => {
            const liveRoom = rooms.get(code);
            if (liveRoom?.memoryDuel && liveRoom.memoryDuel.flippedIndices.length >= 2) {
              if (
                liveRoom.memoryDuel.flipTimestamp &&
                Date.now() - liveRoom.memoryDuel.flipTimestamp >= 1150
              ) {
                liveRoom.memoryDuel.flippedIndices = [];
                liveRoom.memoryDuel.flipTimestamp = null;
                notifyRoomSubscribers(code, "room_update");
              }
            }
          }, 1220);
        }
      }

      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }

    if (action === "clear_flips") {
      state.flippedIndices = [];
      state.flipTimestamp = null;
      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }
  }

  // 8. Dots and Boxes Action
  if (room.gameType === "dots-and-boxes" && action === "claim_edge") {
    const state = room.dotsAndBoxes;
    if (!state) return { success: false, error: "Game not initialized" };
    if (room.status !== "playing") return { success: false, error: "Game is not active" };

    if (state.currentTurn !== player.playerNumber) {
      return { success: false, error: "It is not your turn!" };
    }

    const edgeKey = String(payload?.edge || "").trim();
    if (!edgeKey || state.edges.includes(edgeKey)) {
      return { success: false, error: "Edge already claimed or invalid" };
    }

    state.edges.push(edgeKey);
    state.lastEdge = edgeKey;

    const edgesSet = new Set(state.edges);
    const gSize = state.gridSize;
    let boxesCompletedThisTurn = 0;

    for (let r = 0; r < gSize - 1; r++) {
      for (let c = 0; c < gSize - 1; c++) {
        const boxKey = `${r}-${c}`;
        if (state.boxes[boxKey]) continue;

        const top = `h-${r}-${c}`;
        const bottom = `h-${r + 1}-${c}`;
        const left = `v-${r}-${c}`;
        const right = `v-${r}-${c + 1}`;

        if (
          edgesSet.has(top) &&
          edgesSet.has(bottom) &&
          edgesSet.has(left) &&
          edgesSet.has(right)
        ) {
          state.boxes[boxKey] = player.playerNumber;
          boxesCompletedThisTurn++;
          if (player.playerNumber === 1) {
            state.p1Score++;
          } else {
            state.p2Score++;
          }
        }
      }
    }

    const totalPossibleBoxes = (gSize - 1) * (gSize - 1);
    const totalClaimedBoxes = Object.keys(state.boxes).length;

    if (totalClaimedBoxes >= totalPossibleBoxes) {
      room.status = "finished";
      room.scores.p1 = state.p1Score;
      room.scores.p2 = state.p2Score;
      room.turnStartedAt = null;

      if (state.p1Score > state.p2Score) {
        room.winner = 1;
        room.winReason = `${room.players[0]?.name || "Player 1"} won with ${state.p1Score} squares!`;
      } else if (state.p2Score > state.p1Score) {
        room.winner = 2;
        room.winReason = `${room.players[1]?.name || "Player 2"} won with ${state.p2Score} squares!`;
      } else {
        room.winner = "draw";
        room.winReason = `Draw match! Tied at ${state.p1Score} squares each.`;
      }
    } else {
      if (boxesCompletedThisTurn === 0) {
        state.currentTurn = state.currentTurn === 1 ? 2 : 1;
      }
      room.turnStartedAt = Date.now();
    }

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room) };
  }

  // 9. Nine Men's Morris Actions
  if (room.gameType === "nine-mens-morris") {
    const state = room.nineMensMorris;
    if (!state) return { success: false, error: "Game not initialized" };
    if (room.status !== "playing") return { success: false, error: "Game is not active" };

    if (state.currentTurn !== player.playerNumber) {
      return { success: false, error: "It is not your turn!" };
    }

    // A. Remove Piece (when mill was formed)
    if (action === "remove_piece") {
      if (!state.millToClaim) {
        return { success: false, error: "No mill has been formed to claim!" };
      }

      const pos = Number(payload?.pos);
      if (isNaN(pos) || pos < 0 || pos >= 24) {
        return { success: false, error: "Invalid board position" };
      }

      const opponentNum = player.playerNumber === 1 ? 2 : 1;
      if (state.board[pos] !== opponentNum) {
        return { success: false, error: "You can only remove an opponent's piece!" };
      }

      const opponentPieces = state.board
        .map((p, idx) => (p === opponentNum ? idx : -1))
        .filter((idx) => idx !== -1);
      const nonMillOpponentPieces = opponentPieces.filter(
        (idx) => !isPartOfAnyMill(state.board, idx, opponentNum)
      );

      if (nonMillOpponentPieces.length > 0 && isPartOfAnyMill(state.board, pos, opponentNum)) {
        return { success: false, error: "Cannot remove a piece that is part of a mill unless no other pieces are available!" };
      }

      state.board[pos] = null;
      if (opponentNum === 1) state.p1Alive--;
      else state.p2Alive--;
      state.millToClaim = false;

      if (state.p1Hand === 0 && state.p2Hand === 0 && (opponentNum === 1 ? state.p1Alive : state.p2Alive) < 3) {
        room.status = "finished";
        room.winner = player.playerNumber;
        room.scores[player.playerNumber === 1 ? "p1" : "p2"] += 1;
        room.winReason = `${player.name} reduced opponent to 2 pieces!`;
        room.turnStartedAt = null;
        notifyRoomSubscribers(code, "room_update");
        return { success: true, room: sanitizeRoomForClient(room) };
      }

      if (state.phase === "place" && state.p1Hand === 0 && state.p2Hand === 0) {
        state.phase = "move";
      }

      state.currentTurn = opponentNum;
      room.turnStartedAt = Date.now();

      if (state.phase !== "place") {
        const oppAlive = opponentNum === 1 ? state.p1Alive : state.p2Alive;
        const oppCanFly = oppAlive === 3 && state.flyAllowed;
        if (!oppCanFly) {
          const hasLegalMove = state.board.some((p, from) => {
            if (p !== opponentNum) return false;
            const neighbors = MORRIS_ADJACENCY[from] || [];
            return neighbors.some((to) => state.board[to] === null);
          });

          if (!hasLegalMove) {
            room.status = "finished";
            room.winner = player.playerNumber;
            room.scores[player.playerNumber === 1 ? "p1" : "p2"] += 1;
            room.winReason = `${player.name} trapped all of opponent's pieces!`;
            room.turnStartedAt = null;
          }
        }
      }

      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }

    // B. Place Piece (Phase 1)
    if (action === "place_piece") {
      if (state.phase !== "place" || state.millToClaim) {
        return { success: false, error: "Cannot place pieces right now" };
      }

      const pos = Number(payload?.pos);
      if (isNaN(pos) || pos < 0 || pos >= 24 || state.board[pos] !== null) {
        return { success: false, error: "Invalid placement position" };
      }

      state.board[pos] = player.playerNumber;
      if (player.playerNumber === 1) {
        state.p1Hand--;
        state.p1Alive++;
      } else {
        state.p2Hand--;
        state.p2Alive++;
      }

      if (checkMorrisMillFormed(state.board, pos, player.playerNumber)) {
        state.millToClaim = true;
        room.turnStartedAt = Date.now();
        notifyRoomSubscribers(code, "room_update");
        return { success: true, room: sanitizeRoomForClient(room) };
      }

      if (state.p1Hand === 0 && state.p2Hand === 0) {
        state.phase = "move";
      }

      state.currentTurn = player.playerNumber === 1 ? 2 : 1;
      room.turnStartedAt = Date.now();
      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }

    // C. Move Piece (Phase 2 & 3)
    if (action === "move_piece") {
      if (state.phase === "place" || state.millToClaim) {
        return { success: false, error: "Cannot move pieces right now" };
      }

      const from = Number(payload?.from);
      const to = Number(payload?.to);

      if (isNaN(from) || isNaN(to) || from < 0 || from >= 24 || to < 0 || to >= 24) {
        return { success: false, error: "Invalid move coordinates" };
      }

      if (state.board[from] !== player.playerNumber || state.board[to] !== null) {
        return { success: false, error: "Illegal move destination" };
      }

      const myAlive = player.playerNumber === 1 ? state.p1Alive : state.p2Alive;
      const canFly = myAlive === 3 && state.flyAllowed;

      if (!canFly) {
        const neighbors = MORRIS_ADJACENCY[from] || [];
        if (!neighbors.includes(to)) {
          return { success: false, error: "Destination is not adjacent to source!" };
        }
      }

      state.board[from] = null;
      state.board[to] = player.playerNumber;

      if (checkMorrisMillFormed(state.board, to, player.playerNumber)) {
        state.millToClaim = true;
        room.turnStartedAt = Date.now();
        notifyRoomSubscribers(code, "room_update");
        return { success: true, room: sanitizeRoomForClient(room) };
      }

      const nextPlayer = player.playerNumber === 1 ? 2 : 1;
      state.currentTurn = nextPlayer;
      room.turnStartedAt = Date.now();

      const oppAlive = nextPlayer === 1 ? state.p1Alive : state.p2Alive;
      const oppCanFly = oppAlive === 3 && state.flyAllowed;
      if (!oppCanFly) {
        const hasLegalMove = state.board.some((p, f) => {
          if (p !== nextPlayer) return false;
          const neighbors = MORRIS_ADJACENCY[f] || [];
          return neighbors.some((t) => state.board[t] === null);
        });

        if (!hasLegalMove) {
          room.status = "finished";
          room.winner = player.playerNumber;
          room.scores[player.playerNumber === 1 ? "p1" : "p2"] += 1;
          room.winReason = `${player.name} trapped all of opponent's pieces!`;
          room.turnStartedAt = null;
        }
      }

      notifyRoomSubscribers(code, "room_update");
      return { success: true, room: sanitizeRoomForClient(room) };
    }
  }

  return { success: false, error: "Unsupported action" };
}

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
