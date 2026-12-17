import { RoomSessionView } from "@/components/multiplayer/RoomSessionView";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function MultiplayerJoinPage({ params }: PageProps) {
  const { code } = await params;
  return <RoomSessionView roomCode={code} />;
}
