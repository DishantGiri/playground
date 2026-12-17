import { NextResponse } from "next/server";
import {
  createRoom,
  getRoom,
  listOpenRooms,
  getMultiplayerStats,
  MultiplayerGameType,
  CustomRoomOptions,
  VALID_GAME_TYPES,
} from "@/lib/multiplayerStore";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawGameType = body.gameType;
    const gameType: MultiplayerGameType = VALID_GAME_TYPES.includes(rawGameType)
      ? rawGameType
      : "dots-and-boxes";
    const hostName: string = body.playerName || "Player 1";
    const customCode: string | undefined = body.preferredCode;
    const customOptions: CustomRoomOptions | undefined = body.customOptions || body.config;
    const clientId: string | undefined = body.clientId;
    const avatar: string | undefined = body.avatar;

    const { room, playerToken } = createRoom(
      gameType,
      hostName,
      customCode,
      customOptions,
      { clientId, avatar }
    );

    return NextResponse.json({
      success: true,
      room,
      playerToken,
      playerNumber: 1,
      serverTime: Date.now(),
    });
  } catch (error) {
    console.error("Create room error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create multiplayer room" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const mode = searchParams.get("mode");
  const gameType = searchParams.get("gameType") as MultiplayerGameType | null;

  if (mode === "open" || !code) {
    const openRooms = listOpenRooms(gameType || undefined);
    const stats = getMultiplayerStats();
    return NextResponse.json({
      success: true,
      rooms: openRooms,
      stats,
      serverTime: Date.now(),
    });
  }

  const { room, error } = getRoom(code);
  if (error || !room) {
    return NextResponse.json(
      { success: false, error: error || "Room not found. Check your code and try again." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    code: room.code,
    name: room.name,
    gameType: room.gameType,
    status: room.status,
    playerCount: room.players.length,
    maxPlayers: room.maxPlayers,
    hostName: room.players[0]?.name || "Host",
    hostAvatar: room.players[0]?.avatar,
    isPublic: room.isPublic,
    customOptions: room.customOptions,
    serverTime: Date.now(),
  });
}
