"use client";

import React from "react";
import {
  Brush,
  Circle,
  Eraser,
  Minus,
  PaintBucket,
  Pencil,
  Redo2,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import { ALLOWED_REACTIONS, type DrawTool } from "@/lib/games/drawGuessEngine";
import { sound } from "@/lib/audio";

export const BRUSH_SIZES = [2, 4, 6, 8, 12, 16, 24, 32] as const;

export const DRAW_PALETTE = [
  "#090B10", // Black
  "#FFFFFF", // White
  "#64748B", // Gray
  "#EF4444", // Red
  "#F97316", // Orange
  "#FACC15", // Yellow
  "#B8F13B", // Lime
  "#22C55E", // Green
  "#06B6D4", // Cyan
  "#3B82F6", // Blue
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#78350F", // Brown
  "#FDBA74", // Skin tone light
  "#D97757", // Skin tone medium
  "#8D5524", // Skin tone deep
];

interface DrawingToolbarProps {
  canDraw: boolean;
  tool: DrawTool;
  color: string;
  size: number;
  onSelectTool: (t: DrawTool) => void;
  onSelectColor: (c: string) => void;
  onSelectSize: (s: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onReaction: (emoji: string) => void;
  reactionCooldown?: boolean;
}

const TOOL_BUTTONS: Array<{
  id: DrawTool;
  label: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "pencil", label: "Pencil", icon: Pencil },
  { id: "brush", label: "Brush", shortcut: "B", icon: Brush },
  { id: "eraser", label: "Eraser", shortcut: "E", icon: Eraser },
  { id: "fill", label: "Fill Bucket", shortcut: "F", icon: PaintBucket },
  { id: "line", label: "Line", icon: Minus },
  { id: "rect", label: "Rectangle", icon: Square },
  { id: "circle", label: "Circle", icon: Circle },
];

export function DrawingToolbar({
  canDraw,
  tool,
  color,
  size,
  onSelectTool,
  onSelectColor,
  onSelectSize,
  onUndo,
  onRedo,
  onClear,
  onReaction,
  reactionCooldown = false,
}: DrawingToolbarProps) {
  if (!canDraw) {
    return (
      <div className="rounded-[14px] bg-[#141821] border border-[#29303D] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold text-[#A5ADBD]">
          React to the artwork:
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {ALLOWED_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              disabled={reactionCooldown}
              onClick={() => {
                sound.playReaction();
                onReaction(emoji);
              }}
              aria-label={`React ${emoji}`}
              className="w-9 h-9 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] hover:border-[#B8F13B]/50 flex items-center justify-center text-base transition-transform hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] bg-[#141821] border border-[#29303D] p-2 sm:p-2.5 flex flex-col gap-2 shrink-0">
      {/* Row 1: Tools + History + Brush Size Preview */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {TOOL_BUTTONS.map((tb) => {
            const Icon = tb.icon;
            const active = tool === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectTool(tb.id);
                }}
                title={tb.shortcut ? `${tb.label} (${tb.shortcut})` : tb.label}
                aria-label={tb.label}
                aria-pressed={active}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? "bg-[#B8F13B] border-[#B8F13B] text-[#090B10]"
                    : "bg-[#1B202C] border-[#29303D] text-[#A5ADBD] hover:text-white hover:bg-[#232A38]"
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        {/* Size pills + preview dot */}
        <div className="flex items-center gap-1 flex-wrap">
          {BRUSH_SIZES.map((s) => {
            const active = size === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectSize(s);
                }}
                title={`${s}px`}
                aria-label={`Brush size ${s}px`}
                className={`min-w-[30px] h-8 px-1.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                  active
                    ? "bg-[#B8F13B]/20 border-[#B8F13B] text-[#B8F13B]"
                    : "bg-[#1B202C] border-[#29303D] text-[#A5ADBD] hover:text-white"
                }`}
              >
                <span
                  className="rounded-full bg-current block"
                  style={{
                    width: `${Math.max(3, Math.min(18, Math.round(s * 0.55 + 2)))}px`,
                    height: `${Math.max(3, Math.min(18, Math.round(s * 0.55 + 2)))}px`,
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Undo / Redo / Clear */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onUndo();
            }}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="w-9 h-9 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-[#F5F7FA] flex items-center justify-center cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onRedo();
            }}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="w-9 h-9 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-[#F5F7FA] flex items-center justify-center cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClear();
            }}
            title="Clear Canvas"
            aria-label="Clear canvas"
            className="w-9 h-9 rounded-xl bg-[#F87171]/12 hover:bg-[#F87171]/22 border border-[#F87171]/35 text-[#F87171] flex items-center justify-center cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Row 2: Color Swatches + Custom Color Picker */}
      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[#29303D]/80">
        {DRAW_PALETTE.map((hex) => {
          const active = color.toLowerCase() === hex.toLowerCase() && tool !== "eraser";
          return (
            <button
              key={hex}
              type="button"
              onClick={() => {
                sound.playClick();
                onSelectColor(hex);
                if (tool === "eraser") onSelectTool("brush");
              }}
              aria-label={`Color ${hex}`}
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg border transition-transform cursor-pointer ${
                active
                  ? "border-[#B8F13B] ring-2 ring-[#B8F13B]/40 scale-110"
                  : "border-[#29303D] hover:scale-105"
              }`}
              style={{ backgroundColor: hex }}
            />
          );
        })}

        <label
          title="Custom color"
          className="ml-auto flex items-center gap-1.5 px-2 h-7 rounded-lg bg-[#1B202C] border border-[#29303D] text-[11px] font-semibold text-[#A5ADBD] cursor-pointer hover:text-white"
        >
          <span>Custom</span>
          <input
            type="color"
            value={color}
            onChange={(e) => {
              onSelectColor(e.target.value);
              if (tool === "eraser") onSelectTool("brush");
            }}
            aria-label="Custom color picker"
            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
          />
        </label>
      </div>
    </div>
  );
}
