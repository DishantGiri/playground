import { NextResponse } from "next/server";
import { joinRoom } from "@/lib/multiplayerStore";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const roomCode: string = body.roomCode || "";
    const playerName: string = body.playerName || "Player 2";
    const clientId: string | undefined = body.clientId;
    const playerToken: string | undefined = body.playerToken;
    const avatar: string | undefined = body.avatar;

    if (!roomCode.trim()) {
      return NextResponse.json(
        { success: false, error: "Please enter a room code or paste an invite link." },
        { status: 400 }
      );
    }

    const result = joinRoom(roomCode, playerName, {
      reconnectOnly: body.reconnectOnly === true,
      clientId,
      playerToken,
      avatar,
      spectator: body.spectator === true,
    });

    if (!result.success || !result.room) {
      const isNotFound = result.error?.toLowerCase().includes("not found");
      return NextResponse.json(
        { success: false, error: result.error || "Could not join room." },
        { status: isNotFound ? 404 : 400 }
      );
    }

    return NextResponse.json({
      success: true,
      room: result.room,
      playerToken: result.playerToken,
      playerNumber: result.playerNumber || 2,
      reconnected: result.reconnected || false,
      serverTime: Date.now(),
    });
  } catch (error) {
    console.error("Join room error:", error);
    return NextResponse.json(
      { success: false, error: "Server error while joining room. Please retry." },
      { status: 500 }
    );
  }
}
