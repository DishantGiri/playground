"use client";

import React, { useState, useMemo } from "react";
import { Copy, Check, Share2, QrCode, Link2 } from "lucide-react";
import { sound } from "@/lib/audio";
import { generateQrMatrix } from "@/lib/qr";

interface InviteFriendsProps {
  roomCode: string;
  gameTitle?: string;
}

export function InviteFriends({ roomCode, gameTitle }: InviteFriendsProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const siteOrigin =
    process.env.NEXT_PUBLIC_SITE_URL || "https://boardgames.work.gd";

  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/room/${roomCode}`
      : `${siteOrigin}/room/${roomCode}`;

  const qrMatrix = useMemo(() => {
    if (!showQr) return null;
    return generateQrMatrix(inviteUrl);
  }, [showQr, inviteUrl]);

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copyCode = async () => {
    sound.playClick();
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {}
  };

  const copyLink = async () => {
    sound.playClick();
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {}
  };

  const handleNativeShare = async () => {
    sound.playClick();
    if (!canNativeShare) {
      copyLink();
      return;
    }
    try {
      await navigator.share({
        title: `Join my ${gameTitle || "Multiplayer"} room`,
        text: `Join room ${roomCode} to play ${gameTitle || "with me"}!`,
        url: inviteUrl,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  return (
    <div className="rounded-2xl bg-[#0B0D12] border border-[#2B303B] p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA] block">
            Room Code
          </span>
          <div className="flex items-center gap-2.5 mt-1">
            <span className="font-mono text-2xl sm:text-3xl font-bold tracking-[0.2em] text-[#BEF43E]">
              {roomCode.split("").join(" ")}
            </span>
            <button
              type="button"
              onClick={copyCode}
              className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[#171A22] hover:bg-[#242935] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer btn-tactile"
              title="Copy room code"
            >
              {copiedCode ? (
                <>
                  <Check className="w-4 h-4 text-[#22C55E]" />
                  <span className="text-[#22C55E]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#A1A1AA]" />
                  <span className="hidden sm:inline">Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={copyLink}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer btn-tactile"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-[#22C55E]" />
                <span className="text-[#22C55E]">Link Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4 text-[#BEF43E]" />
                <span>Invite Friend</span>
              </>
            )}
          </button>

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#171A22] hover:bg-[#242935] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer btn-tactile"
            >
              <Share2 className="w-4 h-4 text-[#BEF43E]" />
              <span>Share</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowQr((v) => !v);
            }}
            aria-label="Toggle invite QR code"
            className={`min-w-[44px] min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer btn-tactile ${
              showQr
                ? "bg-[#1D212B] border-[#BEF43E] text-[#BEF43E]"
                : "bg-[#171A22] hover:bg-[#242935] border-[#2B303B] text-[#A1A1AA]"
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span className="hidden sm:inline">QR</span>
          </button>
        </div>
      </div>

      {showQr && qrMatrix && (
        <div className="pt-3 border-t border-[#2A3140] flex flex-col sm:flex-row items-center gap-4">
          <div className="p-2.5 rounded-xl bg-white shrink-0">
            <svg
              width={120}
              height={120}
              viewBox={`0 0 ${qrMatrix.length + 2} ${qrMatrix.length + 2}`}
              role="img"
              aria-label={`QR code for room ${roomCode}`}
            >
              <rect width="100%" height="100%" fill="#FFFFFF" />
              {qrMatrix.map((row, r) =>
                row.map((cell, c) =>
                  cell ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + 1}
                      y={r + 1}
                      width={1}
                      height={1}
                      fill="#090B10"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
          <div className="text-xs text-[#94A3B8] space-y-1 text-center sm:text-left">
            <p className="font-semibold text-[#F8FAFC]">Scan on a second phone</p>
            <p>Opens the invite link directly so your friend joins in one tap.</p>
            <p className="font-mono text-[11px] text-[#818CF8] break-all">{inviteUrl}</p>
          </div>
        </div>
      )}
    </div>
  );
}
