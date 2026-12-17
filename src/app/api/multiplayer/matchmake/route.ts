import { NextResponse } from "next/server";
import * as store from "@/lib/multiplayerStore";
import { MultiplayerGameType, VALID_GAME_TYPES } from "@/lib/multiplayerStore";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawGameType = body.gameType;
    const gameType: MultiplayerGameType = VALID_GAME_TYPES.includes(rawGameType)
      ? rawGameType
      : "dots-and-boxes";
    const playerName: string = body.playerName || "Player 1";
    const clientId: string | undefined = body.clientId;
    const avatar: string | undefined = body.avatar;

    const result = store.matchmakeRoom(gameType, playerName, { clientId, avatar });

    return NextResponse.json({
      success: true,
      matched: result.matched,
      room: result.room,
      playerToken: result.playerToken,
      playerNumber: result.playerNumber,
      serverTime: Date.now(),
    });
  } catch (error: unknown) {
    console.error("Matchmaking API error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const { roomCode, playerToken } = body || {};
    if (!roomCode || !playerToken) {
      return NextResponse.json(
        { success: false, error: "Missing roomCode or playerToken" },
        { status: 400 }
      );
    }
    const result = store.cancelMatchmaking(roomCode, playerToken);
    return NextResponse.json({ success: result.success });
  } catch (error: unknown) {
    console.error("Cancel matchmaking error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
