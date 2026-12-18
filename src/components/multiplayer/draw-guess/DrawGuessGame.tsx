"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { DrawTool, DrawWireDelta } from "@/lib/games/drawGuessEngine";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { celebrateConfetti } from "@/lib/clientGameUtils";
import { sound } from "@/lib/audio";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import type { ConnectionState } from "../ConnectionStatus";
import { DoodleBackdrop } from "./DoodleBackdrop";
import { DrawGuessHeader } from "./DrawGuessHeader";
import { PlayerScoreboard } from "./PlayerScoreboard";
import { WordHint } from "./WordHint";
import { WordSelection } from "./WordSelection";
import { DrawingCanvas, type DrawingCanvasHandle } from "./DrawingCanvas";
import { DrawingToolbar } from "./DrawingToolbar";
import { LiveChat } from "./LiveChat";
import { TurnResultOverlay, WinnerPodiumModal } from "./TurnAndFinalOverlays";

interface DrawGuessGameProps {
  room: MultiplayerRoom;
  seat: number;
  offset: number;
  busy: boolean;
  connectionState: ConnectionState;
  subscribeDrawDeltas: (cb: (deltas: DrawWireDelta[]) => void) => () => void;
  onAction: (
    action: string,
    payload?: RoomActionPayload
  ) => Promise<{ privateFeedback?: { kind: "close" | "spoiler"; message: string } } | void>;
  onSilentCommands: (turnId: number, commands: DrawWireDelta[]) => Promise<void>;
  onLeave: () => void;
}

interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  xPct: number;
}

export function DrawGuessGame({
  room,
  seat,
  offset,
  busy,
  connectionState,
  subscribeDrawDeltas,
  onAction,
  onSilentCommands,
  onLeave,
}: DrawGuessGameProps) {
  const s = room.drawGuess!;
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasHandleRef = useRef<DrawingCanvasHandle>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [chatSoundMuted, setChatSoundMuted] = useState(() => sound.getChatVolume() === 0);
  const [fullscreen, setFullscreen] = useState(false);

  const [tool, setTool] = useState<DrawTool>("brush");
  const [color, setColor] = useState("#090B10");
  const [size, setSize] = useState(8);

  const [mobileScoresOpen, setMobileScoresOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [lastReadFeedLen, setLastReadFeedLen] = useState(0);

  const [masterVol, setMasterVol] = useState(() => sound.getVolume());
  const [sfxVol, setSfxVol] = useState(() => sound.getSfxVolume());
  const [chatVol, setChatVol] = useState(() => sound.getChatVolume());

  const [privateNotice, setPrivateNotice] = useState<{
    kind: "close" | "spoiler";
    message: string;
  } | null>(null);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [reactionCooldown, setReactionCooldown] = useState(false);

  const me = room.players.find((p) => p.playerNumber === seat);
  const isHost = me?.role === "host";
  const isSpectator = Boolean(me?.spectator || s.spectators.includes(seat));
  const isDrawer = s.drawerSeat === seat && !isSpectator;
  const canDraw = isDrawer && s.phase === "drawing";
  const hasSolved = s.solvedSeats.includes(seat);
  const drawerName =
    room.players.find((p) => p.playerNumber === s.drawerSeat)?.name || "Artist";

  // Synchronized countdown ticker (200ms resolution, zero excessive renders)
  useEffect(() => {
    if (s.phase === "done") return;
    const id = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(id);
  }, [s.phase]);

  // Sound state subscriptions & audio/victory cues
  useEffect(() => sound.subscribe(setMuted), []);

  const prevPhaseRef = useRef(s.phase);
  const prevTurnIdRef = useRef(s.turnId);
  const prevFeedLenRef = useRef(s.feed.length);
  const prevSolvedCountRef = useRef(s.solvedSeats.length);
  const lastTickSecRef = useRef(-1);

  const now = nowMs + offset;
  const secondsLeft = Math.max(0, (s.until - now) / 1000);

  useEffect(() => {
    const ceilSec = Math.ceil(secondsLeft);
    if (s.phase === "drawing" && ceilSec > 0 && ceilSec <= 5 && ceilSec !== lastTickSecRef.current) {
      lastTickSecRef.current = ceilSec;
      sound.playTick(true);
    }
  }, [secondsLeft, s.phase]);

  useEffect(() => {
    if (prevPhaseRef.current !== s.phase || prevTurnIdRef.current !== s.turnId) {
      if (s.phase === "choosing") {
        if (isDrawer) sound.playTurnChime();
      } else if (s.phase === "drawing") {
        sound.playTurnChime();
      } else if (s.phase === "turn_result") {
        sound.playSuccess();
      } else if (s.phase === "done") {
        sound.playWin();
        void celebrateConfetti({ particleCount: 55, spread: 70 });
      }
      prevPhaseRef.current = s.phase;
      prevTurnIdRef.current = s.turnId;
      lastTickSecRef.current = -1;
    }
  }, [s.phase, s.turnId, isDrawer]);

  useEffect(() => {
    if (s.solvedSeats.length > prevSolvedCountRef.current) {
      sound.playCorrect();
    }
    prevSolvedCountRef.current = s.solvedSeats.length;
  }, [s.solvedSeats.length]);

  useEffect(() => {
    if (s.feed.length > prevFeedLenRef.current) {
      const latest = s.feed[s.feed.length - 1];
      if (latest?.kind === "join") sound.playJoin();
      else if (latest?.kind === "leave") sound.playLeave();
      else if (latest?.kind === "chat" && latest.seat !== seat) sound.playMessage();
    }
    prevFeedLenRef.current = s.feed.length;
  }, [s.feed, seat]);

  const unreadChat = mobileChatOpen
    ? 0
    : s.feed.slice(lastReadFeedLen).filter((m) => m.seat !== seat).length;

  // Listen to SSE reaction events directly
  const pushReaction = useCallback((rx: FloatingReaction) => {
    setFloatingReactions((prev) => [...prev.slice(-6), rx]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((item) => item.id !== rx.id));
    }, 2200);
  }, []);

  const wrappedSubscribeDeltas = useCallback(
    (cb: (deltas: DrawWireDelta[]) => void) => {
      return subscribeDrawDeltas((deltas) => {
        const drawOnly: DrawWireDelta[] = [];
        for (const d of deltas) {
          if (d.type === "reaction") {
            sound.playReaction();
            pushReaction({
              id: d.id,
              emoji: d.emoji,
              senderName: d.senderName,
              xPct: 50,
            });
          } else {
            drawOnly.push(d);
          }
        }
        if (drawOnly.length > 0) cb(drawOnly);
      });
    },
    [subscribeDrawDeltas, pushReaction]
  );

  // Keyboard shortcuts for active drawer (automatically ignored inside text inputs)
  useEffect(() => {
    if (!canDraw) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        target?.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) canvasHandleRef.current?.emitLocalRedo();
        else canvasHandleRef.current?.emitLocalUndo();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "b") setTool("brush");
      else if (k === "e") setTool("eraser");
      else if (k === "f") setTool("fill");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canDraw]);

  // Fullscreen listener cleanup
  useEffect(() => {
    const syncFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFs);
    return () => {
      document.removeEventListener("fullscreenchange", syncFs);
      sound.stopAll();
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (shellRef.current) await shellRef.current.requestFullscreen();
    } catch {}
  };

  const handleSendChat = async (text: string) => {
    const res = await onAction("submit_guess_or_chat", { text });
    if (res && res.privateFeedback) {
      if (res.privateFeedback.kind === "close") sound.playNearGuess();
      else sound.playError();
      setPrivateNotice(res.privateFeedback);
      setTimeout(() => setPrivateNotice(null), 2600);
    }
  };

  const handleSendReaction = async (emoji: string) => {
    if (reactionCooldown) return;
    setReactionCooldown(true);
    setTimeout(() => setReactionCooldown(false), 1200);
    pushReaction({
      id: `local_${Date.now()}`,
      emoji,
      senderName: me?.name || "You",
      xPct: 50,
    });
    await onAction("send_reaction", { emoji });
  };

  const competitorsSorted = useMemo(() => {
    return [...room.players]
      .filter((p) => !p.spectator)
      .sort((a, b) => (s.scores[b.playerNumber] ?? 0) - (s.scores[a.playerNumber] ?? 0));
  }, [room.players, s.scores]);

  return (
    <div
      ref={shellRef}
      className="relative h-[100dvh] w-full bg-[#090B10] text-[#F5F7FA] flex flex-col overflow-hidden select-none"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <DoodleBackdrop />

      {/* 1. Compact Top Game Bar */}
      <DrawGuessHeader
        roomCode={room.code}
        round={s.round}
        maxRounds={s.maxRounds}
        turnIndex={s.turnIndex}
        totalTurns={s.totalTurns}
        playerCount={s.players.length}
        maxPlayers={room.maxPlayers}
        secondsLeft={secondsLeft}
        phase={s.phase}
        connectionState={connectionState}
        muted={muted}
        fullscreen={fullscreen}
        onToggleMute={() => {
          const next = sound.toggleMute();
          setMuted(next);
          if (!next) sound.playClick();
        }}
        onToggleFullscreen={toggleFullscreen}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onLeave={onLeave}
        onToggleMobileScores={() => setMobileScoresOpen(true)}
        onToggleMobileChat={() => {
          setMobileChatOpen(true);
          setLastReadFeedLen(s.feed.length);
        }}
        unreadChatCount={unreadChat}
      />

      {/* Mobile Compact Horizontal Player Avatar Strip */}
      <div className="relative z-10 lg:hidden px-3 pt-1.5 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
        {competitorsSorted.map((p) => {
          const active = p.playerNumber === s.drawerSeat;
          const solved = s.solvedSeats.includes(p.playerNumber);
          return (
            <button
              key={p.id || p.playerNumber}
              type="button"
              onClick={() => setMobileScoresOpen(true)}
              className={`shrink-0 px-2 py-1 rounded-xl border flex items-center gap-1.5 text-[11px] cursor-pointer ${
                active
                  ? "bg-[#B8F13B]/15 border-[#B8F13B]/55 text-[#B8F13B]"
                  : solved
                    ? "bg-[#34D399]/12 border-[#34D399]/40 text-[#34D399]"
                    : "bg-[#141821] border-[#29303D] text-[#F5F7FA]"
              }`}
            >
              <PlayerAvatar
                avatarId={p.avatar}
                name={p.name}
                size={32}
                isHost={p.role === "host"}
                isCurrentTurn={active}
                hasGuessed={solved}
                isYou={p.playerNumber === seat}
              />
              <span className="font-bold max-w-[64px] truncate">{p.name}</span>
              <span className="font-mono font-black text-[10px]">
                {s.scores[p.playerNumber] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Main Three-Column Single-Screen Grid (18% | 60% | 22% on Desktop) */}
      <main className="relative z-10 flex-1 min-h-0 p-2 sm:p-3 grid grid-cols-1 lg:grid-cols-[minmax(210px,18%)_1fr_minmax(240px,22%)] gap-2 sm:gap-3">
        {/* LEFT PANEL (18%): Live Scoreboard */}
        <div className="hidden lg:block min-h-0">
          <PlayerScoreboard
            players={room.players}
            scores={s.scores}
            drawerSeat={s.drawerSeat}
            solvedSeats={s.solvedSeats}
            mySeat={seat}
            isHost={isHost}
            canReorderLive={s.phase === "turn_result" || s.phase === "done"}
            onKick={(num) => void onAction("kick_player", { playerNumber: num })}
            onMute={(num) => void onAction("mute_player", { playerNumber: num })}
            onTransferHost={(num) => void onAction("transfer_host", { playerNumber: num })}
          />
        </div>

        {/* CENTER PANEL (60%): Word Hint + Canvas Stage + Drawing/Reaction Bar */}
        <section
          aria-label="Drawing arena"
          className="min-h-0 flex flex-col gap-2"
        >
          <WordHint
            phase={s.phase}
            isDrawer={isDrawer}
            drawerName={drawerName}
            drawerAvatarId={room.players.find((p) => p.playerNumber === s.drawerSeat)?.avatar}
            wordHint={s.wordHint}
            wordLengthLabel={s.wordLengthLabel}
            wordCategory={s.wordCategory}
            secretWord={s.secretWord}
            hasSolved={hasSolved}
            isSpectator={isSpectator}
          />

          <div className="relative flex-1 min-h-0 flex items-center justify-center">
            <DrawingCanvas
              ref={canvasHandleRef}
              turnId={s.turnId}
              canDraw={canDraw}
              tool={tool}
              color={color}
              size={size}
              serverOperations={s.operations}
              floatingReactions={floatingReactions}
              subscribeDrawDeltas={wrappedSubscribeDeltas}
              onDispatchCommands={onSilentCommands}
            />

            {/* Match Starting Countdown Overlay (3..2..1..DRAW!) */}
            {s.phase === "countdown" && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090B10]/80 backdrop-blur-xs rounded-[16px]">
                <motion.div
                  key={Math.ceil(secondsLeft)}
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center space-y-2"
                >
                  <div className="font-display text-5xl sm:text-6xl font-black text-[#B8F13B]">
                    {secondsLeft <= 0.6 ? "DRAW!" : Math.max(1, Math.ceil(secondsLeft))}
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#A5ADBD]">
                    {s.round}/{s.maxRounds} rounds · Get your brushes ready
                  </p>
                </motion.div>
              </div>
            )}

            {/* Word Selection Modal inside canvas frame */}
            {s.phase === "choosing" && (
              <WordSelection
                isDrawer={isDrawer}
                drawerName={drawerName}
                wordChoices={s.wordChoices}
                secondsLeft={secondsLeft}
                busy={busy}
                onSelectWord={(word) => void onAction("choose_word", { word })}
              />
            )}

            {/* Turn End Summary Overlay */}
            {s.phase === "turn_result" && s.lastTurnSummary && (
              <TurnResultOverlay
                summary={s.lastTurnSummary}
                players={room.players}
                secondsLeft={secondsLeft}
                operations={s.operations}
              />
            )}
          </div>

          <DrawingToolbar
            canDraw={canDraw}
            tool={tool}
            color={color}
            size={size}
            onSelectTool={setTool}
            onSelectColor={setColor}
            onSelectSize={setSize}
            onUndo={() => canvasHandleRef.current?.emitLocalUndo()}
            onRedo={() => canvasHandleRef.current?.emitLocalRedo()}
            onClear={() => canvasHandleRef.current?.emitLocalClear()}
            onReaction={(emoji) => void handleSendReaction(emoji)}
            reactionCooldown={reactionCooldown}
          />

          {/* Mobile inline guess bar when chat drawer is closed for guessers */}
          {!canDraw && (
            <div className="lg:hidden">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const inp = e.currentTarget.elements.namedItem("quickGuess") as HTMLInputElement;
                  const val = inp?.value.trim();
                  if (val) {
                    void handleSendChat(val);
                    inp.value = "";
                  }
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  name="quickGuess"
                  type="text"
                  maxLength={120}
                  disabled={Boolean(me?.muted)}
                  placeholder={hasSolved ? "Send chat message…" : "Type your guess here…"}
                  className="flex-1 h-10 px-3 rounded-xl bg-[#141821] border border-[#29303D] focus:border-[#B8F13B] focus:outline-none text-xs text-[#F5F7FA]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#B8F13B] text-[#090B10] font-display text-xs font-extrabold cursor-pointer"
                >
                  Guess
                </button>
              </form>
            </div>
          )}
        </section>

        {/* RIGHT PANEL (22%): Live Chat & Guesses */}
        <div className="hidden lg:block min-h-0">
          <LiveChat
            feed={s.feed}
            players={room.players}
            mySeat={seat}
            isDrawer={isDrawer}
            hasSolved={hasSolved}
            isMutedByHost={Boolean(me?.muted)}
            chatSoundMuted={chatSoundMuted}
            privateNotice={privateNotice}
            onToggleChatSound={() => {
              const next = chatSoundMuted ? 85 : 0;
              setChatSoundMuted(!chatSoundMuted);
              setChatVol(next);
              sound.setChatVolume(next);
            }}
            onSendMessage={(txt) => void handleSendChat(txt)}
          />
        </div>
      </main>

      {/* Mobile Scoreboard Drawer */}
      <AnimatePresence>
        {mobileScoresOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setMobileScoresOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md h-[72dvh] rounded-t-[20px] sm:rounded-[20px] bg-[#141821] border border-[#29303D] flex flex-col overflow-hidden"
            >
              <div className="p-3 border-b border-[#29303D] flex items-center justify-between">
                <span className="font-display text-sm font-bold">Leaderboard</span>
                <button
                  type="button"
                  onClick={() => setMobileScoresOpen(false)}
                  className="w-8 h-8 rounded-lg bg-[#1B202C] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0 p-2">
                <PlayerScoreboard
                  players={room.players}
                  scores={s.scores}
                  drawerSeat={s.drawerSeat}
                  solvedSeats={s.solvedSeats}
                  mySeat={seat}
                  isHost={isHost}
                  canReorderLive
                  onKick={(num) => void onAction("kick_player", { playerNumber: num })}
                  onMute={(num) => void onAction("mute_player", { playerNumber: num })}
                  onTransferHost={(num) => void onAction("transfer_host", { playerNumber: num })}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Chat Bottom Sheet */}
      <AnimatePresence>
        {mobileChatOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/70 flex items-end justify-center"
            onClick={() => setMobileChatOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full h-[74dvh] rounded-t-[20px] bg-[#141821] border-t border-[#29303D] flex flex-col overflow-hidden"
            >
              <div className="p-2 border-b border-[#29303D] flex justify-end">
                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  className="w-8 h-8 rounded-lg bg-[#1B202C] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <LiveChat
                  feed={s.feed}
                  players={room.players}
                  mySeat={seat}
                  isDrawer={isDrawer}
                  hasSolved={hasSolved}
                  isMutedByHost={Boolean(me?.muted)}
                  chatSoundMuted={chatSoundMuted}
                  privateNotice={privateNotice}
                  onToggleChatSound={() => {
                    const next = chatSoundMuted ? 85 : 0;
                    setChatSoundMuted(!chatSoundMuted);
                    setChatVol(next);
                    sound.setChatVolume(next);
                  }}
                  onSendMessage={(txt) => void handleSendChat(txt)}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Audio & Host Controls Settings Popover */}
      {settingsModalOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setSettingsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[20px] bg-[#141821] border border-[#29303D] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                Sound &amp; Match Controls
              </h2>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-[#1B202C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="flex justify-between font-semibold text-[#A5ADBD]">
                  <span>Master Volume</span>
                  <span className="font-mono text-[#B8F13B]">{masterVol}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={masterVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setMasterVol(v);
                    sound.setVolume(v);
                  }}
                  className="w-full accent-[#B8F13B]"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex justify-between font-semibold text-[#A5ADBD]">
                  <span>SFX Volume</span>
                  <span className="font-mono text-[#B8F13B]">{sfxVol}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sfxVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setSfxVol(v);
                    sound.setSfxVolume(v);
                  }}
                  className="w-full accent-[#B8F13B]"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex justify-between font-semibold text-[#A5ADBD]">
                  <span>Chat Notification Volume</span>
                  <span className="font-mono text-[#B8F13B]">{chatVol}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={chatVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setChatVol(v);
                    setChatSoundMuted(v === 0);
                    sound.setChatVolume(v);
                  }}
                  className="w-full accent-[#B8F13B]"
                />
              </label>
            </div>

            {isHost && s.phase !== "done" && (
              <div className="pt-2 border-t border-[#29303D]">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsModalOpen(false);
                    void onAction("end_game");
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-[#F87171]/15 hover:bg-[#F87171]/25 border border-[#F87171]/40 text-[#F87171] text-xs font-bold cursor-pointer"
                >
                  End Match Early (Host)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Final Match Podium */}
      {s.phase === "done" && (
        <WinnerPodiumModal
          state={s}
          players={room.players}
          isHost={isHost}
          busy={busy}
          roomCode={room.code}
          onPlayAgain={() => void onAction("rematch")}
          onReturnToLobby={() => void onAction("return_to_lobby")}
          onLeave={onLeave}
        />
      )}
    </div>
  );
}
