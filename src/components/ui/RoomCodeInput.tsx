"use client";

import React, { useRef, useEffect, useState } from "react";
import { extractRoomCodeClient } from "@/lib/playerIdentity";

interface RoomCodeInputProps {
  value: string;
  onChange: (normalizedCode: string) => void;
  autoFocus?: boolean;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  id?: string;
}

export function RoomCodeInput({
  value,
  onChange,
  autoFocus = false,
  disabled = false,
  error,
  placeholder = "2749",
  id = "room-code-input",
}: RoomCodeInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const normalized = extractRoomCodeClient(raw);
    onChange(normalized);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (pasted) {
      e.preventDefault();
      onChange(extractRoomCodeClient(pasted));
    }
  };

  const clean = value || "";
  const isExtendedCode = clean.length > 4;
  const activeIndex = Math.min(clean.length, 3);

  return (
    <div className="space-y-2">
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative select-none"
      >
        {/* Visual 4-box PIN display (or extended capsule if >4 alphanumeric custom code) */}
        {!isExtendedCode ? (
          <div className="grid grid-cols-4 gap-2.5">
            {[0, 1, 2, 3].map((idx) => {
              const char = clean[idx];
              const isCurrent = focused && idx === activeIndex;
              return (
                <div
                  key={idx}
                  aria-hidden="true"
                  className={`h-14 rounded-2xl bg-[#0B0D12] border-2 flex items-center justify-center font-mono text-2xl font-bold transition-all duration-150 ${
                    error
                      ? "border-[#F87171] text-[#F87171]"
                      : isCurrent
                      ? "border-[#BEF43E] text-white ring-2 ring-[#BEF43E]/25"
                      : char
                      ? "border-[#3D4454] text-white"
                      : "border-[#2B303B] text-[#525866]"
                  }`}
                >
                  {char || placeholder[idx] || ""}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            aria-hidden="true"
            className={`w-full h-14 px-4 rounded-2xl bg-[#0B0D12] border-2 flex items-center justify-center font-mono text-2xl font-bold tracking-[0.22em] text-white ${
              error ? "border-[#F87171]" : focused ? "border-[#BEF43E]" : "border-[#2B303B]"
            }`}
          >
            {clean}
          </div>
        )}

        {/* Single accessible underlying input covering the entire area */}
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-label="4-digit room code or invite link"
          disabled={disabled}
          value={clean}
          onChange={handleChange}
          onPaste={handlePaste}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-invalid={Boolean(error)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-text disabled:cursor-not-allowed"
        />
      </div>

      {error && (
        <p className="text-xs font-medium text-[#F87171] text-center" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
