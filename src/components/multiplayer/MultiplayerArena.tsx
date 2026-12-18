"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import {
  MULTIPLAYER_GAMES,
  MultiplayerGameMeta,
  getDynamicCategories,
} from "@/lib/multiplayerGames";
import { MultiplayerGameType } from "@/lib/multiplayerShared";
import {
  extractRoomCodeClient,
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  savePlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";
import { sound } from "@/lib/audio";
import { MultiplayerPageHeader } from "./MultiplayerPageHeader";
import { GameCategoryFilter, MultiplayerSortOption } from "./GameCategoryFilter";
import { MultiplayerGameGrid } from "./MultiplayerGameGrid";
import { GameModeDialog } from "./GameModeDialog";
import { MatchmakingDialog } from "./MatchmakingDialog";
import { JoinRoomDialog } from "./JoinRoomDialog";
import { CreateRoomDialog } from "./CreateRoomDialog";
import { LiveRooms } from "./LiveRooms";
import { PlayerSetup } from "./PlayerSetup";
import { PublicRoomSummary } from "./LiveRoomCard";

interface ArenaStats {
  onlinePlayers: number;
  waitingRooms: number;
  activeMatches: number;
  openRoomsByGame: Partial<Record<MultiplayerGameType, number>>;
}

export function MultiplayerArena() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<MultiplayerSortOption>("popular");

  // Selected game stays intact while transitioning across dialogs
  const [activeGame, setActiveGame] = useState<MultiplayerGameMeta | null>(() => {
    const gameParam = searchParams.get("game");
    return gameParam ? MULTIPLAYER_GAMES.find((g) => g.id === gameParam) || null : null;
  });
  const [matchmakingGame, setMatchmakingGame] = useState<MultiplayerGameMeta | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDefaultGame, setCreateDefaultGame] = useState<MultiplayerGameType>("dots-and-boxes");

  const [creatingFriendsRoom, setCreatingFriendsRoom] = useState(false);
  const [modeDialogError, setModeDialogError] = useState("");
  const [joiningRoomCode, setJoiningRoomCode] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState("");

  const [openRooms, setOpenRooms] = useState<PublicRoomSummary[]>([]);
  const [stats, setStats] = useState<ArenaStats>({
    onlinePlayers: 0,
    waitingRooms: 0,
    activeMatches: 0,
    openRoomsByGame: {},
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const friendsCreateInFlight = useRef(false);

  // Handle optional ?room= redirect query parameter
  useEffect(() => {
    const roomParam = searchParams.get("room");
    if (roomParam) {
      const clean = extractRoomCodeClient(roomParam);
      if (clean) {
        router.replace(`/room/${clean}`);
      }
    }
  }, [searchParams, router]);

  // "/" keyboard shortcut focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/") {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const fetchLiveArena = useCallback(async () => {
    try {
      const res = await fetch("/api/multiplayer/room?mode=open", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.rooms)) setOpenRooms(data.rooms);
        if (data.stats) setStats(data.stats);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const syncNow = async () => {
      try {
        const res = await fetch("/api/multiplayer/room?mode=open", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled || !data.success) return;
        if (Array.isArray(data.rooms)) setOpenRooms(data.rooms);
        if (data.stats) setStats(data.stats);
      } catch {}
    };
    const boot = setTimeout(() => {
      void syncNow();
    }, 0);
    pollRef.current = setInterval(() => void syncNow(), 2500);
    const onFocus = () => void syncNow();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      clearTimeout(boot);
      if (pollRef.current) clearInterval(pollRef.current);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const categories = useMemo(() => getDynamicCategories(MULTIPLAYER_GAMES), []);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = MULTIPLAYER_GAMES.filter((g) => {
      if (selectedCategory !== "ALL" && selectedCategory !== "1V1" && g.category !== selectedCategory) {
        return false;
      }
      if (selectedCategory === "1V1" && g.players !== 2) {
        return false;
      }
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.shortDescription.toLowerCase().includes(q) &&
        !g.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "fastest") return a.durationMinutes - b.durationMinutes;
      if (sortBy === "az") return a.title.localeCompare(b.title);
      return a.popularityRank - b.popularityRank;
    });
  }, [selectedCategory, search, sortBy]);

  // One-click private room creation from GameModeDialog ("Play with Friends")
  const createPrivateRoomForGame = useCallback(
    async (game: MultiplayerGameMeta) => {
      if (friendsCreateInFlight.current) return;
      friendsCreateInFlight.current = true;
      setCreatingFriendsRoom(true);
      setModeDialogError("");

      const hostName = getSavedPlayerName() || "Player 1";
      savePlayerName(hostName);

      try {
        const res = await fetch("/api/multiplayer/room", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: game.id,
            playerName: hostName,
            avatar: getSavedAvatar(),
            clientId: getClientId(),
            customOptions: { isPublic: false, lobbyMode: true },
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success || !data.room) {
          setModeDialogError(data.error || "Could not create private room.");
          sound.playError();
          return;
        }

        saveRoomSession({
          roomCode: data.room.code,
          playerToken: data.playerToken,
          playerNumber: 1,
        });
        sound.playSuccess();
        setActiveGame(null);
        router.push(`/room/${data.room.code}`);
      } catch {
        setModeDialogError("Connection error creating room. Try again.");
        sound.playError();
      } finally {
        friendsCreateInFlight.current = false;
        setCreatingFriendsRoom(false);
      }
    },
    [router]
  );

  // Direct one-click join on a Live Room card
  const handleJoinPublicRoom = async (roomCode: string) => {
    if (joiningRoomCode) return;
    setJoiningRoomCode(roomCode);
    setBannerError("");

    const playerName = getSavedPlayerName() || "Player 2";
    savePlayerName(playerName);

    try {
      const res = await fetch("/api/multiplayer/room/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode,
          playerName,
          avatar: getSavedAvatar(),
          clientId: getClientId(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.room) {
        setBannerError(data.error || "Could not join room. It may have filled up.");
        fetchLiveArena();
        sound.playError();
        return;
      }

      saveRoomSession({
        roomCode: data.room.code,
        playerToken: data.playerToken,
        playerNumber: data.playerNumber || 2,
      });
      sound.playSuccess();
      router.push(`/room/${data.room.code}`);
    } catch {
      setBannerError("Connection error joining room.");
      sound.playError();
    } finally {
      setJoiningRoomCode(null);
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* 1. Compact Header with Join Room & Create Room */}
      <MultiplayerPageHeader
        onlinePlayers={stats.onlinePlayers}
        onOpenJoin={() => setJoinOpen(true)}
        onOpenCreate={() => {
          setCreateDefaultGame("dots-and-boxes");
          setCreateOpen(true);
        }}
      />

      {/* 1b. Pre-Game Animated Character & Name Setup */}
      <PlayerSetup
        compact
        onCreateRoom={() => {
          setCreateDefaultGame(filteredGames[0]?.id || "dots-and-boxes");
          setCreateOpen(true);
        }}
        onJoinRoom={() => setJoinOpen(true)}
        onQuickMatch={() => {
          setMatchmakingGame(filteredGames[0] || MULTIPLAYER_GAMES[0]);
        }}
      />

      {bannerError && (
        <div
          className="px-4 py-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs sm:text-sm font-medium flex items-center justify-between gap-3"
          role="alert"
        >
          <span>{bannerError}</span>
          <button
            type="button"
            onClick={() => setBannerError("")}
            className="text-xs underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Dynamic Category Pills + Search & Sort Toolbar */}
      <GameCategoryFilter
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        search={search}
        onSearchChange={setSearch}
        sortBy={sortBy}
        onSortChange={setSortBy}
        searchInputRef={searchInputRef}
      />

      {/* 3. Responsive Multiplayer Game Card Grid */}
      {filteredGames.length === 0 ? (
        <div className="rounded-2xl bg-[#171A22] border border-[#2B303B] py-12 px-6 text-center space-y-3">
          <p className="font-display text-lg font-bold text-white">No games match your search</p>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Try clearing your filter or searching a different duel.
          </p>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSelectedCategory("ALL");
              setSearch("");
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset filters</span>
          </button>
        </div>
      ) : (
        <MultiplayerGameGrid
          games={filteredGames}
          openRoomsByGame={stats.openRoomsByGame}
          onSelectGame={(game) => {
            setModeDialogError("");
            setActiveGame(game);
          }}
        />
      )}

      {/* 4. Live Public Rooms Section */}
      <LiveRooms
        rooms={openRooms}
        joiningCode={joiningRoomCode}
        onJoinRoom={handleJoinPublicRoom}
        onRefresh={fetchLiveArena}
        onCreateRoom={() => {
          setCreateDefaultGame(filteredGames[0]?.id || "dots-and-boxes");
          setCreateOpen(true);
        }}
        onQuickMatch={() => {
          setMatchmakingGame(filteredGames[0] || MULTIPLAYER_GAMES[0]);
        }}
      />

      {/* Dialogs */}
      <GameModeDialog
        game={activeGame}
        onClose={() => {
          setActiveGame(null);
          setModeDialogError("");
        }}
        creatingFriendsRoom={creatingFriendsRoom}
        error={modeDialogError}
        onQuickMatch={(game) => {
          setActiveGame(null);
          setMatchmakingGame(game);
        }}
        onPlayWithFriends={(game) => {
          createPrivateRoomForGame(game);
        }}
        onJoinRoom={() => {
          setActiveGame(null);
          setJoinOpen(true);
        }}
        onPracticeAI={(game) => {
          if (!game.soloSlug) return;
          setActiveGame(null);
          router.push(`/play/${game.soloSlug}`);
        }}
      />

      <MatchmakingDialog
        game={matchmakingGame}
        onClose={() => setMatchmakingGame(null)}
        onCreatePrivateRoom={(game) => createPrivateRoomForGame(game)}
      />

      <JoinRoomDialog isOpen={joinOpen} onClose={() => setJoinOpen(false)} />

      <CreateRoomDialog
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultGameType={createDefaultGame}
      />
    </div>
  );
}
