"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, User } from "lucide-react";
import { GameButton } from "@/components/ui/GameButton";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to register");
      }

      const signInRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        router.push("/login");
      } else {
        router.push("/profile");
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-[20px] bg-[#171B24] border border-[#2A3140] p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="text-center space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">Create Account</h1>
          <p className="text-xs text-[#94A3B8]">
            Save XP, climb the leaderboard, and earn +50 XP welcome bonus.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#94A3B8]">Display Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#10131A] border border-[#2A3140] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#A3E635]"
              />
            </div>
          </div>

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
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#10131A] border border-[#2A3140] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#A3E635]"
              />
            </div>
          </div>

          <GameButton type="submit" variant="primary" size="lg" fullWidth loading={loading}>
            Sign Up &amp; Claim +50 XP
          </GameButton>
        </form>

        <p className="text-center text-xs text-[#94A3B8]">
          Already registered?{" "}
          <Link href="/login" className="text-[#A3E635] font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
