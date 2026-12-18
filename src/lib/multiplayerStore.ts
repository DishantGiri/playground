import {createRps, advanceRps, chooseRps, type Rps} from "./games/rps";
import {
  createExactMatchState,
  handleExactMatchAction,
  sanitizeExactMatchForViewer,
  type ExactMatchState,
} from "./games/exactMatch";
import {
  ARENA_GAME_TYPES,
  createArenaState,
  handleArenaAction,
  leaveArena,
  sanitizeArenaForViewer,
  tickArenaState,
  type ArenaGameType,
  type ArenaState,
} from "./games/arenaEngine";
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

export * from "./multiplayerShared";
import {capacity,VALID_GAME_TYPES,type MultiplayerGameType,MORRIS_ADJACENCY,checkMorrisMillFormed,isPartOfAnyMill,CARD_IMAGE_ITEMS,RICH_MEMORY_ITEMS,checkConnectFourWinner} from "./multiplayerShared";
import {createTrivia,tickTrivia,answerTrivia,leaveTrivia,type Trivia} from "./games/trivia";
import { normalizeAvatarId } from "./avatars";
import {
  createDrawGuessState,
  getNextDrawGuessWakeup,
  handleDrawGuessAction,
  joinDrawGuessMidGame,
  leaveDrawGuessPlayer,
  normalizeDrawGuessConfig,
  sanitizeDrawGuessForViewer,
  tickDrawGuessState,
  type DrawGuessConfig,
  type DrawGuessState,
  type DrawWireDelta,
} from "./games/drawGuessEngine";
import {
  createPartyState,
  handlePartyAction,
  leaveParty,
  sanitizePartyForViewer,
  tickPartyState,
  type PartyGameType,
  type PartyState,
} from "./games/partyEngine";

export interface Player {
  id: string; // unique token for the player
  clientId?: string; // persistent browser/device ID to prevent duplicates & enable reconnect
  name: string;
  avatar?: string;
  role: "host" | "guest";
  playerNumber: number;
  ready?: boolean;
  connected?: boolean;
  muted?: boolean;
  spectator?: boolean;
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
  maxPlayers?: number;
  timerSeconds?: number;
  dotsGridSize?: number;
  memoryGridSize?: string;
  morrisFlyAllowed?: boolean;
  reactionTargetScore?: number;
  numberGuessMaxAttempts?: number;
  drawGuessConfig?: Partial<DrawGuessConfig>;
}

export interface QuickMessage {
  id: string;
  sender: number;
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
  winner: number | "draw" | null;
  winReason?: string;
  startingPlayer: 1 | 2;
  isPublic: boolean;
  customOptions?: CustomRoomOptions;

  // Game specific state
  numberGuess?: NumberGuessState;
  ticTacToe?: TicTacToeState;
  rps?: Rps;
  trivia?: Trivia;
  party?: PartyState;
  drawGuess?: DrawGuessState;
  arena?: ArenaState;
  exactMatch?: ExactMatchState;
  reactionDuel?: ReactionDuelState;
  connectFour?: ConnectFourState;
  memoryDuel?: MemoryDuelState;
  dotsAndBoxes?: DotsAndBoxesState;
  nineMensMorris?: NineMensMorrisState;

  messages: QuickMessage[];
}

type RoomEventPayload = {
  type: "room_update" | "room_closed" | "draw_event";
  room?: MultiplayerRoom;
  drawDeltas?: DrawWireDelta[];
  excludeSeat?: number;
  serverTime: number;
};

type RoomSubscriber = (event: RoomEventPayload) => void;

interface SubscriberEntry {
  listener: RoomSubscriber;
  viewerToken?: string;
}

declare global {
  var __multiplayerRooms: Map<string, MultiplayerRoom> | undefined;
  var __multiplayerSubscribers: Map<string, Set<SubscriberEntry>> | undefined;
  var __multiplayerTimers: Map<string, ReturnType<typeof setTimeout>> | undefined;
}

const rooms: Map<string, MultiplayerRoom> =
  globalThis.__multiplayerRooms ?? new Map<string, MultiplayerRoom>();
globalThis.__multiplayerRooms = rooms;

const subscribers: Map<string, Set<SubscriberEntry>> =
  globalThis.__multiplayerSubscribers ?? new Map<string, Set<SubscriberEntry>>();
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

export function subscribeToRoom(
  code: string,
  listener: RoomSubscriber,
  viewerToken?: string
): () => void {
  const normalized = extractRoomCode(code);
  if (!subscribers.has(normalized)) {
    subscribers.set(normalized, new Set());
  }
  const entry: SubscriberEntry = { listener, viewerToken };
  subscribers.get(normalized)!.add(entry);
  return () => {
    const set = subscribers.get(normalized);
    if (set) {
      set.delete(entry);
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
  const now = Date.now();

  for (const entry of set) {
    try {
      entry.listener({
        type,
        room: room ? sanitizeRoomForClient(room, entry.viewerToken) : undefined,
        serverTime: now,
      });
    } catch {
      // ignore broken stream listeners
    }
  }
}

export function emitRoomDrawEvents(
  code: string,
  drawDeltas: DrawWireDelta[],
  excludeToken?: string,
  excludeSeat?: number
) {
  if (drawDeltas.length === 0) return;
  const normalized = extractRoomCode(code);
  const set = subscribers.get(normalized);
  if (!set || set.size === 0) return;
  const now = Date.now();
  for (const entry of set) {
    if (excludeToken && entry.viewerToken === excludeToken) continue;
    try {
      entry.listener({
        type: "draw_event",
        drawDeltas,
        excludeSeat,
        serverTime: now,
      });
    } catch {
      // ignore broken stream listeners
    }
  }
}

export function roomSeat(code: string, token?: string) {
  return rooms.get(code)?.players.find(p => p.id === token)?.playerNumber;
}

export function sanitizeRoomForClient(
  room: MultiplayerRoom,
  viewerToken?: string
): MultiplayerRoom {
  const viewerSeat = viewerToken
    ? room.players.find((p) => p.id === viewerToken)?.playerNumber
    : undefined;

  // Never expose raw future reaction goTimestamp, secret targets, or other seats' roles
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

  if (room.party) {
    clone.party = sanitizePartyForViewer(room.party, viewerSeat);
  }
  if (room.drawGuess) {
    clone.drawGuess = sanitizeDrawGuessForViewer(room.drawGuess, viewerSeat);
  }
  if (room.arena) {
    clone.arena = sanitizeArenaForViewer(room.arena, viewerSeat);
  }
  if (room.exactMatch) {
    clone.exactMatch = sanitizeExactMatchForViewer(room.exactMatch, viewerSeat);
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
  } else if (gameType === "exact-match") {
    state.exactMatch = createExactMatchState(startingPlayer);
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
    avatar: normalizeAvatarId(meta?.avatar || "ace"),
    role: "host",
    playerNumber: 1,
    ready: true,
    connected: true,
    lastSeen: Date.now(),
  };

  const initialGameData = initGameState(gameType, 1, customOptions);
  const lobbyMode = customOptions?.lobbyMode ?? false;

  const defaultCap = capacity(gameType);
  const maxPlayers =
    gameType === "draw-and-guess"
      ? Math.max(2, Math.min(16, Math.round(Number(customOptions?.maxPlayers) || 12)))
      : defaultCap;
  const normalizedOptions =
    gameType === "draw-and-guess"
      ? {
          ...customOptions,
          maxPlayers,
          drawGuessConfig: normalizeDrawGuessConfig(customOptions?.drawGuessConfig),
        }
      : customOptions;

  const room: MultiplayerRoom = {
    code,
    name: normalizedOptions?.roomName?.trim() || `${safeName}'s Room`,
    gameType,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    status: "waiting",
    lobbyMode,
    maxPlayers,
    round: 1,
    turnStartedAt: null,
    players: [host],
    scores: { p1: 0, p2: 0 },
    winner: null,
    startingPlayer: 1,
    isPublic: normalizedOptions?.isPublic ?? true,
    customOptions: normalizedOptions,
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
  playerNumber: number;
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

  if(room.status!=="waiting")return {success:false};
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
  spectator?: boolean;
}

export function joinRoom(
  roomCode: string,
  playerName: string,
  options?: JoinRoomOptions
): {
  success: boolean;
  room?: MultiplayerRoom;
  playerToken?: string;
  playerNumber?: number;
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
    if (options?.avatar) existingPlayer.avatar = normalizeAvatarId(options.avatar);
    room.lastActivity = Date.now();
    notifyRoomSubscribers(code, "room_update");
    return {
      success: true,
      room: sanitizeRoomForClient(room, existingPlayer.id),
      playerToken: existingPlayer.id,
      playerNumber: existingPlayer.playerNumber,
      reconnected: true,
    };
  }

  if (options?.reconnectOnly) return {success: false, error: "No existing seat."};

  // 2. Prevent joining a finished or full room (except Draw & Guess spectator/mid-game)
  const isDrawGuess = room.gameType === "draw-and-guess";
  const wantSpectator = isDrawGuess && options?.spectator === true;
  if (!wantSpectator && room.players.filter((p) => !p.spectator).length >= room.maxPlayers) {
    if (!isDrawGuess || room.players.length >= room.maxPlayers + 4) {
      return { success: false, error: "This room is full. Try another room." };
    }
  }

  if (room.status === "playing" && !isDrawGuess) {
    return { success: false, error: "This match has already started." };
  }

  if (room.status === "finished") {
    return { success: false, error: "This match has already ended." };
  }

  // Assign available player number (normally 2, or 1 if host slot is somehow open)
  const takenNums = new Set(room.players.map((p) => p.playerNumber));
  let assignedNumber=1;
  while(takenNums.has(assignedNumber)) assignedNumber++;
  const assignedRole: "host" | "guest" = room.players.length === 0 ? "host" : "guest";

  const playerToken = "tok_" + crypto.randomUUID();
  const isSpectatorSeat =
    wantSpectator ||
    (isDrawGuess &&
      room.status === "playing" &&
      room.players.filter((p) => !p.spectator).length >= room.maxPlayers);

  const guest: Player = {
    id: playerToken,
    clientId: options?.clientId,
    name: safeName,
    avatar: normalizeAvatarId(options?.avatar || "nova"),
    role: assignedRole,
    playerNumber: assignedNumber,
    ready: room.lobbyMode ? false : true,
    connected: true,
    spectator: isSpectatorSeat,
    lastSeen: Date.now(),
  };

  room.players.push(guest);
  room.lastActivity = Date.now();

  if (room.status === "playing" && room.drawGuess) {
    joinDrawGuessMidGame(room.drawGuess, assignedNumber, safeName, Date.now(), isSpectatorSeat);
    updateDrawGuess(room, true);
  } else if (!room.lobbyMode) {
    room.status = "playing";
    room.turnStartedAt = Date.now();
    beginTimedGame(room);
  }

  notifyRoomSubscribers(code, "room_update");

  return {
    success: true,
    room: sanitizeRoomForClient(room, playerToken),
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

      if(liveRoom.trivia){
        liveRoom.players=liveRoom.players.filter(p=>p!==departed);
        leaveTrivia(liveRoom.trivia,departed.playerNumber,Date.now());
        updateTrivia(liveRoom,true);
        return;
      }
      if(liveRoom.drawGuess){
        liveRoom.players=liveRoom.players.filter(p=>p!==departed);
        leaveDrawGuessPlayer(liveRoom.drawGuess,departed.playerNumber,departed.name,Date.now());
        updateDrawGuess(liveRoom,true);
        return;
      }
      if(liveRoom.party){
        liveRoom.players=liveRoom.players.filter(p=>p!==departed);
        leaveParty(liveRoom.party,departed.playerNumber,Date.now());
        updateParty(liveRoom,true);
        return;
      }
      if(liveRoom.arena){
        liveRoom.players=liveRoom.players.filter(p=>p!==departed);
        leaveArena(liveRoom.arena,departed.playerNumber,Date.now());
        updateArena(liveRoom,true);
        return;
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
): { room?: MultiplayerRoom; playerNumber?: number; error?: string } {
  const code = extractRoomCode(roomCode);
  const room = rooms.get(code);

  if (!room) {
    return { error: "Room not found. Check your code and try again." };
  }

  updateRps(room);
  checkReactionTimer(room);
  checkMemoryDuelTimer(room);
  updateTrivia(room);
  updateDrawGuess(room);
  updateParty(room);
  updateArena(room);
  checkTurnTimer(room);

  let playerNumber: number | undefined;
  if (playerToken) {
    const player = room.players.find((p) => p.id === playerToken);
    if (player) {
      player.lastSeen = Date.now();
      player.connected = true;
      playerNumber = player.playerNumber;
    }
  }

  room.lastActivity = Date.now();
  return { room: sanitizeRoomForClient(room, playerToken), playerNumber };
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

function updateTrivia(room:MultiplayerRoom,changed=false){
 const s=room.trivia;
 if(!s||room.status!=="playing")return;
 if(!tickTrivia(s,Date.now())&&!changed)return;
 clearRoomTimer(room.code);
 if(s.phase==="done"){
   room.status="finished";room.winner=s.winners.length===1?s.winners[0]:"draw";
   room.turnStartedAt=null;
 }else{
   const timer=setTimeout(()=>{
     if(rooms.get(room.code)===room&&room.trivia===s)updateTrivia(room,true)
   },Math.max(1,s.until-Date.now()));
   timer.unref?.();activeTimers.set(room.code,timer);
 }
 notifyRoomSubscribers(room.code)
}

const PARTY_GAME_TYPES = new Set<string>([
  "find-the-imposter",
  "typing-race",
  "word-chain",
  "two-truths-and-a-lie",
  "emoji-movie-challenge",
  "guess-the-location",
]);

function updateDrawGuess(room: MultiplayerRoom, changed = false) {
  const s = room.drawGuess;
  if (!s || room.status !== "playing") return;
  const now = Date.now();
  if (!tickDrawGuessState(s, now) && !changed) return;
  clearRoomTimer(room.code);
  for (const p of room.players) {
    if (s.scores[p.playerNumber] !== undefined && p.playerNumber <= 2) {
      if (p.playerNumber === 1) room.scores.p1 = s.scores[1] ?? room.scores.p1;
      if (p.playerNumber === 2) room.scores.p2 = s.scores[2] ?? room.scores.p2;
    }
  }
  if (s.phase === "done") {
    room.status = "finished";
    room.winner = s.winners.length === 1 ? s.winners[0] : "draw";
    room.winReason = s.notice || "Match complete!";
    room.turnStartedAt = null;
  } else {
    const nextWakeup = getNextDrawGuessWakeup(s);
    const delay = Math.max(10, Math.min(60_000, nextWakeup - Date.now()));
    const timer = setTimeout(() => {
      if (rooms.get(room.code) === room && room.drawGuess === s) updateDrawGuess(room, true);
    }, delay);
    timer.unref?.();
    activeTimers.set(room.code, timer);
  }
  notifyRoomSubscribers(room.code);
}

function updateParty(room: MultiplayerRoom, changed = false) {
  const s = room.party;
  if (!s || room.status !== "playing") return;
  if (!tickPartyState(s, Date.now()) && !changed) return;
  clearRoomTimer(room.code);
  for (const p of room.players) {
    if (s.scores[p.playerNumber] !== undefined && p.playerNumber <= 2) {
      if (p.playerNumber === 1) room.scores.p1 = s.scores[1] ?? room.scores.p1;
      if (p.playerNumber === 2) room.scores.p2 = s.scores[2] ?? room.scores.p2;
    }
  }
  if (s.phase === "done") {
    room.status = "finished";
    room.winner = s.winners.length === 1 ? s.winners[0] : "draw";
    room.winReason = s.notice || "Match complete!";
    room.turnStartedAt = null;
  } else {
    const timer = setTimeout(() => {
      if (rooms.get(room.code) === room && room.party === s) updateParty(room, true);
    }, Math.max(1, s.until - Date.now()));
    timer.unref?.();
    activeTimers.set(room.code, timer);
  }
  notifyRoomSubscribers(room.code);
}

const REALTIME_ARENA_GAMES = new Set<string>([
  "snake-battle",
  "balloon-battle",
  "air-hockey",
  "king-of-the-platform",
  "alien-arena",
  "alien-racing",
]);

function updateArena(room: MultiplayerRoom, changed = false) {
  const s = room.arena;
  if (!s || room.status !== "playing") return;
  if (!tickArenaState(s, Date.now()) && !changed) return;
  clearRoomTimer(room.code);
  for (const p of room.players) {
    if (s.scores[p.playerNumber] !== undefined && p.playerNumber <= 2) {
      if (p.playerNumber === 1) room.scores.p1 = s.scores[1] ?? room.scores.p1;
      if (p.playerNumber === 2) room.scores.p2 = s.scores[2] ?? room.scores.p2;
    }
  }
  if (s.phase === "done") {
    room.status = "finished";
    room.winner = s.winners.length === 1 ? s.winners[0] : "draw";
    room.winReason = s.notice || "Match complete!";
    room.turnStartedAt = null;
  } else {
    const isRealtime = REALTIME_ARENA_GAMES.has(s.game) && s.phase === "active";
    const delay = isRealtime
      ? Math.min(140, Math.max(40, s.until - Date.now()))
      : Math.max(40, s.until - Date.now());
    const timer = setTimeout(() => {
      if (rooms.get(room.code) === room && room.arena === s) updateArena(room, true);
    }, delay);
    timer.unref?.();
    activeTimers.set(room.code, timer);
  }
  notifyRoomSubscribers(room.code);
}

function beginTimedGame(room: MultiplayerRoom) {
  if(room.gameType==="draw-and-guess"){
    const activeSeats=room.players.filter(p=>!p.spectator).map(p=>p.playerNumber).sort((a,b)=>a-b);
    room.drawGuess=createDrawGuessState(
      activeSeats,
      room.customOptions?.drawGuessConfig,
      Date.now(),
      crypto.getRandomValues(new Uint32Array(1))[0]
    );
    room.scores={p1:0,p2:0};
    updateDrawGuess(room,true);
    return;
  }
  if(room.gameType==="quiz-battle"||room.gameType==="bomb-pass"){
    room.trivia=createTrivia(room.gameType,room.players.map(p=>p.playerNumber).sort((a,b)=>a-b),Date.now(),crypto.getRandomValues(new Uint32Array(1))[0]);
    updateTrivia(room,true);return;
  }
  if (PARTY_GAME_TYPES.has(room.gameType)) {
    room.party = createPartyState(
      room.gameType as PartyGameType,
      room.players.map((p) => p.playerNumber).sort((a, b) => a - b),
      Date.now(),
      crypto.getRandomValues(new Uint32Array(1))[0]
    );
    room.scores = { p1: 0, p2: 0 };
    updateParty(room, true);
    return;
  }
  if (ARENA_GAME_TYPES.has(room.gameType)) {
    room.arena = createArenaState(
      room.gameType as ArenaGameType,
      room.players.map((p) => p.playerNumber).sort((a, b) => a - b),
      Date.now(),
      crypto.getRandomValues(new Uint32Array(1))[0]
    );
    room.scores = { p1: 0, p2: 0 };
    updateArena(room, true);
    return;
  }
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
  if (room.gameType === "reaction-duel" || room.rps || room.trivia || room.party || room.drawGuess || room.arena || room.exactMatch) return;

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
  segment?: { x0: number; y0: number; x1: number; y1: number; color: string; size: number };
  targetSeat?: number;
  word?: string;
  statements?: [string, string, string];
  lieIndex?: 0 | 1 | 2;
  lat?: number;
  lon?: number;
  [key: string]: unknown;
}

// Handle in-game and lobby actions
export function handleRoomAction(
  roomCode: string,
  playerToken: string,
  action: string,
  payload?: RoomActionPayload
): {
  success: boolean;
  room?: MultiplayerRoom;
  privateFeedback?: { kind: "close" | "spoiler"; message: string };
  error?: string;
} {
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

    if(room.status==="playing"&&room.trivia){
      if(player.role==="host")remaining[0].role="host";
      room.players=remaining;
      leaveTrivia(room.trivia,player.playerNumber,Date.now());
      updateTrivia(room,true);
      return {success:true,room:sanitizeRoomForClient(room, playerToken)};
    }

    if(room.status==="playing"&&room.drawGuess){
      if(player.role==="host"&&remaining[0])remaining[0].role="host";
      room.players=remaining;
      leaveDrawGuessPlayer(room.drawGuess,player.playerNumber,player.name,Date.now());
      updateDrawGuess(room,true);
      return {success:true,room:sanitizeRoomForClient(room, playerToken)};
    }

    if(room.status==="playing"&&room.party){
      if(player.role==="host")remaining[0].role="host";
      room.players=remaining;
      leaveParty(room.party,player.playerNumber,Date.now());
      updateParty(room,true);
      return {success:true,room:sanitizeRoomForClient(room, playerToken)};
    }

    if(room.status==="playing"&&room.arena){
      if(player.role==="host")remaining[0].role="host";
      room.players=remaining;
      leaveArena(room.arena,player.playerNumber,Date.now());
      updateArena(room,true);
      return {success:true,room:sanitizeRoomForClient(room, playerToken)};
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

  // 0B-bis. Toggle spectator mode in waiting lobby
  if (action === "toggle_spectator") {
    if (room.status !== "waiting") {
      return { success: false, error: "Spectator toggle is only available before starting." };
    }
    player.spectator = !player.spectator;
    if (player.spectator) player.ready = true;
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  // 0C. Update player avatar / nickname inside lobby
  if (action === "update_profile") {
    if (payload?.name && typeof payload.name === "string") {
      const trimmed = payload.name.trim().slice(0, 20);
      if (trimmed) player.name = trimmed;
    }
    if (payload?.avatar && typeof payload.avatar === "string") {
      player.avatar = normalizeAvatarId(payload.avatar);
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
      if(room.players.some(p=>p.playerNumber>capacity(payload.gameType!)))return {success:false,error:"Too many occupied seats for this mode."};
      room.gameType = payload.gameType;
      room.maxPlayers = capacity(room.gameType);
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
    if (room.gameType === "draw-and-guess") {
      const requestedMax = Number(
        payload?.customOptions?.maxPlayers ?? nextOptions.maxPlayers ?? room.maxPlayers
      );
      if (Number.isFinite(requestedMax)) {
        const clampedMax = Math.max(
          Math.max(2, room.players.filter((p) => !p.spectator).length),
          Math.min(16, Math.round(requestedMax))
        );
        room.maxPlayers = clampedMax;
        nextOptions.maxPlayers = clampedMax;
      }
      if (payload?.customOptions?.drawGuessConfig || nextOptions.drawGuessConfig) {
        nextOptions.drawGuessConfig = normalizeDrawGuessConfig({
          ...room.customOptions?.drawGuessConfig,
          ...payload?.customOptions?.drawGuessConfig,
        });
      }
    }
    room.customOptions = nextOptions;

    // Reset game state preview cleanly to match updated settings
    room.dotsAndBoxes = undefined;
    room.nineMensMorris = undefined;
    room.connectFour = undefined;
    room.memoryDuel = undefined;
    room.ticTacToe = undefined;
    room.trivia = undefined;
    room.drawGuess = undefined;
    room.party = undefined;
    room.arena = undefined;
    room.exactMatch = undefined;
    room.rps = undefined;
    room.reactionDuel = undefined;
    room.numberGuess = undefined;
    Object.assign(room, initGameState(room.gameType, room.startingPlayer, nextOptions));

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  // 0E. Host kicks a player (supported in waiting lobby & active Draw & Guess)
  if (action === "kick_player") {
    if (player.role !== "host") {
      return { success: false, error: "Only the host can remove players." };
    }
    if (room.status !== "waiting" && !room.drawGuess) {
      return { success: false, error: "Cannot remove players after match starts." };
    }
    const targetNum = Number(payload?.playerNumber);
    const targetId = payload?.playerId;
    const target = room.players.find(
      (p) =>
        p.role !== "host" &&
        (targetId ? "seat-" + p.playerNumber === targetId : p.playerNumber === targetNum)
    );
    if (!target) {
      return { success: false, error: "Target player not found." };
    }
    room.players = room.players.filter((p) => p !== target);
    if (room.drawGuess && room.status === "playing") {
      leaveDrawGuessPlayer(room.drawGuess, target.playerNumber, target.name, Date.now());
      updateDrawGuess(room, true);
      return { success: true, room: sanitizeRoomForClient(room, playerToken) };
    }
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  // 0E-bis. Host mute toggle / ownership transfer / end game
  if (action === "mute_player") {
    if (player.role !== "host") {
      return { success: false, error: "Only the host can mute players." };
    }
    const targetNum = Number(payload?.playerNumber);
    const target = room.players.find((p) => p.playerNumber === targetNum && p.role !== "host");
    if (!target) return { success: false, error: "Player not found." };
    target.muted = !target.muted;
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  if (action === "transfer_host") {
    if (player.role !== "host") {
      return { success: false, error: "Only the host can transfer host ownership." };
    }
    const targetNum = Number(payload?.playerNumber);
    const target = room.players.find((p) => p.playerNumber === targetNum && p !== player);
    if (!target) return { success: false, error: "Target player not found." };
    player.role = "guest";
    target.role = "host";
    target.ready = true;
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  if (action === "end_game") {
    if (player.role !== "host") {
      return { success: false, error: "Only the host can end the match early." };
    }
    clearRoomTimer(code);
    if (room.drawGuess) {
      room.drawGuess.phase = "done";
      room.drawGuess.notice = "Host ended the match.";
      const seats = room.drawGuess.players;
      const best = seats.length ? Math.max(...seats.map((s) => room.drawGuess!.scores[s] ?? 0)) : 0;
      room.drawGuess.winners = seats.filter((s) => (room.drawGuess!.scores[s] ?? 0) === best);
      room.winner = room.drawGuess.winners.length === 1 ? room.drawGuess.winners[0] : "draw";
    }
    room.status = "finished";
    room.winReason = "Host ended the match.";
    room.turnStartedAt = null;
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  // 0F. Host starts the match from lobby
  if (action === "start_game") {
    if (room.status !== "waiting") return {success:false,error:"Match already started."};
    if (player.role !== "host") {
      return { success: false, error: "Waiting for the host to start the match." };
    }
    const activePlayersCount = room.players.filter((p) => !p.spectator).length;
    if (activePlayersCount < 2) {
      return { success: false, error: "Need at least 2 active players (non-spectators) to start." };
    }
    const unreadyGuest = room.players.find(
      (p) => p.role !== "host" && !p.spectator && p.ready === false
    );
    if (unreadyGuest) {
      return { success: false, error: `${unreadyGuest.name} is not ready yet.` };
    }

    room.status = "playing";
    room.winner = null;
    room.winReason = undefined;
    room.turnStartedAt = Date.now();
    Object.assign(room, initGameState(room.gameType, room.startingPlayer, room.customOptions));
    beginTimedGame(room);

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  // 0G. Return to lobby after match ends
  if (action === "return_to_lobby") {
    if ((room.trivia||room.drawGuess||room.party||room.arena||room.exactMatch||room.rps) && room.status !== "finished") return {success:false,error:"Finish this match first."};
    room.trivia = undefined;
    room.drawGuess = undefined;
    room.party = undefined;
    room.arena = undefined;
    room.exactMatch = undefined;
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
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  // 1. Temporary In-Game Chat message (ephemeral, in-memory only)
  if (action === "send_message" || action === "send_chat") {
    if (player.muted) {
      return { success: false, error: "You are muted in this room." };
    }
    if (room.drawGuess && room.status === "playing") {
      updateDrawGuess(room);
      const res = handleDrawGuessAction(
        room.drawGuess,
        player.playerNumber,
        player.name,
        "submit_guess_or_chat",
        payload,
        Date.now(),
        Boolean(player.muted)
      );
      if (!res.ok) {
        return {
          success: false,
          error: res.error || "Message rejected.",
          privateFeedback: res.privateFeedback,
        };
      }
      if (res.structuralChange) updateDrawGuess(room, true);
      return {
        success: true,
        room: sanitizeRoomForClient(room, playerToken),
        privateFeedback: res.privateFeedback,
      };
    }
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
    if ((room.trivia||room.drawGuess||room.party||room.arena||room.exactMatch||room.gameType === "rps-arena") && room.status !== "finished") return {success:false,error:"Finish this match first."};
    if (room.players.length < 2) {
      return { success: false, error: "Need 2 players in the room to start a rematch." };
    }
    clearRoomTimer(code);
    room.trivia = undefined;
    room.drawGuess = undefined;
    room.party = undefined;
    room.arena = undefined;
    room.exactMatch = undefined;
    room.rps = undefined;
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
    beginTimedGame(room);

    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  if(room.trivia){
    updateTrivia(room);
    if(action!=="answer"||room.status!=="playing"||!answerTrivia(room.trivia,player.playerNumber,payload?.match,payload?.round,payload?.move,Date.now()))
      return {success:false,error:"This answer is unavailable."};
    updateTrivia(room,true);
    return {success:true,room:sanitizeRoomForClient(room, playerToken)};
  }

  if (room.drawGuess) {
    updateDrawGuess(room);
    if (room.status !== "playing") {
      return { success: false, error: "Match is not active." };
    }
    const res = handleDrawGuessAction(
      room.drawGuess,
      player.playerNumber,
      player.name,
      action,
      payload,
      Date.now(),
      Boolean(player.muted)
    );
    if (!res.ok) {
      return {
        success: false,
        error: res.error || "Action rejected.",
        privateFeedback: res.privateFeedback,
      };
    }
    if (res.drawDeltas && res.drawDeltas.length > 0 && !res.structuralChange) {
      emitRoomDrawEvents(code, res.drawDeltas, playerToken, player.playerNumber);
      return { success: true };
    }
    if (res.structuralChange) {
      updateDrawGuess(room, true);
    }
    return {
      success: true,
      room: sanitizeRoomForClient(room, playerToken),
      privateFeedback: res.privateFeedback,
    };
  }

  if (room.party) {
    updateParty(room);
    if (room.status !== "playing") {
      return { success: false, error: "Match is not active." };
    }
    const res = handlePartyAction(room.party, player.playerNumber, action, payload, Date.now());
    if (!res.ok) {
      return { success: false, error: res.error || "Action unavailable." };
    }
    updateParty(room, true);
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }

  if (room.arena) {
    updateArena(room);
    if (room.status !== "playing") {
      return { success: false, error: "Match is not active." };
    }
    const res = handleArenaAction(room.arena, player.playerNumber, action, payload, Date.now());
    if (!res.ok) {
      return { success: false, error: res.error || "Action unavailable." };
    }
    updateArena(room, true);
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
  }
  if(player.playerNumber!==1&&player.playerNumber!==2)return {success:false,error:"Invalid duel seat."};
  if (room.gameType==="rps-arena") {
    updateRps(room);
    if(action!=="choose"||room.status!=="playing"||!room.rps||
        !chooseRps(room.rps,player.playerNumber,payload?.match,payload?.round,payload?.move,Date.now())){
      return {success:false,error:"This choice is no longer available."};
    }
    updateRps(room,true);
    return {success:true,room:sanitizeRoomForClient(room)};
  }

  if (room.gameType === "exact-match" && room.exactMatch) {
    if (room.status !== "playing") {
      return { success: false, error: "Match is not active." };
    }
    if (action !== "lock_secret" && action !== "submit_guess") {
      return { success: false, error: "Invalid action for Exact Match." };
    }
    const res = handleExactMatchAction(
      room.exactMatch,
      player.playerNumber as 1 | 2,
      action,
      payload?.code,
      Date.now()
    );
    if (!res.ok) {
      return { success: false, error: res.error || "Move rejected." };
    }
    if (room.exactMatch.phase === "done" && room.exactMatch.winner) {
      room.status = "finished";
      room.winner = room.exactMatch.winner;
      room.winReason = room.exactMatch.notice;
      room.scores[room.exactMatch.winner === 1 ? "p1" : "p2"] += 1;
      room.turnStartedAt = null;
    } else {
      room.turnStartedAt = Date.now();
    }
    notifyRoomSubscribers(code, "room_update");
    return { success: true, room: sanitizeRoomForClient(room, playerToken) };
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
