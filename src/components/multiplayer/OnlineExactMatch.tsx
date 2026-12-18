"use client";

import React, { useEffect, useState } from "react";
import { Check, Lock, Shuffle, Volume2, VolumeX } from "lucide-react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import {
  EXACT_CODE_LENGTH,
  EXACT_DIGITS,
  generateRandomExactCode,
  isValidExactCode,
} from "@/lib/games/exactMatch";
import {
  ScorePulse,
  TurnBeacon,
} from "@/components/game/GameMotion";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import { WinnerPodium } from "@/components/multiplayer/WinnerPodium";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  seat: number;
  busy: boolean;
  error: string;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  onLeave: () => void;
}

const DIGIT_COLORS = [
  "",
  "border-lime-300/60 bg-lime-300/15 text-lime-300",
  "border-sky-400/60 bg-sky-400/15 text-sky-300",
  "border-amber-300/60 bg-amber-300/15 text-amber-300",
  "border-violet-400/60 bg-violet-400/15 text-violet-300",
  "border-rose-400/60 bg-rose-400/15 text-rose-300",
];

export function OnlineExactMatch({ room, seat, busy, onAction, onLeave, error }: Props) {
  const s = room.exactMatch!;
  const [draft, setDraft] = useState<number[]>([]);
  const [muted, setMuted] = useState(() => sound.isMuted());

  useEffect(() => sound.subscribe(setMuted), []);

  const myLocked = seat === 1 ? s.locked.p1 : s.locked.p2;
  const oppLocked = seat === 1 ? s.locked.p2 : s.locked.p1;
  const isMyTurn = s.phase === "playing" && s.currentTurn === seat;
  const done = s.phase === "done";

  const seatName = (n: number) =>
    n === seat ? "You" : room.players.find((p) => p.playerNumber === n)?.name || `Player ${n}`;

  function pickDigit(d: number) {
    if (busy || done) return;
    if (s.phase === "setup" && myLocked) return;
    if (s.phase === "playing" && !isMyTurn) return;
    sound.playClick();
    if (draft.includes(d)) {
      setDraft(draft.filter((x) => x !== d));
    } else if (draft.length < EXACT_CODE_LENGTH) {
      setDraft([...draft, d]);
    }
  }

  const p1History = s.history.filter((h) => h.player === 1);
  const p2History = s.history.filter((h) => h.player === 2);

  return (
    <div className="w-full max-w-none mx-auto px-2 sm:px-4 py-2">
      <header className="flex items-center gap-2 text-sm font-bold mb-3">
        <strong className="mr-auto text-slate-100">Exact Match 1–5 · {room.code}</strong>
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

      <section className="border border-white/10 rounded-3xl overflow-hidden bg-[#151823] p-4 sm:p-6 space-y-4">
        <p role="status" className="text-center text-sm font-semibold text-lime-300 bg-black/30 rounded-xl py-2 px-3">
          {s.notice}
        </p>

        {done ? (
          <div className="space-y-4">
            <WinnerPodium
              title={s.winner ? `${seatName(s.winner)} wins!` : "Match Finished"}
              scoreUnit="guesses"
              standings={[1, 2].map((n) => {
                const p = room.players.find((pl) => pl.playerNumber === n);
                return {
                  playerNumber: n,
                  name: p?.name || seatName(n),
                  avatarId: p?.avatar,
                  score: s.winner === n ? 1 : 0,
                  isYou: n === seat,
                  isHost: p?.role === "host",
                };
              })}
              isSubmitting={busy}
              onPlayAgain={() => {
                setDraft([]);
                void onAction("rematch");
              }}
              onReturnToLobby={() => void onAction("return_to_lobby")}
              onLeaveRoom={onLeave}
            />
            {s.revealedSecrets && (
              <div className="flex flex-wrap justify-center gap-4 text-xs font-mono">
                <div className="rounded-xl bg-black/40 border border-white/10 px-4 py-2">
                  <span className="text-slate-400 block">{seatName(1)} Secret</span>
                  <strong className="text-lime-300 text-base">
                    {s.revealedSecrets.p1?.join(" · ") ?? "—"}
                  </strong>
                </div>
                <div className="rounded-xl bg-black/40 border border-white/10 px-4 py-2">
                  <span className="text-slate-400 block">{seatName(2)} Secret</span>
                  <strong className="text-sky-300 text-base">
                    {s.revealedSecrets.p2?.join(" · ") ?? "—"}
                  </strong>
                </div>
              </div>
            )}
          </div>
        ) : s.phase === "setup" ? (
          myLocked ? (
            <div className="rounded-2xl bg-black/30 border border-white/10 p-6 text-center space-y-2">
              <Lock className="mx-auto text-lime-300" size={32} />
              <div className="text-base font-bold text-white">Your secret order is locked!</div>
              <div className="font-mono text-lg text-lime-300 tracking-widest">
                {s.mySecret?.join(" · ")}
              </div>
              <div className="text-xs text-slate-400">
                {oppLocked ? "Starting match..." : "Waiting for opponent to choose 1–5 positions..."}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-black/30 border border-white/10 p-5 space-y-4 text-center">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Choose Your Secret 1–5 Order
              </div>
              <div className="grid grid-cols-5 gap-2 max-w-sm mx-auto">
                {[0, 1, 2, 3, 4].map((pos) => {
                  const val = draft[pos];
                  return (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => val && setDraft(draft.filter((_, idx) => idx !== pos))}
                      className={`h-14 rounded-2xl border-2 flex flex-col items-center justify-center ${
                        val ? DIGIT_COLORS[val] : "border-dashed border-white/20 bg-black/30 text-slate-500"
                      }`}
                    >
                      <span className="text-[9px] font-mono opacity-70">P{pos + 1}</span>
                      <span className="text-lg font-black">{val ?? "•"}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {EXACT_DIGITS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => pickDigit(d)}
                    className={`w-11 h-11 rounded-xl border-2 font-black ${
                      draft.includes(d)
                        ? "border-white/10 bg-white/5 text-slate-500 opacity-50"
                        : DIGIT_COLORS[d]
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setDraft(generateRandomExactCode())}
                  className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1"
                >
                  <Shuffle size={14} /> Shuffle
                </button>
                <button
                  type="button"
                  disabled={busy || !isValidExactCode(draft)}
                  onClick={() => {
                    sound.playSuccess();
                    void onAction("lock_secret", { code: draft });
                    setDraft([]);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-lime-300 text-black font-black text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Check size={16} /> Lock Secret
                </button>
              </div>
            </div>
          )
        ) : (
          <div className="rounded-2xl bg-black/30 border border-white/10 p-5 space-y-4 text-center">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-slate-400">
                Your Secret: <strong className="text-lime-300">{s.mySecret?.join(" · ")}</strong>
              </span>
              <span className={`inline-flex items-center gap-1.5 font-bold uppercase ${isMyTurn ? "text-lime-300" : "text-slate-400"}`}>
                <TurnBeacon active={isMyTurn} colorClass="bg-lime-300" />
                {isMyTurn ? "Your Turn to Guess!" : `Waiting on ${seatName(s.currentTurn)}...`}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 max-w-sm mx-auto">
              {[0, 1, 2, 3, 4].map((pos) => {
                const val = draft[pos];
                return (
                  <button
                    key={pos}
                    type="button"
                    disabled={!isMyTurn}
                    onClick={() => val && setDraft(draft.filter((_, idx) => idx !== pos))}
                    className={`h-14 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                      val ? `${DIGIT_COLORS[val]} animate-game-pop` : "border-dashed border-white/20 bg-black/30 text-slate-500"
                    }`}
                  >
                    <span className="text-[9px] font-mono opacity-70">P{pos + 1}</span>
                    <span key={val ?? "empty"} className={val ? "text-lg font-black animate-game-pop" : "text-lg font-black"}>
                      {val ?? "•"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {EXACT_DIGITS.map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={!isMyTurn}
                  onClick={() => pickDigit(d)}
                  className={`w-11 h-11 rounded-xl border-2 font-black ${
                    draft.includes(d)
                      ? "border-white/10 bg-white/5 text-slate-500 opacity-50"
                      : DIGIT_COLORS[d]
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div className="flex justify-center gap-2">
              <button
                type="button"
                disabled={!isMyTurn}
                onClick={() => setDraft([])}
                className="px-3.5 py-2 rounded-xl bg-white/5 text-xs font-bold text-slate-300 disabled:opacity-40"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={busy || !isMyTurn || !isValidExactCode(draft)}
                onClick={() => {
                  sound.playClick();
                  void onAction("submit_guess", { code: draft });
                  setDraft([]);
                }}
                className="px-5 py-2.5 rounded-xl bg-lime-300 text-black font-black text-xs sm:text-sm disabled:opacity-40"
              >
                Submit Guess
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-rose-300 text-sm font-medium text-center">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
          {[
            { num: 1, rows: p1History, accent: "text-lime-300" },
            { num: 2, rows: p2History, accent: "text-sky-300" },
          ].map((col) => {
            const pl = room.players.find((p) => p.playerNumber === col.num);
            return (
              <div key={col.num} className="rounded-2xl bg-black/25 p-3 space-y-1.5">
                <div className={`flex items-center gap-2 text-xs font-bold uppercase ${col.accent}`}>
                  <PlayerAvatar
                    avatarId={pl?.avatar}
                    name={pl?.name || seatName(col.num)}
                    size={28}
                    isYou={col.num === seat}
                    isCurrentTurn={s.phase === "playing" && s.currentTurn === col.num}
                    hasGuessed={s.phase === "setup" && (col.num === 1 ? s.locked.p1 : s.locked.p2)}
                  />
                  <span>{seatName(col.num)}</span>
                </div>
              {col.rows.length === 0 ? (
                <div className="text-xs text-slate-500">No guesses yet.</div>
              ) : (
                <div className="space-y-1 max-h-48 overflow-auto">
                  {[...col.rows].reverse().map((r) => (
                    <div
                      key={r.turn}
                      className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1 text-xs font-mono animate-game-pop"
                    >
                      <span className="font-bold text-white">{r.guess.join("  ")}</span>
                      <ScorePulse value={r.exactMatches} className="text-lime-300 font-black">
                        {r.exactMatches} / 5 exact
                      </ScorePulse>
                    </div>
                  ))}
                </div>
              )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
