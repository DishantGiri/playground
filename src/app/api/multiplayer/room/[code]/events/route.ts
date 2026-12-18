import {
  roomSeat,
  getRoom,
  subscribeToRoom,
  setPlayerConnection,
  extractRoomCode,
} from "@/lib/multiplayerStore";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ code: string }>;
}

export async function GET(req: Request, { params }: RouteParams) {
  const { code } = await params;
  const normalizedCode = extractRoomCode(code);
  const { searchParams } = new URL(req.url);
  const playerToken = searchParams.get("token") || undefined;

  const initial = getRoom(normalizedCode, playerToken);
  if (initial.error || !initial.room) {
    return new Response(
      JSON.stringify({ success: false, error: initial.error || "Room not found" }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  if (playerToken) {
    setPlayerConnection(normalizedCode, playerToken, true);
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const sendEvent = (data: object) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ ...data, playerNumber: roomSeat(normalizedCode, playerToken) })}\n\n`));
        } catch {
          // Stream closed
        }
      };

      // Send initial snapshot immediately
      const latest = getRoom(normalizedCode, playerToken);
      if (latest.room) {
        sendEvent({
          type: "room_update",
          room: latest.room,
          serverTime: Date.now(),
        });
      }

      unsubscribe = subscribeToRoom(normalizedCode, (event) => {
        sendEvent(event);
      }, playerToken);

      // Keepalive heartbeat + timer check every 4 seconds
      heartbeat = setInterval(() => {
        const snapshot = getRoom(normalizedCode, playerToken);
        if (!snapshot.room) {
          sendEvent({ type: "room_closed", serverTime: Date.now() });
          if (heartbeat) clearInterval(heartbeat);
          if (unsubscribe) unsubscribe();
          try {
            controller.close();
          } catch {}
          return;
        }
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          if (heartbeat) clearInterval(heartbeat);
          if (unsubscribe) unsubscribe();
        }
      }, 4000);

      req.signal.addEventListener("abort", () => {
        if (heartbeat) clearInterval(heartbeat);
        if (unsubscribe) unsubscribe();
        if (playerToken) {
          setPlayerConnection(normalizedCode, playerToken, false);
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      if (unsubscribe) unsubscribe();
      if (playerToken) {
        setPlayerConnection(normalizedCode, playerToken, false);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
