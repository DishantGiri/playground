"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Eraser, Eye, MapPin as MapPinIcon, Send, Volume2, VolumeX } from "lucide-react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import type { StrokeSegment } from "@/lib/games/partyEngine";
import { GamePop, ScorePulse } from "@/components/game/GameMotion";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import { PlayerScoreboard, buildScoreboardEntries } from "@/components/multiplayer/PlayerScoreboard";
import { WinnerPodium } from "@/components/multiplayer/WinnerPodium";
import { sound } from "@/lib/audio";
import { WorldMapSvg, type MapPin } from "@/components/games/WorldMapSvg";

interface Props {
  room: MultiplayerRoom;
  seat: number;
  offset: number;
  busy: boolean;
  error: string;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  onLeave: () => void;
}

const SEAT_COLORS = ["#bef43e", "#38bdf8", "#f472b6", "#fbbf24", "#a78bfa", "#34d399"];
const BRUSH_COLORS = ["#f8fafc", "#bef43e", "#38bdf8", "#fb7185", "#fbbf24", "#a78bfa"];

const GAME_LABELS: Record<string, string> = {
  "find-the-imposter": "Find the Imposter",
  "typing-race": "Typing Race",
  "word-chain": "Word Chain",
  "two-truths-and-a-lie": "Two Truths & a Lie",
  "emoji-movie-challenge": "Emoji Movie Challenge",
  "draw-and-guess": "Draw & Guess",
  "guess-the-location": "Guess the Location",
};

export function OnlinePartyStage({ room, seat, offset, busy, onAction, onLeave, error }: Props) {
  const s = room.party!;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [muted, setMuted] = useState(() => sound.isMuted());

  // Local inputs reset cleanly on round/id changes via explicit handler or key-free effectless checks
  const [textInput, setTextInput] = useState("");
  const [typingInput, setTypingInput] = useState("");
  const [ttalLines, setTtalLines] = useState<[string, string, string]>(["", "", ""]);
  const [ttalLieIdx, setTtalLieIdx] = useState<0 | 1 | 2>(0);
  const [brushColor, setBrushColor] = useState("#f8fafc");
  const [brushSize, setBrushSize] = useState(5);
  const [draftPin, setDraftPin] = useState<{ lat: number; lon: number } | null>(null);
  const [roleRevealed, setRoleRevealed] = useState(false);

  // Auto-hide secret imposter/civilian role card on focus loss to prevent shoulder peeking
  useEffect(() => {
    const hideRole = () => setRoleRevealed(false);
    const onVis = () => {
      if (document.hidden) setRoleRevealed(false);
    };
    window.addEventListener("blur", hideRole);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", hideRole);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const roundKey = `${s.id}-${s.round}`;
  const [trackedRoundKey, setTrackedRoundKey] = useState(roundKey);

  useEffect(() => sound.subscribe(setMuted), []);

  const done = s.phase === "done";
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setNowMs(Date.now()), 120);
    return () => clearInterval(id);
  }, [done]);

  // Clear local inputs cleanly when round transitions
  if (trackedRoundKey !== roundKey) {
    setTrackedRoundKey(roundKey);
    if (textInput !== "") setTextInput("");
    if (typingInput !== "") setTypingInput("");
    if (draftPin !== null) setDraftPin(null);
  }

  // Render Draw & Guess strokes onto canvas
  useEffect(() => {
    if (s.game !== "draw-and-guess") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0b101b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const seg of s.strokes ?? []) {
      ctx.strokeStyle = seg.color;
      ctx.lineWidth = seg.size;
      ctx.beginPath();
      ctx.moveTo(seg.x0, seg.y0);
      ctx.lineTo(seg.x1, seg.y1);
      ctx.stroke();
    }
  }, [s.game, s.strokes, s.round]);

  const now = nowMs + offset;
  const left = Math.max(0, (s.until - now) / 1000);
  const seatName = (n: number) =>
    n === seat ? "You" : room.players.find((p) => p.playerNumber === n)?.name || `Seat #${n}`;

  const sortedSeats = [...s.players].sort((a, b) => (s.scores[b] ?? 0) - (s.scores[a] ?? 0));

  function getCanvasCoords(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - rect.left) / rect.width) * canvas.width),
      y: Math.round(((e.clientY - rect.top) / rect.height) * canvas.height),
    };
  }

  function handleCanvasDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (s.game !== "draw-and-guess" || s.drawerSeat !== seat || s.phase !== "active") return;
    const pt = getCanvasCoords(e);
    drawingRef.current = { active: true, x: pt.x, y: pt.y };
  }

  function handleCanvasMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current.active) return;
    const pt = getCanvasCoords(e);
    const dx = pt.x - drawingRef.current.x;
    const dy = pt.y - drawingRef.current.y;
    if (dx * dx + dy * dy < 9) return;
    const segment: StrokeSegment = {
      x0: drawingRef.current.x,
      y0: drawingRef.current.y,
      x1: pt.x,
      y1: pt.y,
      color: brushColor,
      size: brushSize,
    };
    drawingRef.current = { active: true, x: pt.x, y: pt.y };
    void onAction("draw_stroke", { segment });
  }

  function handleCanvasUp() {
    drawingRef.current.active = false;
  }

  const mapPins: MapPin[] = Object.entries(s.locationGuesses ?? {})
    .filter(([k]) => s.phase === "reveal" || s.phase === "done" || Number(k) === seat)
    .map(([k, val]) => {
      const pNum = Number(k);
      return {
        id: pNum,
        label: seatName(pNum),
        lat: val.lat,
        lon: val.lon,
        color: SEAT_COLORS[(pNum - 1) % SEAT_COLORS.length],
      };
    });

  if (draftPin && s.phase === "active" && !s.locationGuesses?.[seat]) {
    mapPins.push({
      id: "draft",
      label: "Your Pin",
      lat: draftPin.lat,
      lon: draftPin.lon,
      color: "#bef43e",
    });
  }

  return (
    <div className="w-full max-w-none mx-auto px-2 sm:px-4 py-2">
      <header className="flex items-center gap-2 text-sm font-bold mb-3">
        <strong className="mr-auto text-slate-100">
          {GAME_LABELS[s.game] ?? s.game} · {room.code}
        </strong>
        <button
          className="h-10 w-10 grid place-items-center rounded-xl bg-white/5 hover:bg-white/10"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={() => sound.toggleMute()}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button className="rounded-xl bg-white/10 hover:bg-white/15 h-10 px-4" onClick={onLeave}>
          Leave
        </button>
      </header>

      <section className="border border-white/10 rounded-3xl overflow-hidden bg-[#151823]">
        {done ? (
          <div className="p-4 sm:p-6">
            <WinnerPodium
              title={
                s.winners.length > 0
                  ? `${s.winners.map(seatName).join(" & ")} ${s.winners.length === 1 ? "wins!" : "tie!"}`
                  : "Match Over"
              }
              subtitle={s.notice}
              standings={sortedSeats.map((pNum) => {
                const p = room.players.find((pl) => pl.playerNumber === pNum);
                return {
                  playerNumber: pNum,
                  name: p?.name || seatName(pNum),
                  avatarId: p?.avatar,
                  score: s.scores[pNum] ?? 0,
                  isYou: pNum === seat,
                  isHost: p?.role === "host",
                };
              })}
              isSubmitting={busy}
              onPlayAgain={() => void onAction("rematch")}
              onReturnToLobby={() => void onAction("return_to_lobby")}
              onLeaveRoom={onLeave}
            />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-3 text-xs sm:text-sm font-bold border-b border-white/10 bg-black/20">
              <span className="text-slate-300">
                Round {s.round} / {s.maxRounds}
              </span>
              <span className="text-lime-300">
                <ScorePulse value={s.scores[seat] ?? 0}>{s.scores[seat] ?? 0}</ScorePulse> pts
              </span>
              <span className={`font-mono text-base transition-colors ${left < 5 ? "text-rose-400 animate-pulse" : "text-slate-200"}`}>
                {left.toFixed(1)}s
              </span>
            </div>

            <GamePop key={s.round} className="p-4 sm:p-6 space-y-5">
              <p role="status" className="text-center text-sm sm:text-base font-semibold text-slate-200">
                {s.notice}
              </p>

              {/* 1. FIND THE IMPOSTER */}
              {s.game === "find-the-imposter" && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setRoleRevealed((prev) => !prev)}
                    className="w-full rounded-2xl p-4 border border-white/10 bg-black/35 text-center transition-colors hover:border-[#BEF43E]/45 cursor-pointer"
                  >
                    <div className="text-xs uppercase tracking-widest text-slate-400">
                      Topic: {s.category} · {roleRevealed ? "Tap to hide role" : "Tap to reveal secret role"}
                    </div>
                    {!roleRevealed && s.phase === "active" ? (
                      <div className="mt-1.5 text-lg font-bold text-[#BEF43E] flex items-center justify-center gap-2">
                        <Eye size={18} /> Hidden Role Card (Tap to Peek)
                      </div>
                    ) : s.myRole === "imposter" ? (
                      <div className="mt-1 text-xl font-black text-rose-400 animate-game-pop">
                        YOU ARE THE IMPOSTER — blend in!
                      </div>
                    ) : (
                      <div className="mt-1 text-xl font-black text-lime-300 animate-game-pop">
                        Secret Word: {s.secretWord ?? "•••"}
                      </div>
                    )}
                  </button>

                  {s.phase === "active" && !s.clues?.[seat] && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!textInput.trim()) return;
                        sound.playClick();
                        void onAction("clue", { text: textInput.trim() });
                        setTextInput("");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        maxLength={32}
                        placeholder="Enter a subtle clue..."
                        className="flex-1 rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white focus:outline-none focus:border-lime-300"
                      />
                      <button
                        type="submit"
                        disabled={busy || !textInput.trim()}
                        className="rounded-xl bg-lime-300 text-black font-bold px-5 flex items-center gap-2 disabled:opacity-50"
                      >
                        <Send size={16} /> Clue
                      </button>
                    </form>
                  )}

                  {(s.phase === "vote" || s.phase === "reveal") && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {s.players.map((pNum) => {
                        const isSelf = pNum === seat;
                        const revealedImp = s.revealedImposterSeat === pNum;
                        return (
                          <button
                            key={pNum}
                            disabled={busy || isSelf || s.phase !== "vote"}
                            onClick={() => {
                              sound.playClick();
                              void onAction("vote", { targetSeat: pNum });
                            }}
                            className={`rounded-2xl border p-3.5 text-left transition ${
                              revealedImp
                                ? "border-rose-400 bg-rose-500/20"
                                : "border-white/10 bg-black/25 hover:border-lime-300/60 disabled:opacity-70"
                            }`}
                          >
                            <div className="flex justify-between items-center text-xs text-slate-400">
                              <span>{seatName(pNum)}</span>
                              {s.phase === "vote" && !isSelf && (
                                <span className="text-lime-300 font-bold">Vote Imposter</span>
                              )}
                              {revealedImp && (
                                <span className="text-rose-300 font-bold">IMPOSTER</span>
                              )}
                            </div>
                            <div className="mt-1 text-base font-bold text-white">
                              Clue: “{s.clues?.[pNum] || "(no clue)"}”
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 2. TYPING RACE */}
              {s.game === "typing-race" && (
                <div className="space-y-4">
                  <div className="rounded-2xl p-4 bg-black/40 border border-white/10 font-mono text-base sm:text-lg leading-relaxed">
                    <span className="text-lime-300">
                      {(s.passage ?? "").slice(0, s.progress?.[seat] ?? 0)}
                    </span>
                    <span className="inline-block w-[2px] h-5 align-middle bg-[#BEF43E] animate-pulse mr-[1px]" />
                    <span className="text-slate-400">
                      {(s.passage ?? "").slice(s.progress?.[seat] ?? 0)}
                    </span>
                  </div>
                  <input
                    value={typingInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTypingInput(val);
                      void onAction("type_progress", { text: val });
                    }}
                    disabled={busy || s.finishOrder?.includes(seat)}
                    placeholder="Type the passage above word-for-word..."
                    autoFocus
                    className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 font-mono text-white focus:outline-none focus:border-lime-300"
                  />
                  <div className="space-y-2.5">
                    {s.players.map((pNum) => {
                      const pl = room.players.find((p) => p.playerNumber === pNum);
                      const pct = s.passage?.length
                        ? Math.round(((s.progress?.[pNum] ?? 0) / s.passage.length) * 100)
                        : 0;
                      return (
                        <div key={pNum} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-300">
                            <span>{seatName(pNum)}</span>
                            <span className="font-mono">
                              {pct}% · {s.wpm?.[pNum] ?? 0} WPM
                            </span>
                          </div>
                          <div className="relative h-7 rounded-full bg-black/45 border border-white/10 px-3 flex items-center">
                            <div
                              className="h-2 rounded-full bg-[#BEF43E]/40 transition-all duration-150"
                              style={{ width: `${pct}%` }}
                            />
                            <div
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-150"
                              style={{ left: `calc(${Math.max(4, Math.min(96, pct))}%)` }}
                            >
                              <PlayerAvatar
                                avatarId={pl?.avatar}
                                name={pl?.name || seatName(pNum)}
                                size={24}
                                isYou={pNum === seat}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. WORD CHAIN */}
              {s.game === "word-chain" && (
                <div className="space-y-4 text-center">
                  <div key={s.lastWord} className="rounded-2xl p-5 bg-black/30 border border-white/10 animate-game-pop">
                    <div className="text-xs uppercase tracking-widest text-slate-400">
                      Previous Word
                    </div>
                    <div className="text-3xl font-black text-white mt-1 uppercase tracking-wider flex items-center justify-center gap-1">
                      <span>{s.lastWord?.slice(0, -1)}</span>
                      <span className="inline-flex items-center justify-center rounded-xl bg-[#BEF43E]/20 border border-[#BEF43E]/50 px-2.5 py-0.5 text-[#BEF43E]">
                        {s.requiredLetter}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-amber-300">
                      {s.currentTurn === seat
                        ? `Your Turn! Start with "${s.requiredLetter?.toUpperCase()}"`
                        : `Waiting on ${seatName(s.currentTurn ?? 1)}...`}
                    </div>
                  </div>

                  {s.currentTurn === seat && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!textInput.trim()) return;
                        sound.playClick();
                        void onAction("play_word", { word: textInput.trim() });
                        setTextInput("");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder={`Word starting with "${s.requiredLetter?.toUpperCase()}"...`}
                        autoFocus
                        className="flex-1 rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white focus:outline-none focus:border-lime-300"
                      />
                      <button
                        type="submit"
                        disabled={busy || !textInput.trim()}
                        className="rounded-xl bg-lime-300 text-black font-bold px-5"
                      >
                        Play
                      </button>
                    </form>
                  )}

                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {(s.usedWords ?? []).slice(-14).map((w) => (
                      <span
                        key={w}
                        className="px-2.5 py-1 rounded-lg bg-white/5 text-xs font-mono text-slate-300"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. TWO TRUTHS AND A LIE */}
              {s.game === "two-truths-and-a-lie" && (
                <div className="space-y-4">
                  {s.phase === "active" && s.spotlightSeat === seat && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (ttalLines.some((l) => !l.trim())) return;
                        sound.playClick();
                        void onAction("submit_statements", {
                          statements: ttalLines,
                          lieIndex: ttalLieIdx,
                        });
                      }}
                      className="space-y-3"
                    >
                      <div className="text-xs text-lime-300 font-bold uppercase tracking-wider">
                        You are in the spotlight — write 2 truths and mark 1 as your lie:
                      </div>
                      {[0, 1, 2].map((idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            value={ttalLines[idx]}
                            onChange={(e) => {
                              const next: [string, string, string] = [...ttalLines] as [
                                string,
                                string,
                                string,
                              ];
                              next[idx] = e.target.value;
                              setTtalLines(next);
                            }}
                            placeholder={`Statement #${idx + 1}`}
                            maxLength={120}
                            className="flex-1 rounded-xl bg-black/40 border border-white/15 px-3 py-2.5 text-white text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setTtalLieIdx(idx as 0 | 1 | 2)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                              ttalLieIdx === idx
                                ? "bg-rose-500/25 border-rose-400 text-rose-200"
                                : "bg-white/5 border-white/10 text-slate-400"
                            }`}
                          >
                            {ttalLieIdx === idx ? "THE LIE" : "Truth"}
                          </button>
                        </div>
                      ))}
                      <button
                        type="submit"
                        disabled={busy || ttalLines.some((l) => !l.trim())}
                        className="w-full rounded-xl bg-lime-300 text-black font-bold py-3 disabled:opacity-50"
                      >
                        Lock Statements
                      </button>
                    </form>
                  )}

                  {s.phase === "active" && s.spotlightSeat !== seat && (
                    <div className="rounded-2xl p-6 text-center bg-black/30 border border-white/10 text-slate-300">
                      <Eye className="mx-auto mb-2 text-slate-400" size={28} />
                      Waiting for {seatName(s.spotlightSeat ?? 1)} to write 2 truths and a lie...
                    </div>
                  )}

                  {(s.phase === "vote" || s.phase === "reveal") && s.statements && (
                    <div className="space-y-2.5">
                      {s.statements.map((stmt, idx) => {
                        const isLie = s.revealedLieIndex === idx;
                        return (
                          <button
                            key={idx}
                            disabled={busy || s.spotlightSeat === seat || s.phase !== "vote"}
                            onClick={() => {
                              sound.playClick();
                              void onAction("vote_lie", { index: idx });
                            }}
                            className={`w-full rounded-2xl border p-4 text-left font-semibold transition flex items-center justify-between ${
                              isLie
                                ? "border-rose-400 bg-rose-500/20 text-rose-200"
                                : "border-white/10 bg-black/30 text-white hover:border-lime-300/60"
                            }`}
                          >
                            <span>
                              #{idx + 1}. {stmt}
                            </span>
                            {isLie && <span className="text-xs font-black uppercase">THE LIE</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 5. EMOJI MOVIE CHALLENGE */}
              {s.game === "emoji-movie-challenge" && (
                <div className="space-y-4 text-center">
                  <div className="rounded-2xl p-6 bg-black/35 border border-white/10">
                    <div className="text-5xl sm:text-6xl tracking-widest mb-3">{s.emojis}</div>
                    <div className="text-xs text-slate-400">{s.movieHint}</div>
                    <div className="mt-2 font-mono text-sm tracking-widest text-lime-300">
                      {s.revealedAnswer ?? s.wordHint}
                    </div>
                  </div>
                  {s.phase === "active" && !s.solvedSeats?.includes(seat) && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!textInput.trim()) return;
                        sound.playClick();
                        void onAction("guess_movie", { guess: textInput.trim() });
                        setTextInput("");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="Type movie title..."
                        autoFocus
                        className="flex-1 rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white"
                      />
                      <button
                        type="submit"
                        disabled={busy || !textInput.trim()}
                        className="rounded-xl bg-lime-300 text-black font-bold px-5"
                      >
                        Guess
                      </button>
                    </form>
                  )}
                  {s.solvedSeats?.includes(seat) && (
                    <div className="text-lime-300 font-bold flex items-center justify-center gap-2">
                      <Check size={18} /> Solved! Waiting for others...
                    </div>
                  )}
                </div>
              )}

              {/* 6. DRAW & GUESS */}
              {s.game === "draw-and-guess" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/30 px-4 py-2 border border-white/10">
                    <span className="text-xs uppercase tracking-widest text-slate-400">
                      Drawer: {seatName(s.drawerSeat ?? 1)}
                    </span>
                    <span className="font-mono font-black text-lime-300 tracking-widest">
                      {s.secretWord ? `WORD: ${s.secretWord}` : s.wordHint}
                    </span>
                  </div>

                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={340}
                    onPointerDown={handleCanvasDown}
                    onPointerMove={handleCanvasMove}
                    onPointerUp={handleCanvasUp}
                    onPointerLeave={handleCanvasUp}
                    className={`w-full rounded-2xl border border-white/15 bg-[#0b101b] touch-none ${
                      s.drawerSeat === seat ? "cursor-crosshair" : "cursor-default"
                    }`}
                  />

                  {s.drawerSeat === seat && s.phase === "active" && (
                    <div className="flex flex-wrap items-center gap-2">
                      {BRUSH_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Color ${c}`}
                          onClick={() => setBrushColor(c)}
                          style={{ backgroundColor: c }}
                          className={`size-7 rounded-full border-2 ${
                            brushColor === c ? "border-white scale-110" : "border-transparent"
                          }`}
                        />
                      ))}
                      {[3, 6, 11].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setBrushSize(sz)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            brushSize === sz ? "bg-lime-300 text-black" : "bg-white/10 text-slate-300"
                          }`}
                        >
                          {sz}px
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => void onAction("clear_canvas")}
                        className="ml-auto px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold flex items-center gap-1 hover:bg-white/15"
                      >
                        <Eraser size={14} /> Clear
                      </button>
                    </div>
                  )}

                  {s.drawerSeat !== seat && s.phase === "active" && !s.solvedSeats?.includes(seat) && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!textInput.trim()) return;
                        sound.playClick();
                        void onAction("guess_word", { guess: textInput.trim() });
                        setTextInput("");
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="Type what is being drawn..."
                        className="flex-1 rounded-xl bg-black/40 border border-white/15 px-4 py-2.5 text-white"
                      />
                      <button
                        type="submit"
                        disabled={busy || !textInput.trim()}
                        className="rounded-xl bg-lime-300 text-black font-bold px-5"
                      >
                        Guess
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* 7. GUESS THE LOCATION */}
              {s.game === "guess-the-location" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(s.locationClues ?? []).map((clue, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-black/30 border border-white/10 p-3 text-xs text-slate-200"
                      >
                        <strong className="text-lime-300 block mb-0.5">Clue {idx + 1}</strong>
                        {clue}
                      </div>
                    ))}
                  </div>

                  <WorldMapSvg
                    pins={mapPins}
                    target={
                      s.revealedTarget
                        ? {
                            lat: s.revealedTarget.lat,
                            lon: s.revealedTarget.lon,
                            label: `${s.revealedTarget.name}, ${s.revealedTarget.country}`,
                          }
                        : null
                    }
                    interactive={s.phase === "active" && !s.locationGuesses?.[seat]}
                    onPick={(lat, lon) => setDraftPin({ lat, lon })}
                  />

                  {s.phase === "active" && !s.locationGuesses?.[seat] && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-mono text-slate-400">
                        {draftPin
                          ? `Pin: ${draftPin.lat.toFixed(2)}°, ${draftPin.lon.toFixed(2)}°`
                          : "Click or tap anywhere on the map to place your pin"}
                      </span>
                      <button
                        type="button"
                        disabled={busy || !draftPin}
                        onClick={() => {
                          if (!draftPin) return;
                          sound.playClick();
                          void onAction("pin_location", draftPin);
                        }}
                        className="rounded-xl bg-lime-300 text-black font-bold px-5 py-2.5 flex items-center gap-1.5 disabled:opacity-40"
                      >
                        <MapPinIcon size={16} /> Lock Pin
                      </button>
                    </div>
                  )}

                  {s.locationGuesses?.[seat] && (
                    <div className="text-center text-sm font-semibold text-lime-300">
                      Pin locked!{" "}
                      {s.revealedTarget
                        ? `Distance: ${s.locationGuesses[seat].km} km (+${s.locationGuesses[seat].pts} pts)`
                        : "Waiting for rivals..."}
                    </div>
                  )}
                </div>
              )}
            </GamePop>
          </>
        )}

        {error && (
          <p role="alert" className="text-rose-300 text-sm font-medium px-4 pb-2">
            {error}
          </p>
        )}

        <div className="p-3 border-t border-white/10 bg-black/25">
          <PlayerScoreboard
            variant="grid"
            myPlayerNumber={seat}
            entries={buildScoreboardEntries(room.players, s.scores, {
              currentTurnPlayerNumber: s.drawerSeat ?? null,
            })}
          />
        </div>
      </section>
    </div>
  );
}
