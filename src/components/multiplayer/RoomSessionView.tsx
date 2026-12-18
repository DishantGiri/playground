"use client";

import { OnlineTrivia } from "./OnlineTrivia";
import { OnlinePartyStage } from "./OnlinePartyStage";
import { OnlineArenaStage } from "./OnlineArenaStage";
import { OnlineExactMatch } from "./OnlineExactMatch";
import { OnlineRps } from "./OnlineRps";
import { DrawGuessGame } from "./draw-guess/DrawGuessGame";
import type { DrawWireDelta } from "@/lib/games/drawGuessEngine";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Play,
  Check,
  LogOut,
  WifiOff,
  Home,
} from "lucide-react";
import { motion } from "framer-motion";
import { MultiplayerGameType, GAME_TITLES } from "@/lib/multiplayerShared";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import {
  clearRoomSession,
  getClientId,
  getRoomSession,
  getSavedAvatar,
  getSavedPlayerName,
  saveAvatar,
  savePlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";
import { getRandomAvatarId, getRandomNickname, MAX_PLAYER_NAME_LENGTH } from "@/lib/avatars";
import { sound } from "@/lib/audio";
import { GameButton } from "@/components/ui/GameButton";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import { AvatarSelector } from "@/components/multiplayer/AvatarSelector";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { SettingsDialog } from "@/components/ui/SettingsDialog";
import { getMultiplayerGame } from "@/lib/multiplayerGames";
import { GameThumbnail } from "./GameThumbnail";
import { PlayerVersus } from "./PlayerVersus";
import { ConnectionStatus, ConnectionState } from "./ConnectionStatus";
import { GameCountdown } from "./GameCountdown";
import { InviteFriends } from "./InviteFriends";
import { RoomSettings } from "./RoomSettings";
import { GameHUD } from "./GameHUD";
import { ScoreBoard } from "./ScoreBoard";
import { GameOverDialog } from "./GameOverDialog";
import { TemporaryGameChat } from "./TemporaryGameChat";
import { OnlineDotsAndBoxes } from "./OnlineDotsAndBoxes";
import { OnlineConnectFour } from "./OnlineConnectFour";
import { OnlineNineMensMorris } from "./OnlineNineMensMorris";
import { OnlineMemoryDuel } from "./OnlineMemoryDuel";
import { OnlineTicTacToe } from "./OnlineTicTacToe";
import { OnlineReactionDuel } from "./OnlineReactionDuel";
import { OnlineNumberGuess } from "./OnlineNumberGuess";

interface RoomSessionViewProps {
  roomCode: string;
  initialRoom?: MultiplayerRoom | null;
  initialToken?: string;
  initialPlayerNumber?: number;
  onExitToLobby?: () => void;
}

interface RoomSummary {
  code: string;
  name?: string;
  gameType: MultiplayerGameType;
  status: string;
  playerCount: number;
  maxPlayers: number;
  hostName: string;
  hostAvatar?: string;
}

export function RoomSessionView({
  roomCode,
  initialRoom = null,
  initialToken = "",
  initialPlayerNumber = 1,
  onExitToLobby,
}: RoomSessionViewProps) {
  const router = useRouter();
  const normalizedCode = roomCode.trim().toUpperCase();

  const [room, setRoom] = useState<MultiplayerRoom | null>(initialRoom);
  const [playerToken, setPlayerToken] = useState<string>(initialToken);
  const [playerNumber, setPlayerNumber] = useState<number>(initialPlayerNumber);
  const [roomSummary, setRoomSummary] = useState<RoomSummary | null>(null);

  const [bootState, setBootState] = useState<"loading" | "invite" | "joined" | "error">(
    initialRoom && initialToken ? "joined" : "loading"
  );
  const [bootError, setBootError] = useState<string>("");
  const [actionError, setActionError] = useState<string>("");
  const [connectionState, setConnectionState] = useState<ConnectionState>("connected");
  const [reconnectedBanner, setReconnectedBanner] = useState(false);
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Invite pre-join form state
  const [joinName, setJoinName] = useState("");
  const [joinAvatar, setJoinAvatar] = useState("bolt");
  const [joinSpectator, setJoinSpectator] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  const eventSourceRef = useRef<EventSource | null>(null);
  const fallbackPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const joinInFlightRef = useRef(false);
  const drawDeltaListenersRef = useRef<Set<(deltas: DrawWireDelta[]) => void>>(new Set());
  const prevWaitingPlayersRef = useRef<number>(initialRoom?.players.length ?? 0);
  const playerNumberRef = useRef<number>(playerNumber);
  useEffect(() => {
    playerNumberRef.current = playerNumber;
  }, [playerNumber]);

  const subscribeDrawDeltas = useCallback((cb: (deltas: DrawWireDelta[]) => void) => {
    drawDeltaListenersRef.current.add(cb);
    return () => {
      drawDeltaListenersRef.current.delete(cb);
    };
  }, []);

  const updateClockOffset = useCallback((serverTime?: number) => {
    if (typeof serverTime === "number") {
      setServerClockOffsetMs(serverTime - Date.now());
    }
  }, []);

  const fetchRoomSnapshot = useCallback(
    async (code: string, token: string) => {
      try {
        const res = await fetch(
          `/api/multiplayer/room/${code}?token=${encodeURIComponent(token)}`
        );
        if (res.status === 404) {
          setBootError("Room not found or expired.");
          setBootState("error");
          clearRoomSession(code);
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && data.room) {
          updateClockOffset(data.serverTime);
          setRoom(data.room);
          if (data.playerNumber) setPlayerNumber(data.playerNumber);
          setConnectionState("connected");
        }
      } catch {
        setConnectionState("reconnecting");
      }
    },
    [updateClockOffset]
  );

  // Boot: Check local session or validate invite link
  const initializeRoom = useCallback(async () => {
    if (initialRoom && initialToken) {
      setBootState("joined");
      return;
    }

    setBootState("loading");
    setBootError("");
    setJoinName(getSavedPlayerName());
    setJoinAvatar(getSavedAvatar());

    const stored = getRoomSession(normalizedCode);

    // 1. Try existing tab session first
    if (stored?.playerToken) {
      try {
        const res = await fetch(
          `/api/multiplayer/room/${normalizedCode}?token=${encodeURIComponent(
            stored.playerToken
          )}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.room && data.playerNumber) {
            updateClockOffset(data.serverTime);
            setRoom(data.room);
            setPlayerToken(stored.playerToken);
            setPlayerNumber(data.playerNumber);
            setBootState("joined");
            return;
          }
        }
      } catch {
        // Fall through to room check
      }
    }

    // 2. Validate room summary for invite flow
    try {
      const res = await fetch(
        `/api/multiplayer/room?code=${encodeURIComponent(normalizedCode)}`
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBootError(data.error || "Room not found. Check your code and try again.");
        setBootState("error");
        return;
      }

      // Check if clientId already exists in this room (silent reconnect)
      const savedName = getSavedPlayerName();
      const clientId = getClientId();
      if (data.playerCount > 0) {
            const rejoinRes = await fetch("/api/multiplayer/room/join", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                roomCode: normalizedCode,
                playerName: savedName,
                avatar: getSavedAvatar(),
                clientId,
                reconnectOnly: true,
              }),
            });
            const rejoinData = await rejoinRes.json();
            if (rejoinRes.ok && rejoinData.success && rejoinData.room) {
              saveRoomSession({
                roomCode: rejoinData.room.code,
                playerToken: rejoinData.playerToken,
                playerNumber: rejoinData.playerNumber,
              });
              updateClockOffset(rejoinData.serverTime);
              setRoom(rejoinData.room);
              setPlayerToken(rejoinData.playerToken);
              setPlayerNumber(rejoinData.playerNumber);
              setBootState("joined");
              return;
            }
      }

      const isDrawGuessRoom = data.gameType === "draw-and-guess";
      if (data.playerCount >= data.maxPlayers && !isDrawGuessRoom) {
        setBootError("This room is full. Try another room.");
        setBootState("error");
        return;
      }

      if (data.status === "playing" && !isDrawGuessRoom) {
        setBootError("This match has already started.");
        setBootState("error");
        return;
      }

      if (data.status === "finished") {
        setBootError("This match has already ended.");
        setBootState("error");
        return;
      }

      setRoomSummary({
        code: data.code,
        name: data.name,
        gameType: data.gameType,
        status: data.status,
        playerCount: data.playerCount,
        maxPlayers: data.maxPlayers,
        hostName: data.hostName,
        hostAvatar: data.hostAvatar,
      });
      setBootState("invite");
    } catch {
      setBootError("Unable to reach server. Please check your connection and retry.");
      setBootState("error");
    }
  }, [initialRoom, initialToken, normalizedCode, updateClockOffset]);

  useEffect(() => {
    const id = setTimeout(() => {
      void initializeRoom();
    }, 0);
    return () => clearTimeout(id);
  }, [initializeRoom]);

  // Real-time SSE connection + fallback polling + online/offline listeners
  useEffect(() => {
    if (bootState !== "joined" || !room?.code || !playerToken) return;

    const code = room.code;
    let isDisposed = false;

    const startSSE = () => {
      if (isDisposed) return;
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const es = new EventSource(
        `/api/multiplayer/room/${code}/events?token=${encodeURIComponent(playerToken)}`
      );
      eventSourceRef.current = es;

      es.onopen = () => {
        if (!isDisposed) setConnectionState("connected");
      };

      es.onmessage = (evt) => {
        if (isDisposed) return;
        try {
          const payload = JSON.parse(evt.data);
          updateClockOffset(payload.serverTime);
          if (payload.type === "draw_event" && Array.isArray(payload.drawDeltas)) {
            if (payload.excludeSeat !== playerNumberRef.current) {
              drawDeltaListenersRef.current.forEach((cb) => cb(payload.drawDeltas));
            }
            return;
          }
          if (payload.type === "room_closed") {
            clearRoomSession(code);
            setBootError("This room was closed.");
            setBootState("error");
            es.close();
            return;
          }
          if (payload.type === "room_update" && payload.room) {
            setRoom(payload.room);
            if (payload.playerNumber) {
              setPlayerNumber(payload.playerNumber);
            } else {
              // Removed/kicked by host
              clearRoomSession(code);
              setBootError("You were removed from the room.");
              setBootState("error");
              es.close();
            }
          }
        } catch {
          // ignore malformed event
        }
      };

      es.onerror = () => {
        if (isDisposed) return;
        setConnectionState(navigator.onLine ? "reconnecting" : "offline");
      };
    };

    startSSE();

    // Backup sync poll if SSE drops or browser throttles background connections
    fallbackPollRef.current = setInterval(() => {
      if (document.hidden) return;
      if (
        !eventSourceRef.current ||
        eventSourceRef.current.readyState !== EventSource.OPEN
      ) {
        fetchRoomSnapshot(code, playerToken);
      }
    }, 2500);

    const handleOnline = () => {
      setConnectionState("syncing");
      setReconnectedBanner(true);
      setTimeout(() => setReconnectedBanner(false), 3000);
      fetchRoomSnapshot(code, playerToken);
      startSSE();
    };

    const handleOffline = () => {
      setConnectionState("offline");
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchRoomSnapshot(code, playerToken);
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isDisposed = true;
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      if (fallbackPollRef.current) {
        clearInterval(fallbackPollRef.current);
        fallbackPollRef.current = null;
      }
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [bootState, room?.code, playerToken, fetchRoomSnapshot, updateClockOffset]);

  // Join via Invitation Screen
  const handleInviteJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (joinInFlightRef.current || isJoining) return;

    const finalName = joinName.trim();
    if (!finalName) {
      setJoinError("Please enter your nickname to join.");
      return;
    }

    joinInFlightRef.current = true;
    setIsJoining(true);
    setJoinError("");
    sound.playClick();
    savePlayerName(finalName);
    saveAvatar(joinAvatar);

    try {
      const res = await fetch("/api/multiplayer/room/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: normalizedCode,
          playerName: finalName,
          avatar: joinAvatar,
          clientId: getClientId(),
          spectator: joinSpectator,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.room) {
        setJoinError(data.error || "Could not join room.");
        sound.playError();
        return;
      }

      saveRoomSession({
        roomCode: data.room.code,
        playerToken: data.playerToken,
        playerNumber: data.playerNumber || 2,
      });
      updateClockOffset(data.serverTime);
      setRoom(data.room);
      setPlayerToken(data.playerToken);
      setPlayerNumber(data.playerNumber || 2);
      setBootState("joined");
      sound.playSuccess();
    } catch {
      setJoinError("Network error while joining. Please retry.");
      sound.playError();
    } finally {
      joinInFlightRef.current = false;
      setIsJoining(false);
    }
  };

  // Authoritative Action Dispatch (returns privateFeedback when available)
  const handleDrawAction = useCallback(
    async (action: string, payload?: RoomActionPayload) => {
      if (!room?.code || !playerToken) return;
      setIsSubmitting(true);
      setActionError("");
      try {
        const res = await fetch(`/api/multiplayer/room/${room.code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerToken,
            action,
            payload,
          }),
        });
        const data = await res.json();
        if (data.success) {
          updateClockOffset(data.serverTime);
          if (data.room) setRoom(data.room);
          return { privateFeedback: data.privateFeedback };
        } else if (data.error) {
          if (data.privateFeedback) {
            return { privateFeedback: data.privateFeedback };
          }
          setActionError(data.error);
          setTimeout(() => setActionError(""), 3500);
        }
      } catch {
        setActionError("Connection error sending move. Retrying sync…");
        setTimeout(() => setActionError(""), 3500);
      } finally {
        setIsSubmitting(false);
      }
    },
    [room, playerToken, updateClockOffset]
  );

  const handleAction = useCallback(
    async (action: string, payload?: RoomActionPayload) => {
      await handleDrawAction(action, payload);
    },
    [handleDrawAction]
  );

  // Non-blocking high-frequency stroke emitter (zero React state toggles)
  const handleSilentDrawCommands = useCallback(
    async (turnId: number, commands: DrawWireDelta[]) => {
      const code = room?.code;
      if (!code || !playerToken || commands.length === 0) return;
      try {
        await fetch(`/api/multiplayer/room/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerToken,
            action: "draw_commands",
            payload: { turnId, commands },
          }),
        });
      } catch {}
    },
    [room, playerToken]
  );

  // Play join notification sound in waiting lobby when new players enter
  useEffect(() => {
    if (!room || room.status !== "waiting") return;
    if (room.players.length > prevWaitingPlayersRef.current) {
      sound.playJoin();
    }
    prevWaitingPlayersRef.current = room.players.length;
  }, [room]);

  // Clean Leave Room
  const handleLeave = async () => {
    sound.playClick();
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (room?.code && playerToken) {
      clearRoomSession(room.code);
      try {
        await fetch(`/api/multiplayer/room/${room.code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerToken, action: "leave_room" }),
        });
      } catch {
        // Best-effort leave notification
      }
    }
    if (onExitToLobby) {
      onExitToLobby();
    } else {
      router.push("/multiplayer");
    }
  };

  if (bootState === "loading") {
    return (
      <LoadingScreen
        title={`Connecting to Room #${normalizedCode}…`}
        subtitle="Checking room availability and restoring your seat."
      />
    );
  }

  if (bootState === "error") {
    return (
      <LoadingScreen
        title="Unable to Enter Room"
        error={bootError}
        onRetry={initializeRoom}
        showHome
      />
    );
  }

  // Invitation Landing Card (Direct /room/[code] or /multiplayer/join/[code] entry)
  if (bootState === "invite" && roomSummary) {
    const inviteGame = getMultiplayerGame(roomSummary.gameType);
    return (
      <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center p-4 bg-[#0B0D12]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md rounded-[24px] bg-[#171A22] border border-[#2B303B] overflow-hidden shadow-2xl"
        >
          {/* Game Artwork Banner */}
          <div className="relative h-32 w-full bg-[#1D212B] overflow-hidden">
            <GameThumbnail src={inviteGame.thumbnail} alt={inviteGame.title} priority />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171A22] via-[#171A22]/45 to-transparent" />
            <div className="absolute top-3 left-4 right-4 flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#0B0D12]/80 border border-[#2B303B] text-[#BEF43E] text-xs font-semibold">
                Room Invite
              </span>
              <span className="font-mono text-xs font-bold text-[#BEF43E] bg-[#0B0D12]/85 border border-[#2B303B] px-2.5 py-1 rounded-lg">
                #{roomSummary.code}
              </span>
            </div>
          </div>

          <div className="p-6 pt-3 space-y-5">
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#0B0D12] border border-[#2B303B]">
              <PlayerAvatar
                avatarId={roomSummary.hostAvatar || "fox"}
                name={roomSummary.hostName}
                size="md"
                isHost
              />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-lg font-bold text-white truncate">
                  {GAME_TITLES[roomSummary.gameType]}
                </h1>
                <p className="text-xs text-[#A1A1AA] truncate">
                  Hosted by <strong className="text-white">{roomSummary.hostName}</strong> •{" "}
                  {roomSummary.playerCount}/{roomSummary.maxPlayers} players
                </p>
              </div>
            </div>

            <form onSubmit={handleInviteJoin} className="space-y-4">
              {/* Avatar selection */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-3 rounded-2xl border border-[#2B303B] bg-[#0B0D12]/80 p-3">
                  <PlayerAvatar
                    avatarId={joinAvatar}
                    name={joinName || "Player"}
                    size={64}
                    isCurrentTurn
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-bold text-[#BEF43E] uppercase tracking-wider">
                      Your Character
                    </span>
                    <span className="block text-xs text-[#A1A1AA]">
                      Pick any animated SVG character before joining
                    </span>
                  </div>
                </div>

                <AvatarSelector
                  selectedId={joinAvatar}
                  onSelect={(nextId) => {
                    sound.playClick();
                    setJoinAvatar(nextId);
                  }}
                  onRandomize={() => {
                    sound.playClick();
                    setJoinAvatar(getRandomAvatarId(joinAvatar));
                  }}
                  compact
                  showCategoryFilter={false}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="invite-nickname" className="block text-xs font-semibold text-[#A1A1AA]">
                    Your nickname
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setJoinName(getRandomNickname(joinName));
                      if (joinError) setJoinError("");
                    }}
                    className="text-[11px] font-semibold text-[#BEF43E] hover:underline"
                  >
                    Random Name
                  </button>
                </div>
                <input
                  id="invite-nickname"
                  type="text"
                  autoFocus={!joinName}
                  required
                  maxLength={MAX_PLAYER_NAME_LENGTH}
                  value={joinName}
                  onChange={(e) => {
                    setJoinName(e.target.value);
                    if (joinError) setJoinError("");
                  }}
                  placeholder="Enter your player name..."
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#0B0D12] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-sm font-semibold text-white"
                />
              </div>

              {roomSummary.gameType === "draw-and-guess" && (
                <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B0D12] border border-[#2B303B] text-xs font-semibold text-[#A1A1AA] cursor-pointer">
                  <span>Join as Spectator (watch &amp; chat)</span>
                  <input
                    type="checkbox"
                    checked={joinSpectator}
                    onChange={(e) => setJoinSpectator(e.target.checked)}
                    className="w-4 h-4 accent-[#BEF43E]"
                  />
                </label>
              )}

              {joinError && (
                <p className="text-xs text-[#F87171] font-medium text-center" role="alert">
                  {joinError}
                </p>
              )}

              <GameButton
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isJoining}
              >
                {isJoining ? "Joining Room…" : "Join Game"}
              </GameButton>
            </form>

            <div className="text-center">
              <Link
                href="/multiplayer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white"
              >
                <Home className="w-3.5 h-3.5" />
                Back to Multiplayer
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!room) return null;

  const me = room.players.find((p) => p.playerNumber === playerNumber);
  const opponent = room.players.find((p) => p.playerNumber !== playerNumber);
  const isHost = me?.role === "host";
  const p1 = room.players.find((p) => p.playerNumber === 1);

  // =========================================================================
  // LOBBY VIEW (room.status === "waiting")
  // =========================================================================
  if (room.status === "waiting") {
    const lobbyGame = getMultiplayerGame(room.gameType);
    const guest = room.players.find((p) => p.role !== "host" && p.ready === false);
    const canStart = room.players.length >= 2 && (!guest || guest.ready !== false);

    let startBlockerMsg = "";
    if (room.players.length < 2) {
      startBlockerMsg = "Waiting for one more player.";
    } else if (guest && guest.ready === false) {
      startBlockerMsg = isHost
        ? `${guest.name} is getting ready.`
        : "Tap Ready when you're set to play.";
    } else if (!isHost) {
      startBlockerMsg = "Waiting for the host to start.";
    }

    return (
      <div className="min-h-[calc(100dvh-4rem)] w-full px-3 sm:px-6 py-4 sm:py-6 flex flex-col items-center justify-center bg-[#0B0D12]">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="w-full max-w-2xl rounded-[24px] bg-[#171A22] border border-[#2B303B] overflow-hidden shadow-2xl"
        >
          {/* Game Artwork Banner */}
          <div className="relative h-32 sm:h-36 w-full bg-[#1D212B] overflow-hidden">
            <GameThumbnail src={lobbyGame.thumbnail} alt={lobbyGame.title} priority />
            <div className="absolute inset-0 bg-gradient-to-t from-[#171A22] via-[#171A22]/55 to-transparent" />

            <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#0B0D12]/80 border border-[#2B303B] text-xs font-semibold text-[#BEF43E]">
                {GAME_TITLES[room.gameType]}
              </span>
              <ConnectionStatus
                state={connectionState}
                onRetry={() => fetchRoomSnapshot(room.code, playerToken)}
              />
            </div>

            <div className="absolute bottom-3 left-4 sm:left-6 right-4 sm:right-6 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  {room.name || `${p1?.name || "Host"}'s Room`}
                </h1>
                <p className="text-xs text-[#A1A1AA]">
                  Share the room code or link to challenge a friend.
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-[#BEF43E] bg-[#0B0D12]/85 border border-[#2B303B] px-2.5 py-1 rounded-lg shrink-0">
                {room.players.length}/{room.maxPlayers}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {reconnectedBanner && (
              <div className="px-3.5 py-2 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#22C55E] text-xs font-semibold text-center">
                You&apos;re back online!
              </div>
            )}

            {actionError && (
              <div className="px-3.5 py-2 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs font-semibold text-center">
                {actionError}
              </div>
            )}

            {/* Player Versus / Lobby Roster */}
            <PlayerVersus
              players={room.players}
              maxPlayers={room.maxPlayers}
              myToken={"seat-" + playerNumber}
              isHost={isHost}
              onKick={(playerId) => void handleAction("kick_player", { playerId })}
              onMute={(num) => void handleAction("mute_player", { playerNumber: num })}
              onTransferHost={(num) =>
                void handleAction("transfer_host", { playerNumber: num })
              }
              onEditMyAvatar={() => setSettingsOpen(true)}
            />

            {/* Room Code & Invite Card */}
            <InviteFriends roomCode={room.code} gameTitle={GAME_TITLES[room.gameType]} />

            {/* Collapsible Room Settings */}
            <RoomSettings
              room={room}
              isHost={isHost}
              onUpdateSettings={(payload) => handleAction("update_settings", payload)}
            />

            {/* Status Message & Primary Controls */}
            <div className="space-y-3 pt-1">
              {startBlockerMsg && (
                <p className="text-xs font-medium text-center text-[#A1A1AA]">
                  {startBlockerMsg}
                </p>
              )}

              {isHost ? (
                <GameButton
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={!canStart}
                  loading={isSubmitting}
                  onClick={() => {
                    sound.playClick();
                    handleAction("start_game");
                  }}
                  icon={<Play className="w-4 h-4 fill-current" />}
                >
                  Start Game
                </GameButton>
              ) : (
                <GameButton
                  variant={me?.ready ? "surface" : "primary"}
                  size="lg"
                  fullWidth
                  loading={isSubmitting}
                  onClick={() => {
                    sound.playClick();
                    handleAction("toggle_ready");
                  }}
                  icon={<Check className="w-4 h-4" />}
                >
                  {me?.ready ? "Ready! (Tap to Unready)" : "Ready Up"}
                </GameButton>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1D212B] transition-colors cursor-pointer"
                >
                  Change Avatar / Nickname
                </button>

                {room.gameType === "draw-and-guess" && !isHost && (
                  <button
                    type="button"
                    onClick={() => void handleAction("toggle_spectator")}
                    className="min-h-[44px] px-3 rounded-xl text-xs font-semibold bg-[#1D212B] border border-[#2B303B] text-[#818CF8] hover:text-white transition-colors cursor-pointer"
                  >
                    {me?.spectator ? "Switch to Player" : "Spectate Instead"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLeave}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/12 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Leave Room</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        <TemporaryGameChat
          messages={room.messages}
          players={room.players}
          playerNumber={playerNumber}
          playerName={me?.name || "You"}
          opponentName={opponent?.name || "Waiting"}
          onSendMessage={(text) => handleAction("send_chat", { text })}
        />

        <SettingsDialog
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onProfileChange={(name, avatar) =>
            handleAction("update_profile", { name, avatar })
          }
        />
      </div>
    );
  }

  // =========================================================================
  if (room.drawGuess) {
    return (
      <DrawGuessGame
        room={room}
        seat={playerNumber}
        offset={serverClockOffsetMs}
        busy={isSubmitting}
        connectionState={connectionState}
        subscribeDrawDeltas={subscribeDrawDeltas}
        onAction={handleDrawAction}
        onSilentCommands={handleSilentDrawCommands}
        onLeave={handleLeave}
      />
    );
  }
  if(room.trivia)return <OnlineTrivia room={room} seat={playerNumber} offset={serverClockOffsetMs} busy={isSubmitting} onAction={handleAction} onLeave={handleLeave} error={actionError}/>;
  if(room.party)return <OnlinePartyStage room={room} seat={playerNumber} offset={serverClockOffsetMs} busy={isSubmitting} onAction={handleAction} onLeave={handleLeave} error={actionError}/>;
  if(room.arena)return <OnlineArenaStage room={room} seat={playerNumber} offset={serverClockOffsetMs} busy={isSubmitting} onAction={handleAction} onLeave={handleLeave} error={actionError}/>;
  if(room.exactMatch&&(playerNumber===1||playerNumber===2))return <OnlineExactMatch room={room} seat={playerNumber} busy={isSubmitting} onAction={handleAction} onLeave={handleLeave} error={actionError}/>;
  if(playerNumber!==1&&playerNumber!==2)return null;
  // LIVE GAMEPLAY VIEW (room.status === "playing" | "finished")
  // =========================================================================
  let p1Score = room.scores.p1;
  let p2Score = room.scores.p2;
  let currentTurn: 1 | 2 = 1;

  if (room.dotsAndBoxes) {
    p1Score = room.dotsAndBoxes.p1Score;
    p2Score = room.dotsAndBoxes.p2Score;
    currentTurn = room.dotsAndBoxes.currentTurn;
  } else if (room.connectFour) {
    currentTurn = room.connectFour.currentTurn;
  } else if (room.nineMensMorris) {
    currentTurn = room.nineMensMorris.currentTurn;
  } else if (room.memoryDuel) {
    p1Score = room.memoryDuel.p1Score;
    p2Score = room.memoryDuel.p2Score;
    currentTurn = room.memoryDuel.currentTurn;
  } else if (room.ticTacToe) {
    currentTurn = room.ticTacToe.currentTurn;
  } else if (room.numberGuess) {
    currentTurn = room.numberGuess.currentTurn;
  }

  return (
    <div className="min-h-[100dvh] w-full max-w-none mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-18 sm:pb-4 flex flex-col gap-3 select-none">
      {room.status === "playing" && (
        <GameCountdown
          startTimestamp={room.turnStartedAt}
          serverClockOffsetMs={serverClockOffsetMs}
          compact={room.gameType === "reaction-duel"}
        />
      )}
      {/* Offline / Reconnection Notices */}
      {connectionState === "offline" && (
        <div className="px-4 py-2.5 rounded-xl bg-[#F87171]/15 border border-[#F87171]/40 text-[#F87171] text-xs font-semibold flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4" />
          <span>Connection lost. Reconnecting…</span>
        </div>
      )}

      {reconnectedBanner && (
        <div className="px-4 py-2 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#22C55E] text-xs font-semibold text-center">
          You&apos;re back online!
        </div>
      )}

      {actionError && (
        <div className="px-4 py-2 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs font-semibold text-center">
          {actionError}
        </div>
      )}

      {/* Top Gameplay HUD */}
      <GameHUD
        room={room}
        playerNumber={playerNumber}
        currentTurn={currentTurn}
        connectionState={connectionState}
        serverClockOffsetMs={serverClockOffsetMs}
        onRetryConnection={() => fetchRoomSnapshot(room.code, playerToken)}
        onOpenSettings={() => setSettingsOpen(true)}
        onLeave={handleLeave}
      />

      {/* Compact Player Scoreboard */}
      <ScoreBoard
        room={room}
        playerNumber={playerNumber}
        currentTurn={currentTurn}
        p1Score={p1Score}
        p2Score={p2Score}
      />

      {/* Central Gameplay Area */}
      <div className="flex-1 flex flex-col items-center justify-center w-full min-h-0">
        {room.gameType === "dots-and-boxes" && (
          <OnlineDotsAndBoxes
            room={room}
            playerNumber={playerNumber}
            onAction={handleAction}
            isSubmitting={isSubmitting}
          />
        )}
        {room.gameType === "nine-mens-morris" && (
          <OnlineNineMensMorris
            room={room}
            playerNumber={playerNumber}
            onAction={handleAction}
            isSubmitting={isSubmitting}
          />
        )}
        {room.gameType === "connect-4" && (
          <OnlineConnectFour
            room={room}
            playerNumber={playerNumber}
            onAction={handleAction}
            isSubmitting={isSubmitting}
          />
        )}
        {room.gameType === "memory-duel" && (
          <OnlineMemoryDuel
            room={room}
            playerNumber={playerNumber}
            onAction={handleAction}
            isSubmitting={isSubmitting}
            serverClockOffsetMs={serverClockOffsetMs}
          />
        )}
        {room.gameType === "tic-tac-toe" && (
          <OnlineTicTacToe
            room={room}
            playerNumber={playerNumber}
            onAction={handleAction}
            isSubmitting={isSubmitting}
          />
        )}
        {room.rps && <OnlineRps room={room} playerNumber={playerNumber} onAction={handleAction} offset={serverClockOffsetMs} busy={isSubmitting} />}
        {room.gameType === "reaction-duel" && (
          <OnlineReactionDuel
            room={room}
            playerNumber={playerNumber}
            onAction={handleAction}
            isSubmitting={isSubmitting}
          />
        )}
        {room.gameType === "number-guess" && (
          <OnlineNumberGuess
            room={room}
            playerNumber={playerNumber}
            onAction={handleAction}
            isSubmitting={isSubmitting}
          />
        )}
      </div>

      {/* Results & Rematch Modal */}
      <GameOverDialog
        room={room}
        playerNumber={playerNumber}
        onRematch={() => handleAction("rematch")}
        onReturnToLobby={() => handleAction("return_to_lobby")}
        onLeave={handleLeave}
        isSubmitting={isSubmitting}
      />

      {/* Ephemeral Match Chat */}
      <TemporaryGameChat
        messages={room.messages}
        players={room.players}
        playerNumber={playerNumber}
        playerName={me?.name || "You"}
        opponentName={opponent?.name || "Opponent"}
        onSendMessage={(text) => handleAction("send_chat", { text })}
      />

      <SettingsDialog
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onProfileChange={(name, avatar) =>
          handleAction("update_profile", { name, avatar })
        }
      />
    </div>
  );
}
