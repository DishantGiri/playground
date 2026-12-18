export const AVATAR_REACTION_EMOJIS = ["😂", "❤️", "👍", "🔥", "👏", "😭", "😎"] as const;
export type AvatarReactionEmoji = (typeof AVATAR_REACTION_EMOJIS)[number];

export type AvatarStatusAnimation =
  | "idle"
  | "ready"
  | "turn"
  | "correct"
  | "wrong"
  | "winner"
  | "bounce"
  | "jump"
  | "shake";

export interface MultiplayerPlayer {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  rank: number;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  isCurrentTurn: boolean;
  hasGuessed?: boolean;
  isSpectator?: boolean;
}
