"use client";

import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, X, Clock } from "lucide-react";
import { Player, QuickMessage } from "@/lib/multiplayerStore";
import { AVATAR_REACTION_EMOJIS } from "@/types/multiplayer";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import { sound } from "@/lib/audio";

interface Props {
  messages: QuickMessage[];
  playerNumber: number;
  playerName: string;
  opponentName: string;
  players?: Player[];
  onSendMessage: (text: string) => void;
  onReactAvatar?: (emoji: string) => void;
  defaultOpen?: boolean;
  isOpenControlled?: boolean;
  onToggleControlled?: (open: boolean) => void;
}

const PRESET_TAUNTS = [
  "Nice move!",
  "Good luck!",
  "Rematch?",
  "Close one!",
  "GG!",
  "Hello!",
];

const EMOJI_BUTTONS = AVATAR_REACTION_EMOJIS;

export function TemporaryGameChat({
  messages,
  playerNumber,
  opponentName,
  players = [],
  onSendMessage,
  onReactAvatar,
  defaultOpen = false,
  isOpenControlled,
  onToggleControlled,
}: Props) {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);
  const isOpen = isOpenControlled !== undefined ? isOpenControlled : internalIsOpen;

  const [inputText, setInputText] = useState("");
  const [latestToast, setLatestToast] = useState<QuickMessage | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const chatScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const prevMessagesCountRef = useRef<number>(0);
  const lastProcessedMsgId = useRef<string | null>(null);

  const setIsOpen = (nextState: boolean) => {
    if (onToggleControlled) {
      onToggleControlled(nextState);
    } else {
      setInternalIsOpen(nextState);
    }
  };

  useEffect(() => {
    if (isOpen && chatScrollContainerRef.current) {
      const count = messages?.length || 0;
      if (count > 0 && count !== prevMessagesCountRef.current) {
        prevMessagesCountRef.current = count;
        chatScrollContainerRef.current.scrollTop = chatScrollContainerRef.current.scrollHeight;
      }
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!messages || messages.length === 0) return;
    const latest = messages[messages.length - 1];

    if (latest && latest.id !== lastProcessedMsgId.current) {
      lastProcessedMsgId.current = latest.id;

      if (latest.sender !== playerNumber) {
        const showTimer = setTimeout(() => {
          setLatestToast(latest);
          sound.playTurnChime();
          if (!isOpen) {
            setUnreadCount((prev) => prev + 1);
          }
        }, 0);

        const hideTimer = setTimeout(() => {
          setLatestToast(null);
        }, 4000);
        return () => {
          clearTimeout(showTimer);
          clearTimeout(hideTimer);
        };
      }
    }
  }, [messages, playerNumber, isOpen]);

  const handleToggleOpen = () => {
    sound.playClick();
    if (!isOpen) {
      setUnreadCount(0);
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;
    sound.playClick();
    onSendMessage(trimmed);
    setInputText("");
  };

  const handleQuickEmote = (text: string) => {
    sound.playClick();
    onSendMessage(text);
    if ((EMOJI_BUTTONS as readonly string[]).includes(text)) {
      onReactAvatar?.(text);
    }
  };

  const getSenderAvatar = (senderNumber: number) =>
    players.find((p) => p.playerNumber === senderNumber)?.avatar;

  return (
    <div className="fixed bottom-4 right-4 z-40 select-none flex flex-col items-end pointer-events-auto">
      {!isOpen && latestToast && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setUnreadCount(0);
            setLatestToast(null);
          }}
          className="mb-2.5 p-3 rounded-2xl bg-[#202632] border border-[#BEF43E]/35 text-[#F8FAFC] shadow-2xl flex items-center gap-3 cursor-pointer max-w-[300px] text-left"
        >
          <PlayerAvatar
            avatarId={getSenderAvatar(latestToast.sender)}
            name={latestToast.senderName}
            size={32}
          />
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-[#94A3B8] block truncate">
              {latestToast.senderName}
            </span>
            <p className="text-xs font-semibold text-[#F8FAFC] truncate">
              {latestToast.text}
            </p>
          </div>
        </button>
      )}

      {isOpen ? (
        <div className="w-80 sm:w-96 max-w-[calc(100vw-2rem)] h-[440px] max-h-[calc(100dvh-6rem)] rounded-[20px] border border-[#2A3140] bg-[#171B24] shadow-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-[#10131A] border-b border-[#2A3140] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#818CF8]/15 border border-[#818CF8]/30 text-[#818CF8] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-display font-bold text-[#F8FAFC] block">
                  Match Chat
                </span>
                <span className="text-[11px] text-[#94A3B8] block truncate">
                  vs {opponentName || "Opponent"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-[#202632] text-[#94A3B8] hover:text-[#F8FAFC] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Minimize chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3.5 py-1.5 bg-[#202632] border-b border-[#2A3140] text-[11px] text-[#94A3B8] flex items-center gap-1.5 shrink-0">
            <Clock className="w-3 h-3 text-[#FBBF24] shrink-0" />
            <span className="truncate">Ephemeral session chat</span>
          </div>

          <div
            ref={chatScrollContainerRef}
            className="p-3.5 space-y-2.5 flex-1 min-h-0 overflow-y-auto bg-[#090B10]/50"
          >
            {messages.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#94A3B8] space-y-1">
                <p className="font-semibold text-[#F8FAFC]">No messages yet</p>
                <p>Send a quick emote or message below.</p>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isMe = msg.sender === playerNumber;
                const prev = idx > 0 ? messages[idx - 1] : null;
                const groupedWithPrev = Boolean(prev && prev.sender === msg.sender);
                const formattedTime = new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : "flex-row"} ${
                      groupedWithPrev ? "mt-0.5" : "mt-1.5"
                    }`}
                  >
                    {!groupedWithPrev ? (
                      <PlayerAvatar
                        avatarId={getSenderAvatar(msg.sender)}
                        name={isMe ? "You" : msg.senderName}
                        size={26}
                        isYou={isMe}
                      />
                    ) : (
                      <span className="w-[26px] shrink-0" />
                    )}

                    <div className={`flex max-w-[78%] flex-col ${isMe ? "items-end" : "items-start"}`}>
                      {!groupedWithPrev ? (
                        <div className="mb-0.5 flex items-center gap-1.5 px-1 text-[10px] text-[#94A3B8]">
                          <span>{isMe ? "You" : msg.senderName}</span>
                          <span className="font-mono text-[9px] text-[#64748B]">{formattedTime}</span>
                        </div>
                      ) : null}
                      <div
                        className={`rounded-2xl px-3.5 py-2 text-xs font-medium leading-relaxed ${
                          isMe
                            ? "bg-[#BEF43E] text-[#090B10] rounded-br-sm font-semibold"
                            : "bg-[#202632] text-[#F8FAFC] border border-[#2A3140] rounded-bl-sm"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="px-3 py-1.5 bg-[#10131A] border-t border-[#2A3140] flex items-center gap-1 overflow-x-auto scrollbar-none shrink-0">
            {EMOJI_BUTTONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleQuickEmote(emoji)}
                className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-[#202632] text-sm flex items-center justify-center shrink-0 cursor-pointer btn-tactile"
                title={`Send ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="px-3 py-1.5 bg-[#10131A] border-t border-[#2A3140] flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
            {PRESET_TAUNTS.map((taunt) => (
              <button
                key={taunt}
                type="button"
                onClick={() => handleQuickEmote(taunt)}
                className="px-2.5 py-1 rounded-lg bg-[#171B24] hover:bg-[#202632] text-[#F8FAFC] border border-[#2A3140] text-[11px] font-semibold shrink-0 cursor-pointer btn-tactile"
              >
                {taunt}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="p-2.5 bg-[#171B24] border-t border-[#2A3140] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              maxLength={160}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Message opponent..."
              className="flex-1 min-h-[44px] text-xs font-medium px-3 rounded-xl bg-[#10131A] border border-[#2A3140] focus:border-[#A3E635] focus:outline-none text-[#F8FAFC]"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              aria-label="Send message"
              className="min-w-[44px] min-h-[44px] px-3.5 rounded-xl font-bold text-xs bg-[#A3E635] hover:bg-[#BEF264] text-[#090B10] disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleToggleOpen}
          className="min-h-[46px] flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#171B24] hover:bg-[#202632] text-[#F8FAFC] border border-[#2A3140] shadow-xl transition-all cursor-pointer btn-tactile"
          title="Open Match Chat"
        >
          <div className="relative flex items-center justify-center">
            <MessageSquare className="w-4 h-4 text-[#818CF8]" />
            {unreadCount > 0 && (
              <span className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-[#A3E635] text-[#090B10] font-mono font-bold text-[10px] flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>
          <span className="text-xs font-display font-bold">Chat</span>
        </button>
      )}
    </div>
  );
}
