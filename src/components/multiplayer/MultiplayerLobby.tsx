"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  LogIn,
  Zap,
  Bot,
  Grid3X3,
  Crown,
  CircleDot,
  Layers,
  Binary,
  RefreshCw,
} from "lucide-react";
import { MultiplayerGameType, GAME_TITLES } from "@/lib/multiplayerShared";
import type { MultiplayerRoom } from "@/lib/multiplayerStore";
import {
  extractRoomCodeClient,
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  savePlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";
import { sound } from "@/lib/audio";
import { GameButton } from "@/components/ui/GameButton";
import { JoinRoomDialog } from "./JoinRoomDialog";
import { MatchmakingDialog } from "./MatchmakingDialog";
import { RoomSessionView } from "./RoomSessionView";
import { getMultiplayerGame } from "@/lib/multiplayerGames";

interface Props {
  defaultGameType?: MultiplayerGameType;
  initialRoomCode?: string;
  initialMode?: "random" | "friends" | "ai";
}

interface OpenRoomInfo {
  code: string;
  name?: string;
  gameType: MultiplayerGameType;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  createdAt: number;
}

export type LobbyPlayMode = "random" | "friends" | "ai";

export const AVAILABLE_GAMES: {
  id: MultiplayerGameType;
  title: string;
  description: string;
  icon: typeof Binary;
  badge: string;
  category: "strategy" | "reflex" | "memory";
  slug: string;
}[] = [
  {
    id: "dots-and-boxes",
    title: "Dots & Boxes Duel",
    description: "Claim edges, close squares, and earn bonus turns.",
    icon: Grid3X3,
    badge: "Strategy",
    category: "strategy",
    slug: "dots-and-boxes",
  },
  {
    id: "nine-mens-morris",
    title: "Nine Men's Morris",
    description: "24-point board duel. Align mills and capture pieces.",
    icon: Crown,
    badge: "Board",
    category: "strategy",
    slug: "nine-mens-morris",
  },
  {
    id: "connect-4",
    title: "Connect 4 Duel",
    description: "Drop discs into 7 columns and align 4 in a row.",
    icon: CircleDot,
    badge: "Tactical",
    category: "strategy",
    slug: "connect-4",
  },
  {
    id: "memory-duel",
    title: "Memory Card Duel",
    description: "Take turns flipping cards to match the most pairs.",
    icon: Layers,
    badge: "Memory",
    category: "memory",
    slug: "memory-game",
  },
  {
    id: "tic-tac-toe",
    title: "Tic-Tac-Toe Blitz",
    description: "Fast 3×3 head-to-head grid showdown.",
    icon: Grid3X3,
    badge: "Fast",
    category: "strategy",
    slug: "dots-and-boxes",
  },
  {
    id: "rps-arena",
    title: "Rock Paper Scissors Arena",
    description: "Make a secret choice every eight seconds. First to five wins.",
    icon: Zap, badge: "Duel", category: "strategy", slug: "rps-arena",
  },
  {
    id: "reaction-duel",
    title: "Reflex Tap Duel",
    description: "Wait for green and tap faster than your rival.",
    icon: Zap,
    badge: "Speed",
    category: "reflex",
    slug: "reaction-test",
  },
  {
    id: "number-guess",
    title: "Number Guess Duel",
    description: "Deduce the secret number using hot & cold hints.",
    icon: Binary,
    badge: "Logic",
    category: "memory",
    slug: "number-guess",
  },
];

export function MultiplayerLobby({
  defaultGameType = "dots-and-boxes",
  initialRoomCode = "",
}: Props) {
  const router = useRouter();
  const [selectedGame, setSelectedGame] = useState<MultiplayerGameType>(() => {
    if (typeof window !== "undefined") {
      const g = new URLSearchParams(window.location.search).get("game") as MultiplayerGameType | null;
      if (g && AVAILABLE_GAMES.some((item) => item.id === g)) return g;
    }
    return defaultGameType;
  });
  const [nickname, setNickname] = useState(() => getSavedPlayerName() || "Player");
  const [openRooms, setOpenRooms] = useState<OpenRoomInfo[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinPrefillCode, setJoinPrefillCode] = useState(initialRoomCode);
  const [matchmakingOpen, setMatchmakingOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Optional inline active session if launched from within a solo game wrapper
  const [activeSession, setActiveSession] = useState<{
    room: MultiplayerRoom;
    token: string;
    playerNumber: 1 | 2;
  } | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeMeta =
    AVAILABLE_GAMES.find((g) => g.id === selectedGame) || AVAILABLE_GAMES[0];

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get("room");
      if (roomParam) {
        const clean = extractRoomCodeClient(roomParam);
        if (clean) {
          router.replace(`/room/${clean}`);
        }
      }
    }
  }, [router]);

  const fetchOpenRooms = useCallback(async () => {
    try {
      const res = await fetch(`/api/multiplayer/room?mode=open&gameType=${selectedGame}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.rooms)) {
        setOpenRooms(data.rooms);
      }
    } catch {
      // ignore transient poll failures
    }
  }, [selectedGame]);

  useEffect(() => {
    if (activeSession) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/multiplayer/room?mode=open&gameType=${selectedGame}`);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && data.success && Array.isArray(data.rooms)) {
          setOpenRooms(data.rooms);
        }
      } catch {}
    };
    const boot = setTimeout(() => void load(), 0);
    pollRef.current = setInterval(() => void load(), 3000);
    return () => {
      cancelled = true;
      clearTimeout(boot);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [activeSession, selectedGame]);

  const handleQuickCreateRoom = async () => {
    if (isCreating) return;
    const hostName = nickname.trim() || "Player 1";
    setIsCreating(true);
    setErrorMessage("");
    sound.playClick();
    savePlayerName(hostName);

    try {
      const res = await fetch("/api/multiplayer/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: selectedGame,
          playerName: hostName,
          avatar: getSavedAvatar(),
          clientId: getClientId(),
          customOptions: { isPublic: true, lobbyMode: true },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.room) {
        setErrorMessage(data.error || "Could not create room.");
        return;
      }

      saveRoomSession({
        roomCode: data.room.code,
        playerToken: data.playerToken,
        playerNumber: 1,
      });
      router.push(`/room/${data.room.code}`);
    } catch {
      setErrorMessage("Network error creating room. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleQuickMatch = () => {
    setErrorMessage("");
    sound.playClick();
    setMatchmakingOpen(true);
  };

  const handleJoinOpenRoom = async (code: string) => {
    const myName = nickname.trim() || "Player 2";
    savePlayerName(myName);
    setErrorMessage("");
    sound.playClick();
    try {
      const res = await fetch("/api/multiplayer/room/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: code,
          playerName: myName,
          avatar: getSavedAvatar(),
          clientId: getClientId(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.room) {
        setErrorMessage(data.error || "Could not join room.");
        fetchOpenRooms();
        return;
      }
      saveRoomSession({
        roomCode: data.room.code,
        playerToken: data.playerToken,
        playerNumber: data.playerNumber || 2,
      });
      router.push(`/room/${data.room.code}`);
    } catch {
      setErrorMessage("Connection error joining room.");
    }
  };

  if (activeSession) {
    return (
      <RoomSessionView
        roomCode={activeSession.room.code}
        initialRoom={activeSession.room}
        initialToken={activeSession.token}
        initialPlayerNumber={activeSession.playerNumber}
        onExitToLobby={() => setActiveSession(null)}
      />
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5">
      {/* Game Selector Strip */}
      <div className="rounded-2xl bg-[#171B24] border border-[#2A3140] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              {activeMeta.title}
            </h2>
            <p className="text-xs text-[#94A3B8]">{activeMeta.description}</p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#202632] border border-[#2A3140] text-xs font-semibold text-[#818CF8] shrink-0">
            1v1 Duel
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {AVAILABLE_GAMES.map((game) => {
            const Icon = game.icon;
            const selected = selectedGame === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedGame(game.id);
                }}
                className={`min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl text-xs font-semibold shrink-0 border transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#A3E635] text-[#090B10] border-[#A3E635]"
                    : "bg-[#10131A] text-[#94A3B8] border-[#2A3140] hover:text-[#F8FAFC]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{game.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Actions Card */}
      <div className="rounded-2xl bg-[#171B24] border border-[#2A3140] p-4 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <GameButton
            variant="primary"
            size="lg"
            fullWidth
            loading={isCreating}
            onClick={handleQuickCreateRoom}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Room
          </GameButton>

          <GameButton
            variant="secondary"
            size="lg"
            fullWidth
            onClick={() => {
              sound.playClick();
              setJoinPrefillCode("");
              setJoinOpen(true);
            }}
            icon={<LogIn className="w-4 h-4" />}
          >
            Join Room
          </GameButton>

          <GameButton
            variant="surface"
            size="lg"
            fullWidth
            loading={matchmakingOpen}
            onClick={handleQuickMatch}
            icon={<Zap className="w-4 h-4 text-[#BEF43E]" />}
          >
            Quick Match
          </GameButton>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#2A3140]">
          <div className="flex items-center gap-2 flex-1">
            <label htmlFor="lobby-nickname" className="text-xs font-semibold text-[#94A3B8] shrink-0">
              Nickname:
            </label>
            <input
              id="lobby-nickname"
              type="text"
              maxLength={20}
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                if (e.target.value.trim()) savePlayerName(e.target.value);
              }}
              placeholder="Your name"
              className="w-full sm:max-w-[220px] min-h-[40px] px-3 rounded-xl bg-[#10131A] border border-[#2A3140] focus:border-[#A3E635] focus:outline-none text-xs font-semibold text-[#F8FAFC]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              router.push(`/play/${activeMeta.slug}`);
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#10131A] hover:bg-[#202632] border border-[#2A3140] text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#818CF8]" />
            <span>Practice vs AI</span>
          </button>
        </div>

        {errorMessage && (
          <p className="text-xs text-[#F87171] font-medium text-center" role="alert">
            {errorMessage}
          </p>
        )}
      </div>

      {/* Live Public Rooms */}
      <div className="rounded-2xl bg-[#171B24] border border-[#2A3140] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
            Open Rooms ({openRooms.length})
          </h3>
          <button
            type="button"
            onClick={fetchOpenRooms}
            aria-label="Refresh open rooms"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#202632] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {openRooms.length === 0 ? (
          <p className="text-xs text-[#94A3B8] py-4 text-center">
            No public {GAME_TITLES[selectedGame]} rooms open right now. Create one or start a Quick Match.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {openRooms.map((r) => (
              <div
                key={r.code}
                className="p-3 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-display font-bold text-[#F8FAFC] truncate">
                      {r.name || `${r.hostName}'s Room`}
                    </span>
                    <span className="font-mono text-xs text-[#A3E635]">#{r.code}</span>
                  </div>
                  <span className="text-xs text-[#94A3B8]">
                    {r.playerCount}/{r.maxPlayers} players
                  </span>
                </div>
                <GameButton
                  variant="primary"
                  size="sm"
                  onClick={() => handleJoinOpenRoom(r.code)}
                >
                  Join
                </GameButton>
              </div>
            ))}
          </div>
        )}
      </div>

      <JoinRoomDialog
        isOpen={joinOpen}
        onClose={() => setJoinOpen(false)}
        initialCode={joinPrefillCode}
      />

      <MatchmakingDialog
        game={matchmakingOpen ? getMultiplayerGame(selectedGame) : null}
        onClose={() => setMatchmakingOpen(false)}
        onCreatePrivateRoom={() => {
          setMatchmakingOpen(false);
          handleQuickCreateRoom();
        }}
      />
    </div>
  );
}
