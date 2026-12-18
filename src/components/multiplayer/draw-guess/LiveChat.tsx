"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, MessageSquare, Send, Smile, Volume2, VolumeX } from "lucide-react";
import type { DrawGuessFeedMessage } from "@/lib/games/drawGuessEngine";
import type { Player } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";

const QUICK_EMOJIS = ["👍", "😂", "❤️", "🔥", "👏", "🤯", "🎉", "👀", "🎨", "🤔"];

interface LiveChatProps {
  feed: DrawGuessFeedMessage[];
  players: Player[];
  mySeat: number;
  isDrawer: boolean;
  hasSolved: boolean;
  isMutedByHost: boolean;
  chatSoundMuted: boolean;
  privateNotice: { kind: "close" | "spoiler"; message: string } | null;
  onToggleChatSound: () => void;
  onSendMessage: (text: string) => void;
}

export function LiveChat({
  feed,
  players,
  mySeat,
  isDrawer,
  hasSolved,
  isMutedByHost,
  chatSoundMuted,
  privateNotice,
  onToggleChatSound,
  onSendMessage,
}: LiveChatProps) {
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [seenLen, setSeenLen] = useState(feed.length);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const playerName = (seat?: number, fallback?: string) => {
    if (fallback) return fallback;
    if (seat === undefined) return "";
    return players.find((p) => p.playerNumber === seat)?.name || "Player";
  };

  const playerAvatar = (seat?: number) =>
    seat === undefined ? undefined : players.find((p) => p.playerNumber === seat)?.avatar;

  useEffect(() => {
    const box = scrollBoxRef.current;
    if (!box) return;
    if (isAtBottom) {
      box.scrollTop = box.scrollHeight;
      queueMicrotask(() => setSeenLen(feed.length));
    }
  }, [feed.length, isAtBottom]);

  const unreadWhileScrolled = isAtBottom ? 0 : Math.max(0, feed.length - seenLen);

  // Mobile VisualViewport adjustment to ensure chat input stays accessible above soft keyboard
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const handleResize = () => {
      if (document.activeElement === inputRef.current && scrollBoxRef.current) {
        scrollBoxRef.current.scrollTop = scrollBoxRef.current.scrollHeight;
      }
    };
    vv.addEventListener("resize", handleResize);
    return () => vv.removeEventListener("resize", handleResize);
  }, []);

  const handleScroll = () => {
    const box = scrollBoxRef.current;
    if (!box) return;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 28;
    setIsAtBottom(nearBottom);
    if (nearBottom) setSeenLen(feed.length);
  };

  const scrollToLatest = () => {
    const box = scrollBoxRef.current;
    if (!box) return;
    box.scrollTop = box.scrollHeight;
    setIsAtBottom(true);
    setSeenLen(feed.length);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || isMutedByHost) return;
    onSendMessage(cleaned);
    setText("");
    setEmojiOpen(false);
    scrollToLatest();
  };

  const placeholderText = isMutedByHost
    ? "Muted by host"
    : isDrawer
      ? "Chat (word blocked)…"
      : hasSolved
        ? "Chat with players…"
        : "Type your guess…";

  return (
    <aside
      aria-label="Live game chat and guesses"
      className="relative h-full min-h-0 flex flex-col rounded-[16px] bg-[#141821] border border-[#29303D] overflow-hidden"
    >
      {/* Header */}
      <div className="px-3 py-2.5 border-b border-[#29303D] flex items-center justify-between gap-2 shrink-0 bg-[#1B202C]/60">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-[#B8F13B] shrink-0" />
          <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#F5F7FA] truncate">
            Live Chat
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[11px] font-bold text-[#34D399]">
            {players.filter((p) => p.connected !== false).length} online
          </span>
          <button
            type="button"
            onClick={onToggleChatSound}
            title={chatSoundMuted ? "Enable chat sound" : "Mute chat sound"}
            aria-label={chatSoundMuted ? "Enable chat sound" : "Mute chat sound"}
            className="w-7 h-7 rounded-lg bg-[#141821] hover:bg-[#232A38] border border-[#29303D] text-[#A5ADBD] flex items-center justify-center cursor-pointer"
          >
            {chatSoundMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#B8F13B]" />
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Feed */}
      <div
        ref={scrollBoxRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5 text-xs scrollbar-thin"
      >
        {feed.map((msg, idx) => {
          const sender = playerName(msg.seat, msg.senderName);
          if (msg.kind === "correct") {
            return (
              <div
                key={msg.id}
                className="px-2.5 py-1.5 rounded-xl bg-[#34D399]/14 border border-[#34D399]/35 text-[#34D399] font-semibold flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <PlayerAvatar
                    avatarId={playerAvatar(msg.seat)}
                    name={sender}
                    size={24}
                    hasGuessed
                  />
                  <span className="truncate">
                    <strong className="font-bold">{sender}</strong> {msg.text}
                  </span>
                </div>
                {msg.points ? (
                  <span className="font-mono text-[11px] font-black shrink-0">
                    +{msg.points}
                  </span>
                ) : null}
              </div>
            );
          }

          if (msg.kind === "system" || msg.kind === "join" || msg.kind === "leave") {
            return (
              <div
                key={msg.id}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium ${
                  msg.kind === "join"
                    ? "text-[#34D399]"
                    : msg.kind === "leave"
                      ? "text-[#F87171]"
                      : "text-[#FBBF24] bg-[#FBBF24]/8"
                }`}
              >
                {sender ? <strong>{sender} </strong> : null}
                <span>{msg.text}</span>
              </div>
            );
          }

          const isMe = msg.seat === mySeat;
          const prev = idx > 0 ? feed[idx - 1] : null;
          const groupedWithPrev = Boolean(
            prev &&
              prev.kind === "chat" &&
              prev.seat !== undefined &&
              prev.seat === msg.seat
          );

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2 ${groupedWithPrev ? "mt-0.5" : "mt-1"}`}
            >
              {!groupedWithPrev ? (
                <PlayerAvatar
                  avatarId={playerAvatar(msg.seat)}
                  name={sender}
                  size={24}
                  isYou={isMe}
                  className="mt-0.5"
                />
              ) : (
                <span className="w-[24px] shrink-0" />
              )}
              <div
                className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-xl break-words ${
                  isMe
                    ? "bg-[#1B202C] border border-[#29303D]"
                    : "bg-[#090B10]/55 border border-[#29303D]/60"
                }`}
              >
                {!groupedWithPrev && (
                  <span className={`font-bold mr-1.5 ${isMe ? "text-[#B8F13B]" : "text-[#F5F7FA]"}`}>
                    {sender}:
                  </span>
                )}
                <span className="text-[#E2E8F0]">{msg.text}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Private Feedback Banner ("Close guess!" / "Spoiler blocked") */}
      {privateNotice && (
        <div
          className={`mx-2.5 mb-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-center border ${
            privateNotice.kind === "close"
              ? "bg-[#FBBF24]/15 border-[#FBBF24]/40 text-[#FBBF24]"
              : "bg-[#F87171]/15 border-[#F87171]/40 text-[#F87171]"
          }`}
        >
          {privateNotice.message}
        </div>
      )}

      {/* Jump to latest pill when scrolled up */}
      {unreadWhileScrolled > 0 && !isAtBottom && (
        <button
          type="button"
          onClick={scrollToLatest}
          className="absolute bottom-14 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#B8F13B] text-[#090B10] text-[11px] font-extrabold shadow-lg flex items-center gap-1 cursor-pointer"
        >
          <ArrowDown className="w-3 h-3" />
          <span>{unreadWhileScrolled} new</span>
        </button>
      )}

      {/* Emoji Popover */}
      {emojiOpen && (
        <div className="mx-2 mb-1 p-1.5 rounded-xl bg-[#1B202C] border border-[#29303D] flex flex-wrap gap-1">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => {
                setText((t) => (t + em).slice(0, 120));
                inputRef.current?.focus();
              }}
              className="w-7 h-7 rounded-lg hover:bg-[#29303D] flex items-center justify-center text-sm cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-2 border-t border-[#29303D] bg-[#1B202C]/70 flex items-center gap-1.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => setEmojiOpen((v) => !v)}
          aria-label="Emoji picker"
          className="w-9 h-9 rounded-xl bg-[#141821] hover:bg-[#232A38] border border-[#29303D] text-[#A5ADBD] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Smile className="w-4 h-4" />
        </button>

        <div className="relative flex-1 min-w-0">
          <input
            ref={inputRef}
            type="text"
            maxLength={120}
            disabled={isMutedByHost}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholderText}
            className="w-full h-9 px-3 rounded-xl bg-[#090B10] border border-[#29303D] focus:border-[#B8F13B] focus:outline-none text-xs font-medium text-[#F5F7FA] placeholder-[#64748B] disabled:opacity-50"
          />
          {text.length >= 90 && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[9px] text-[#FBBF24]">
              {120 - text.length}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={!text.trim() || isMutedByHost}
          aria-label="Send guess or message"
          className="w-9 h-9 rounded-xl bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
