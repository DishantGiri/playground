"use client";

import React, { useEffect, useRef, useCallback } from "react";
import { Zap, Trophy, OctagonAlert, Play, Check, Volume2, VolumeX, RotateCcw } from "lucide-react";
import { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { sound } from "@/lib/audio";
import { GameButton } from "@/components/ui/GameButton";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
}

export function OnlineReactionDuel({ room, playerNumber, onAction, isSubmitting }: Props) {
  const state = room.reactionDuel;
  const isFinished = room.status === "finished";
  const me = room.players.find((p) => p.playerNumber === playerNumber);
  const opponent = room.players.find((p) => p.playerNumber !== playerNumber);

  const spaceHeldRef = useRef(false);
  const tappedThisRoundRef = useRef(false);
  const localGoShownAtRef = useRef<number | null>(null);
  const prevPhaseRef = useRef<string | undefined>(undefined);
  const [muted, setMuted] = React.useState(() => sound.isMuted());

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  // Synchronize optional audio cue and local GO timestamp
  useEffect(() => {
    const phase = state?.phase;
    if (phase !== prevPhaseRef.current) {
      prevPhaseRef.current = phase;
      if (phase === "go") {
        localGoShownAtRef.current = performance.now();
        sound.playTurnChime();
      } else if (phase === "ready") {
        tappedThisRoundRef.current = false;
        localGoShownAtRef.current = null;
      } else {
        tappedThisRoundRef.current = false;
      }
    }
  }, [state?.phase]);

  const triggerPadAction = useCallback(async () => {
    if (!state || isFinished) return;

    if (state.phase === "ready" || state.phase === "go") {
      if (tappedThisRoundRef.current) return;
      tappedThisRoundRef.current = true;
      const clientReactionMs =
        state.phase === "go" && localGoShownAtRef.current !== null
          ? Math.max(1, Math.round(performance.now() - localGoShownAtRef.current))
          : undefined;

      if (state.phase === "ready") {
        sound.playError();
      } else {
        sound.playSuccess();
      }
      await onAction("tap", { clientReactionMs });
    }
  }, [isFinished, onAction, state]);

  const handleReadyRound = useCallback(async () => {
    if (isSubmitting || !state || isFinished) return;
    sound.playClick();
    await onAction("ready_round");
  }, [isFinished, isSubmitting, onAction, state]);

  // Global Spacebar handler: ignore e.repeat and held key across transitions
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      if (e.repeat || spaceHeldRef.current) return;
      spaceHeldRef.current = true;

      if (!state || isFinished) return;
      if (state.phase === "ready" || state.phase === "go") {
        void triggerPadAction();
      } else if (state.phase === "waiting" || state.phase === "round-over") {
        const myReady = playerNumber === 1 ? state.p1Ready : state.p2Ready;
        if (!myReady) {
          void handleReadyRound();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === " ") {
        spaceHeldRef.current = false;
      }
    };

    const onBlur = () => {
      spaceHeldRef.current = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [handleReadyRound, isFinished, playerNumber, state, triggerPadAction]);

  if (!state) return null;

  const myTap = playerNumber === 1 ? state.p1TapTime : state.p2TapTime;
  const oppTap = playerNumber === 1 ? state.p2TapTime : state.p1TapTime;
  const myLatency = playerNumber === 1 ? state.p1LatencyMs : state.p2LatencyMs;
  const oppLatency = playerNumber === 1 ? state.p2LatencyMs : state.p1LatencyMs;
  const myReady = playerNumber === 1 ? state.p1Ready : state.p2Ready;
  const oppReady = playerNumber === 1 ? state.p2Ready : state.p1Ready;

  const myScore = playerNumber === 1 ? room.scores.p1 : room.scores.p2;
  const oppScore = playerNumber === 1 ? room.scores.p2 : room.scores.p1;
  const targetScore = state.targetScore || 3;

  const latencyDiff =
    myTap !== null &&
    oppTap !== null &&
    myTap > 0 &&
    oppTap > 0
      ? Math.abs(myTap - oppTap)
      : null;

  return (
    <div className="w-full rounded-2xl bg-[#171A22] border border-[#2B303B] p-4 sm:p-5 space-y-4">
      {/* Top Round + Casual Badge + Avatars + Round Pips */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B4B6C5]">
        <div className="flex items-center gap-2">
          <span>
            Round <strong className="font-mono tabular-nums text-white">{state.round}</strong>
          </span>
          <span className="px-2 py-0.5 rounded-md bg-[#0B0D12] border border-[#2B303B] text-[10px] font-semibold uppercase tracking-wider text-[#B4B6C5]">
            Casual · First to {targetScore}
          </span>
        </div>

        <button
          type="button"
          onClick={() => sound.toggleMute()}
          aria-label={muted ? "Unmute GO cue" : "Mute GO cue"}
          className="min-h-[36px] px-2.5 rounded-lg bg-[#0B0D12] border border-[#2B303B] text-[#B4B6C5] hover:text-white inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#BEF43E]" />}
          <span>{muted ? "Muted" : "Tone On"}</span>
        </button>
      </div>

      {/* Two Avatars & Round Pips */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PlayerAvatar
              avatarId={me?.avatar || "fox"}
              name={me?.name || "You"}
              size="sm"
              connected={me?.connected}
            />
            <span className="text-xs font-display font-bold text-white truncate">
              {me?.name || "You"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0" aria-label={`Your score ${myScore} of ${targetScore}`}>
            {Array.from({ length: targetScore }).map((_, i) => (
              <span
                key={i}
                className={`w-3 h-3 rounded-full border ${
                  i < myScore
                    ? "bg-[#BEF43E] border-[#BEF43E]"
                    : "bg-[#171A22] border-[#2B303B]"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PlayerAvatar
              avatarId={opponent?.avatar || "bolt"}
              name={opponent?.name || "Opponent"}
              size="sm"
              connected={opponent?.connected}
            />
            <span className="text-xs font-display font-bold text-white truncate">
              {opponent?.name || "Waiting…"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0" aria-label={`Opponent score ${oppScore} of ${targetScore}`}>
            {Array.from({ length: targetScore }).map((_, i) => (
              <span
                key={i}
                className={`w-3 h-3 rounded-full border ${
                  i < oppScore
                    ? "bg-[#818CF8] border-[#818CF8]"
                    : "bg-[#171A22] border-[#2B303B]"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Enormous Reaction Pad */}
      <div
        role={state.phase === "ready" || state.phase === "go" ? "button" : undefined}
        tabIndex={state.phase === "ready" || state.phase === "go" ? 0 : undefined}
        aria-label={
          state.phase === "ready"
            ? "Wait for GO signal"
            : state.phase === "go"
            ? "TAP NOW!"
            : "Reaction Duel pad"
        }
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          if (state.phase === "ready" || state.phase === "go") {
            e.preventDefault();
            void triggerPadAction();
          }
        }}
        className={`min-h-[290px] sm:min-h-[340px] rounded-2xl border-2 p-6 flex flex-col items-center justify-center text-center select-none transition-colors ${
          state.phase === "go"
            ? "bg-[#BEF43E] border-[#FFFFFF] text-[#0B0D12] cursor-pointer"
            : state.phase === "ready"
            ? "bg-[#F87171]/15 border-[#F87171]/70 text-white cursor-pointer"
            : "bg-[#0B0D12] border-[#2B303B] text-white"
        }`}
      >
        {state.phase === "waiting" && (
          <div className="space-y-4 max-w-sm">
            <Zap className="w-12 h-12 mx-auto text-[#BEF43E]" />
            <h3 className="font-display text-2xl font-bold">Reaction Duel</h3>
            <p className="text-xs sm:text-sm text-[#B4B6C5]">
              Both players ready up. Wait 1.5–4s for the GO cue, then tap or press Space!
            </p>
            <div className="flex items-center justify-center gap-3 text-xs">
              <span className={`px-2.5 py-1 rounded-lg border ${myReady ? "bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]" : "bg-[#171A22] border-[#2B303B] text-[#B4B6C5]"}`}>
                You: {myReady ? "Ready" : "Not Ready"}
              </span>
              <span className={`px-2.5 py-1 rounded-lg border ${oppReady ? "bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]" : "bg-[#171A22] border-[#2B303B] text-[#B4B6C5]"}`}>
                {opponent?.name || "Rival"}: {oppReady ? "Ready" : "Waiting"}
              </span>
            </div>
            <GameButton
              variant={myReady ? "surface" : "primary"}
              onClick={handleReadyRound}
              disabled={myReady || isSubmitting}
              loading={isSubmitting}
              icon={myReady ? <Check className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            >
              {myReady ? "Waiting for Opponent…" : "Ready Up (Space)"}
            </GameButton>
          </div>
        )}

        {state.phase === "ready" && (
          <div className="space-y-3 pointer-events-none">
            <OctagonAlert className="w-14 h-14 mx-auto text-[#F87171]" />
            <h3 className="font-display text-4xl font-black tracking-tight">WAIT</h3>
            <p className="text-xs sm:text-sm text-[#B4B6C5] max-w-xs mx-auto">
              Hold steady — tapping before GO forfeits the round!
            </p>
          </div>
        )}

        {state.phase === "go" && (
          <div className="space-y-3 pointer-events-none">
            <Zap className="w-16 h-16 mx-auto text-[#0B0D12] fill-current" />
            <h3 className="font-display text-5xl font-black tracking-tight">TAP!</h3>
            <p className="text-sm font-bold text-[#0B0D12]/80">
              Tap pad or press Space now!
            </p>
          </div>
        )}

        {state.phase === "round-over" && (
          <div className="space-y-4 max-w-md">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto ${
                state.roundWinner === "draw"
                  ? "bg-[#818CF8]/15 border-[#818CF8]/40 text-[#818CF8]"
                  : state.roundWinner === playerNumber
                  ? "bg-[#BEF43E]/15 border-[#BEF43E]/40 text-[#BEF43E]"
                  : "bg-[#20232C] border-[#2B303B] text-[#B4B6C5]"
              }`}
            >
              {state.roundWinner === "draw" ? (
                <RotateCcw className="w-6 h-6" />
              ) : (
                <Trophy className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-2xl font-bold">
                {state.roundWinner === "draw"
                  ? "Replay Round!"
                  : state.roundWinner === playerNumber
                  ? "You Won This Round!"
                  : `${opponent?.name || "Opponent"} Won Round`}
              </h3>
              {state.roundOutcomeReason && (
                <p className="text-xs text-[#B4B6C5]">{state.roundOutcomeReason}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-mono tabular-nums">
              <span className="px-3 py-1.5 rounded-xl bg-[#171A22] border border-[#2B303B]">
                You:{" "}
                {myTap === -1
                  ? "False Start"
                  : myTap !== null
                  ? `${myTap} ms`
                  : "Timed Out"}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-[#171A22] border border-[#2B303B]">
                {opponent?.name || "Opponent"}:{" "}
                {oppTap === -1
                  ? "False Start"
                  : oppTap !== null
                  ? `${oppTap} ms`
                  : "Timed Out"}
              </span>
            </div>

            {(latencyDiff !== null || (myLatency !== null && myLatency > 35) || (oppLatency !== null && oppLatency > 35)) && (
              <p className="text-[11px] font-mono text-[#B4B6C5]">
                {latencyDiff !== null ? `Margin: ${latencyDiff} ms (server receipt)` : ""}
                {myLatency !== null && myLatency > 35 ? ` · Your net est: ~${myLatency} ms` : ""}
                {oppLatency !== null && oppLatency > 35 ? ` · Rival net est: ~${oppLatency} ms` : ""}
              </p>
            )}

            {!isFinished && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-center gap-3 text-xs">
                  <span className={`px-2.5 py-1 rounded-lg border ${myReady ? "bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]" : "bg-[#171A22] border-[#2B303B] text-[#B4B6C5]"}`}>
                    You: {myReady ? "Ready" : "Not Ready"}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg border ${oppReady ? "bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]" : "bg-[#171A22] border-[#2B303B] text-[#B4B6C5]"}`}>
                    {opponent?.name || "Rival"}: {oppReady ? "Ready" : "Waiting"}
                  </span>
                </div>
                <GameButton
                  variant={myReady ? "surface" : "primary"}
                  onClick={handleReadyRound}
                  disabled={myReady || isSubmitting}
                  loading={isSubmitting}
                >
                  {myReady ? "Waiting for Opponent…" : "Ready Next Round (Space)"}
                </GameButton>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
