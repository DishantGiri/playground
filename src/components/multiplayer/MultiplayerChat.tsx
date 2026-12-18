"use client";

import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import type { Player, QuickMessage } from "@/lib/multiplayerStore";
import { AVATAR_REACTION_EMOJIS } from "@/types/multiplayer";
import { PlayerAvatar } from "./PlayerAvatar";

export { TemporaryGameChat } from "./TemporaryGameChat";

export interface MultiplayerChatProps {
  messages: QuickMessage[];
  players: Player[];
  myPlayerNumber: number;
  disabled?: boolean;
  onSend: (text: string) => void;
  onReactAvatar?: (emoji: string) => void;
  placeholder?: string;
  className?: string;
}

/**
 * Embedded multiplayer chat panel with 26px animated sender avatars,
 * consecutive-message grouping, timestamps, and quick emoji reactions.
 */
export function MultiplayerChat({
  messages,
  players,
  myPlayerNumber,
  disabled = false,
  onSend,
  onReactAvatar,
  placeholder = "Say hello...",
  className = "",
}: MultiplayerChatProps) {
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const avatarFor = (playerNumber: number) =>
    players.find((p) => p.playerNumber === playerNumber)?.avatar;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || disabled) return;
    onSend(clean);
    setText("");
  };

  return (
    <div
      className={[
        "flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-[#29303D] bg-[#141821]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 space-y-1.5 overflow-y-auto bg-[#090B10]/45 p-3"
      >
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#8993A5]">
            No messages yet. Say hello to the lobby!
          </p>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.sender === myPlayerNumber;
            const prev = idx > 0 ? messages[idx - 1] : null;
            const grouped = Boolean(prev && prev.sender === msg.sender);
            const timeStr = new Date(msg.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={msg.id}
                className={[
                  "flex items-end gap-2",
                  isMe ? "flex-row-reverse" : "flex-row",
                  grouped ? "mt-0.5" : "mt-1.5",
                ].join(" ")}
              >
                {!grouped ? (
                  <PlayerAvatar
                    avatarId={avatarFor(msg.sender)}
                    name={isMe ? "You" : msg.senderName}
                    size={26}
                    isYou={isMe}
                  />
                ) : (
                  <span className="w-[26px] shrink-0" />
                )}

                <div className={`flex max-w-[82%] flex-col ${isMe ? "items-end" : "items-start"}`}>
                  {!grouped ? (
                    <div className="mb-0.5 flex items-center gap-1.5 px-1 text-[10px] text-[#94A3B8]">
                      <span>{isMe ? "You" : msg.senderName}</span>
                      <span className="font-mono text-[9px] text-[#64748B]">{timeStr}</span>
                    </div>
                  ) : null}
                  <div
                    className={[
                      "rounded-2xl px-3 py-1.5 text-xs leading-relaxed break-words",
                      isMe
                        ? "rounded-br-sm bg-[#BEF43E] font-semibold text-[#090B10]"
                        : "rounded-bl-sm border border-[#29303D] bg-[#1B202C] text-[#F5F7FA]",
                    ].join(" ")}
                  >
                    {msg.text}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Emoji Reactions */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-[#29303D] bg-[#0E1118] px-2.5 py-1.5 scrollbar-none">
        {AVATAR_REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            disabled={disabled}
            onClick={() => {
              onSend(emoji);
              onReactAvatar?.(emoji);
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm transition-colors hover:bg-[#1B202C] disabled:opacity-40"
            title={`React with ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      <form
        onSubmit={submit}
        className="flex items-center gap-2 border-t border-[#29303D] bg-[#141821] p-2.5"
      >
        <input
          type="text"
          maxLength={160}
          disabled={disabled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={disabled ? "Muted by host" : placeholder}
          className="min-w-0 flex-1 rounded-xl border border-[#29303D] bg-[#0E1118] px-3 py-2 text-xs text-[#F5F7FA] placeholder:text-[#64748B] focus:border-[#BEF43E] focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          aria-label="Send message"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#BEF43E] text-[#090B10] transition-colors hover:bg-[#CCFF55] disabled:opacity-40"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
