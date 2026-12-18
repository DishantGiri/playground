"use client";

import { useEffect, useRef, useState } from "react";
import { Bomb, Check, Volume2, VolumeX } from "lucide-react";
import { motion } from "framer-motion";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { GamePop, ScorePulse } from "@/components/game/GameMotion";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import {
  PlayerScoreboard,
  buildScoreboardEntries,
} from "@/components/multiplayer/PlayerScoreboard";
import { WinnerPodium } from "@/components/multiplayer/WinnerPodium";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  seat: number;
  offset: number;
  busy: boolean;
  error: string;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  onLeave: () => void;
}

const OPTION_COLORS = ["#85d6ff", "#fda6c9", "#e9c07a", "#9feca3"];

export function OnlineTrivia({ room, seat, offset, busy, onAction, onLeave, error }: Props) {
  const s = room.trivia!;
  const [time, setTime] = useState(Date.now);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const lastSecondTickRef = useRef<number>(-1);

  useEffect(() => sound.subscribe(setMuted), []);

  const bomb = s.game === "bomb-pass";
  const now = time + offset;
  const done = s.phase === "done";
  const locked = s.locked.includes(seat);
  const name = (n: number) =>
    room.players.find((p) => p.playerNumber === n)?.name || "Departed";
  const left = Math.max(0, (s.until - now) / 1000);
  const canPlay =
    !busy &&
    !locked &&
    left > 0 &&
    s.phase === "answer" &&
    (!bomb || (s.holder === seat && now >= s.freeze));

  const rank = [...s.players].sort(
    (a, b) =>
      Number(s.alive.includes(b)) - Number(s.alive.includes(a)) ||
      s.scores[b] - s.scores[a] ||
      s.correct[b] - s.correct[a]
  );

  // Clear local choice highlight cleanly when advancing round
  const roundKey = `${s.id}-${s.round}`;
  const [trackedRoundKey, setTrackedRoundKey] = useState(roundKey);
  if (trackedRoundKey !== roundKey) {
    setTrackedRoundKey(roundKey);
    if (selectedChoiceId !== null) setSelectedChoiceId(null);
  }

  function answer(i: number) {
    if (!canPlay || !s.options[i]) return;
    sound.playClick();
    setSelectedChoiceId(s.options[i].id);
    void onAction("answer", { match: s.id, round: s.round, move: s.options[i].id });
  }

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setTime(Date.now()), 80);
    return () => clearInterval(id);
  }, [done]);

  // Subtle tick in final 5 seconds for Bomb Pass urgency without flashing
  useEffect(() => {
    if (!bomb || done || s.phase !== "answer") return;
    const sec = Math.ceil(left);
    if (sec > 0 && sec <= 5 && sec !== lastSecondTickRef.current) {
      lastSecondTickRef.current = sec;
      sound.playTick();
    }
  }, [bomb, done, left, s.phase]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        !/^([1-4])$/.test(e.key) ||
        (e.target as HTMLElement).closest("input,textarea")
      ) {
        return;
      }
      answer(Number(e.key) - 1);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const activeSeatPlayers = room.players.filter((p) => s.players.includes(p.playerNumber));
  const fuseMax = bomb ? 28 : s.phase === "reveal" ? 3.6 : 15;
  const fusePct = Math.min(100, (left / fuseMax) * 100);

  return (
    <div className="w-full max-w-none mx-auto px-2 sm:px-4 py-2">
      <header className="flex items-center gap-2 text-sm font-bold">
        <strong className="mr-auto">{bomb ? "Bomb Pass" : "Quiz Battle"} · {room.code}</strong>
        <button
          className="h-11 w-11 grid place-items-center"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={() => sound.toggleMute()}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button className="rounded-xl bg-white/10 h-11 px-4 cursor-pointer" onClick={onLeave}>
          Leave
        </button>
      </header>

      <section className="mt-2 border border-white/10 rounded-3xl overflow-hidden bg-[#181b26]">
        {done ? (
          <div className="p-4 sm:p-6">
            <WinnerPodium
              title={`${s.winners.map(name).join(" & ")} ${s.winners.length === 1 ? "wins!" : "tie!"}`}
              subtitle={bomb ? "Bomb Pass Final Standings" : "Quiz Battle Final Standings"}
              scoreUnit={bomb ? "passes" : "pts"}
              standings={rank.map((n) => {
                const p = room.players.find((pl) => pl.playerNumber === n);
                return {
                  playerNumber: n,
                  name: p?.name || name(n),
                  avatarId: p?.avatar,
                  score: s.scores[n] ?? 0,
                  isYou: seat === n,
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
            <div className="flex items-center justify-between px-4 py-3 text-sm font-bold">
              <span>{bomb ? `${s.alive.length} active` : `Round ${s.round} / 10`}</span>
              <span className="text-lime-300">
                <ScorePulse value={s.scores[seat]}>{s.scores[seat]}</ScorePulse>{" "}
                {bomb ? "passes" : "pts"}
              </span>
              <span
                className={`font-mono text-lg transition-colors ${
                  left < 4 ? "text-rose-400" : "text-slate-100"
                }`}
              >
                {left.toFixed(1)}s
              </span>
            </div>

            {/* Readable fuse / deadline bar */}
            <div className="bg-black/45 h-1.5 w-full overflow-hidden">
              <div
                className={`h-full transition-[width] duration-100 ${
                  left < 4 ? "bg-rose-400" : "bg-[#BEF43E]"
                }`}
                style={{ width: `${fusePct}%` }}
              />
            </div>

            <GamePop key={s.round} className="bg-[radial-gradient(ellipse_at_top,#2a2d4c,#141521)] text-center p-4 sm:p-5">
              {/* Bomb Pass Table Orbit Ring showing curved orb transfer between avatars */}
              {bomb && (
                <div className="mb-3 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                  {activeSeatPlayers.map((pl) => {
                    const isHolder = s.holder === pl.playerNumber;
                    const alive = s.alive.includes(pl.playerNumber);
                    return (
                      <div
                        key={pl.playerNumber}
                        className={`relative flex flex-col items-center gap-1 rounded-2xl px-2.5 py-1.5 border transition-colors ${
                          isHolder
                            ? "border-amber-400/70 bg-amber-500/15"
                            : alive
                              ? "border-white/10 bg-black/25"
                              : "border-white/5 bg-black/15 opacity-40 grayscale"
                        }`}
                      >
                        <div className="relative">
                          <PlayerAvatar
                            avatarId={pl.avatar}
                            name={pl.name}
                            size={44}
                            isYou={pl.playerNumber === seat}
                            isCurrentTurn={isHolder}
                            statusAnimation={isHolder ? "bounce" : "idle"}
                          />
                          {isHolder && (
                            <motion.div
                              layoutId="bomb-orb-holder"
                              transition={{ type: "spring", stiffness: 360, damping: 24 }}
                              className="absolute -bottom-2 -right-2 rounded-full bg-[#090B10] p-1 border border-amber-400 shadow-lg"
                            >
                              <Bomb
                                size={18}
                                className={`text-amber-300 fill-amber-500/30 ${
                                  left < 5 ? "animate-bomb-pulse" : ""
                                }`}
                              />
                            </motion.div>
                          )}
                        </div>
                        <span className="max-w-[74px] truncate text-[11px] font-semibold text-white">
                          {pl.playerNumber === seat ? "You" : pl.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <h2 className="mx-auto max-w-xl font-bold text-xl sm:text-3xl my-2">{s.question}</h2>
              <div role="status" className="text-sm min-h-6 text-slate-300">
                {bomb
                  ? !s.alive.includes(seat)
                    ? "Eliminated · Spectating round"
                    : s.freeze > now
                      ? "Wrong guess — locked for 1 second"
                      : s.notice || "Answer fast to pass the orb clockwise!"
                  : s.explanation || (locked ? "Answer locked — waiting for round close" : "Choose an answer · Keys 1–4")}
              </div>
            </GamePop>

            <div className="grid grid-cols-2 p-3 gap-2 sm:gap-3">
              {s.options.map((o, i) => {
                const revealPhase = Boolean(s.solution);
                const correct = revealPhase && s.solution === o.id;
                const isMyPick = selectedChoiceId === o.id;
                const wrongPick = revealPhase && isMyPick && !correct;

                return (
                  <button
                    disabled={!canPlay}
                    onClick={() => answer(i)}
                    key={o.id}
                    style={{
                      color: OPTION_COLORS[i],
                      backgroundColor: correct
                        ? "rgba(190, 244, 62, 0.16)"
                        : wrongPick
                          ? "rgba(248, 113, 113, 0.16)"
                          : OPTION_COLORS[i] + "16",
                      borderColor: correct
                        ? "#BEF43E"
                        : isMyPick
                          ? "#F8FAFC"
                          : OPTION_COLORS[i] + "50",
                    }}
                    className={`min-h-20 border-2 rounded-2xl flex items-center gap-2 p-2.5 sm:p-4 font-bold text-left text-sm sm:text-lg transition-all enabled:hover:brightness-125 enabled:active:scale-[0.97] enabled:cursor-pointer ${
                      correct ? "animate-game-pop" : ""
                    } ${revealPhase && !correct && !isMyPick ? "opacity-45" : ""}`}
                  >
                    <span className="grid place-items-center bg-black/30 rounded-lg size-7 shrink-0 text-xs">
                      {correct || (locked && isMyPick) ? <Check size={17} /> : i + 1}
                    </span>
                    <span className="leading-snug">{o.text}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {error && <p role="alert" className="text-rose-300 p-2">{error}</p>}

        <div className="p-3 border-t border-white/10 max-h-72 overflow-auto">
          <PlayerScoreboard
            variant="grid"
            scoreUnit={bomb ? "passes" : "pts"}
            myPlayerNumber={seat}
            entries={buildScoreboardEntries(room.players, s.scores, {
              currentTurnPlayerNumber: bomb ? s.holder : null,
              guessedPlayerNumbers: s.locked,
              eliminatedPlayerNumbers: s.players.filter((n) => !s.alive.includes(n)),
            }).map((entry) => ({
              ...entry,
              statusText: bomb && s.holder === entry.playerNumber ? "Holding orb" : undefined,
            }))}
          />
        </div>
      </section>
    </div>
  );
}
