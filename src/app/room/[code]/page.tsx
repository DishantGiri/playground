import type { Metadata } from "next";
import { RoomSessionView } from "@/components/multiplayer/RoomSessionView";

export const metadata: Metadata = {
  title: "Multiplayer Room | Bored?",
  description: "Join a live multiplayer room on Bored?.",
  robots: {
    index: false,
    follow: false,
  },
};

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params;
  return <RoomSessionView roomCode={code} />;
}
