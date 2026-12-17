"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail } from "lucide-react";
import { GameButton } from "@/components/ui/GameButton";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid email or password");
      } else {
        router.push("/profile");
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-[20px] bg-[#171B24] border border-[#2A3140] p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="text-center space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">Sign In</h1>
          <p className="text-xs text-[#94A3B8]">
            Track XP, daily streaks, and achievements across sessions.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#94A3B8]">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#10131A] border border-[#2A3140] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#A3E635]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#94A3B8]">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#10131A] border border-[#2A3140] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#A3E635]"
              />
            </div>
          </div>

          <GameButton type="submit" variant="primary" size="lg" fullWidth loading={loading}>
            Sign In
          </GameButton>
        </form>

        <div className="p-3.5 rounded-xl bg-[#10131A] border border-[#2A3140] space-y-2">
          <span className="text-[10px] uppercase font-semibold text-[#94A3B8] tracking-wider block">
            Quick Demo Accounts
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("alex@example.com");
                setPassword("password123");
              }}
              className="flex-1 min-h-[38px] rounded-lg bg-[#171B24] border border-[#2A3140] hover:border-[#A3E635] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
            >
              Demo User
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@bored.app");
                setPassword("admin123");
              }}
              className="flex-1 min-h-[38px] rounded-lg bg-[#171B24] border border-[#2A3140] hover:border-[#FBBF24] text-xs font-semibold text-[#FBBF24] cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="text-center space-y-2 text-xs text-[#94A3B8]">
          <p>
            No account yet?{" "}
            <Link href="/register" className="text-[#A3E635] font-semibold hover:underline">
              Sign Up
            </Link>
          </p>
          <Link href="/" className="block hover:text-[#F8FAFC]">
            Continue as Guest →
          </Link>
        </div>
      </div>
    </div>
  );
}
