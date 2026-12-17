"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export type GameButtonVariant = "primary" | "secondary" | "surface" | "ghost" | "danger";
export type GameButtonSize = "sm" | "md" | "lg";

interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GameButtonVariant;
  size?: GameButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

export function GameButton({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  icon,
  children,
  className = "",
  disabled,
  type = "button",
  ...props
}: GameButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 font-display font-bold tracking-tight rounded-xl select-none cursor-pointer btn-tactile disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none focus-visible:outline-2 focus-visible:outline-[#C1FA38] focus-visible:outline-offset-2";

  const variants: Record<GameButtonVariant, string> = {
    primary:
      "bg-[#C1FA38] hover:bg-[#D4FC6A] text-[#0C0E13] shadow-[0_6px_20px_-6px_rgba(193,250,56,0.45)]",
    secondary:
      "bg-[#818CF8] hover:bg-[#A5B4FC] text-[#0C0E13] shadow-[0_6px_20px_-6px_rgba(129,140,248,0.4)]",
    surface:
      "bg-[#181B23] hover:bg-[#20232C] text-[#FFFFFF] border border-[#2C303A] hover:border-[#3D4352]",
    ghost:
      "bg-transparent hover:bg-[#202632] text-[#94A3B8] hover:text-[#F8FAFC]",
    danger:
      "bg-[#F87171]/12 hover:bg-[#F87171]/22 text-[#F87171] border border-[#F87171]/35",
  };

  const sizes: Record<GameButtonSize, string> = {
    sm: "min-h-[44px] px-3.5 text-xs",
    md: "min-h-[46px] px-5 text-sm",
    lg: "min-h-[52px] px-6 text-base",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
      <span>{children}</span>
    </button>
  );
}
