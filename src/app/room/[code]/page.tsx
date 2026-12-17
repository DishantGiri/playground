import { RoomSessionView } from "@/components/multiplayer/RoomSessionView";

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params;
  return <RoomSessionView roomCode={code} />;
}
