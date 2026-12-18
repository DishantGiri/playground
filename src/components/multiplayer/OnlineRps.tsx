"use client";

import { useCallback, useEffect, useState } from "react";
import { moves, type Move } from "@/lib/games/rps";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { sound } from "@/lib/audio";
import { RpsArenaStage } from "@/components/games/rps/RpsArenaStage";

export function OnlineRps({
  room,
  playerNumber,
  offset,
  busy,
  onAction,
}: {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  offset: number;
  busy: boolean;
  onAction: (action: string, payload: RoomActionPayload) => Promise<void>;
}) {
  const s = room.rps!;
  const [now, setNow] = useState(Date.now);
  const [pendingChoice, setPendingChoice] = useState<{
    matchId: string;
    round: number;
    move: Move;
  } | null>(null);

  const choosing = s.phase === "choose";
  const localSeatIndex = (playerNumber - 1) as 0 | 1;
  const locked = s.locked[localSeatIndex];
  const remaining = Math.max(0, (s.until - now - offset) / 1000);
  const disabled =
    !choosing || busy || locked || room.status !== "playing" || !remaining;

  const localSelectedMove =
    pendingChoice &&
    pendingChoice.matchId === s.id &&
    pendingChoice.round === s.round
      ? pendingChoice.move
      : null;

  const choose = useCallback(
    (move: Move) => {
      if (disabled) return;
      sound.playClick();
      setPendingChoice({ matchId: s.id, round: s.round, move });
      void onAction("choose", { match: s.id, round: s.round, move });
    },
    [disabled, onAction, s.id, s.round]
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 80);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement)?.closest("input,textarea,select,[contenteditable]")
      ) {
        return;
      }
      const move = moves[Number(e.key) - 1];
      if (move) choose(move);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [choose]);

  const p1Player = room.players.find((p) => p.playerNumber === 1);
  const p2Player = room.players.find((p) => p.playerNumber === 2);

  const leftName =
    localSeatIndex === 0
      ? "You"
      : p1Player?.name || "Player 1";
  const rightName =
    localSeatIndex === 1
      ? "You"
      : p2Player?.name || "Opponent";

  return (
    <RpsArenaStage
      matchId={s.id}
      round={s.round}
      phase={s.phase}
      remainingSeconds={remaining}
      leftName={leftName}
      rightName={rightName}
      leftAvatarId={p1Player?.avatar}
      rightAvatarId={p2Player?.avatar}
      leftScore={s.points[0]}
      rightScore={s.points[1]}
      leftLocked={s.locked[0]}
      rightLocked={s.locked[1]}
      localSeatIndex={localSeatIndex}
      localSelectedMove={localSelectedMove}
      history={s.history}
      canSelect={!disabled}
      onSelectMove={choose}
      modeLabel="ONLINE 1V1 · FIRST TO 5"
    />
  );
}
