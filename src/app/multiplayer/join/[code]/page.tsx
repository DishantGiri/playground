import type { Metadata } from "next";
import { RoomSessionView } from "@/components/multiplayer/RoomSessionView";

export const metadata: Metadata = {
  title: "Join Multiplayer Room | Bored?",
  description: "Join an active friend room invite on Bored?.",
  robots: {
    index: false,
    follow: false,
  },
};

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function MultiplayerJoinPage({ params }: PageProps) {
  const { code } = await params;
  return <RoomSessionView roomCode={code} />;
}
