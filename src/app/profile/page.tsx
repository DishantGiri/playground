"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  User as UserIcon,
  Flame,
  Gamepad2,
  HelpCircle,
  CheckCircle2,
  Lock,
  Loader2,
  Award,
} from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { getActivityIcon } from "@/lib/icons";
import { GameButton } from "@/components/ui/GameButton";

export default function ProfilePage() {
  const { status } = useSession();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "authenticated") {
      fetchProfile();
    } else if (status === "unauthenticated") {
      setLoading(false);
    }
  }, [status]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/user/profile");
      if (res.ok) {
        const json = await res.json();
        setProfile(json);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-[#A3E635] animate-spin" />
        <p className="text-xs text-[#94A3B8]">Loading profile…</p>
      </div>
    );
  }

  if (status === "unauthenticated" || !profile) {
    return (
      <div className="max-w-md mx-auto my-16 p-7 rounded-[20px] bg-[#171B24] border border-[#2A3140] text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#202632] border border-[#2A3140] flex items-center justify-center text-[#A3E635]">
          <UserIcon className="w-7 h-7" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Player Profile</h2>
        <p className="text-xs text-[#94A3B8]">
          Sign in or create an account to save XP, unlock achievements, and track your rank.
        </p>
        <div className="pt-2 flex gap-3">
          <Link href="/login" className="flex-1">
            <GameButton variant="surface" fullWidth>
              Sign In
            </GameButton>
          </Link>
          <Link href="/register" className="flex-1">
            <GameButton variant="primary" fullWidth>
              Create Account
            </GameButton>
          </Link>
        </div>
      </div>
    );
  }

  const { user, levelDetails, stats, achievements, recentGames } = profile;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      {/* Header Card */}
      <div className="p-6 rounded-2xl bg-[#171B24] border border-[#2A3140] flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <div className="w-16 h-16 rounded-2xl bg-[#202632] border border-[#A3E635]/50 flex items-center justify-center font-display text-xl font-bold text-[#A3E635]">
            {user.name?.slice(0, 2).toUpperCase() || "PL"}
          </div>
          <div>
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">{user.name}</h1>
              <span className="text-[10px] font-mono font-bold text-[#818CF8] bg-[#818CF8]/15 px-2 py-0.5 rounded border border-[#818CF8]/30">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] mt-0.5">{user.email}</p>
            <div className="flex items-center justify-center sm:justify-start gap-3 mt-2.5 text-xs">
              <span className="flex items-center gap-1 font-mono font-bold text-[#A3E635] bg-[#A3E635]/12 px-2.5 py-1 rounded-lg border border-[#A3E635]/30">
                <Flame className="w-3.5 h-3.5" />
                {user.streak}d Streak
              </span>
              <span className="text-[#94A3B8]">
                Joined {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        {/* XP Gauge */}
        <div className="w-full md:w-72 p-4 rounded-xl bg-[#10131A] border border-[#2A3140] space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono font-bold">
            <span className="text-[#818CF8]">Level {levelDetails.level}</span>
            <span className="text-[#A3E635]">{formatNumber(user.points)} XP</span>
          </div>
          <div className="w-full bg-[#202632] rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-[#A3E635] h-full rounded-full transition-all duration-500"
              style={{ width: `${levelDetails.progressPercent}%` }}
            />
          </div>
          <div className="text-[11px] text-[#94A3B8] text-right font-mono">
            {levelDetails.xpUntilNextLevel} XP to Level {levelDetails.level + 1}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-[#171B24] border border-[#2A3140] text-center">
          <Gamepad2 className="w-5 h-5 text-[#A3E635] mx-auto mb-1.5" />
          <div className="font-mono text-2xl font-bold text-[#F8FAFC]">{stats.gamesPlayed}</div>
          <span className="text-xs text-[#94A3B8]">Games Played</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#171B24] border border-[#2A3140] text-center">
          <HelpCircle className="w-5 h-5 text-[#818CF8] mx-auto mb-1.5" />
          <div className="font-mono text-2xl font-bold text-[#F8FAFC]">{stats.quizzesTaken}</div>
          <span className="text-xs text-[#94A3B8]">Quizzes</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#171B24] border border-[#2A3140] text-center">
          <CheckCircle2 className="w-5 h-5 text-[#22C55E] mx-auto mb-1.5" />
          <div className="font-mono text-2xl font-bold text-[#F8FAFC]">{stats.totalCompleted}</div>
          <span className="text-xs text-[#94A3B8]">Completed</span>
        </div>
      </div>

      {/* Achievements */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#171B24] border border-[#2A3140] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Achievements</h2>
          <span className="text-xs font-mono font-bold text-[#A3E635] bg-[#A3E635]/12 px-2.5 py-1 rounded-lg border border-[#A3E635]/30">
            {achievements.filter((a: any) => a.unlocked).length}/{achievements.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {achievements.map((ach: any) => (
            <div
              key={ach.id}
              className={`p-3.5 rounded-xl border flex flex-col items-center text-center ${
                ach.unlocked
                  ? "bg-[#202632] border-[#A3E635]/40"
                  : "bg-[#10131A] border-[#2A3140] opacity-55"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#171B24] border border-[#2A3140] flex items-center justify-center mb-2">
                {ach.unlocked ? (
                  <Award className="w-5 h-5 text-[#A3E635]" />
                ) : (
                  <Lock className="w-4 h-4 text-[#94A3B8]" />
                )}
              </div>
              <h3 className="text-xs font-display font-bold text-[#F8FAFC] line-clamp-1">
                {ach.title}
              </h3>
              <p className="text-[10px] text-[#94A3B8] mt-1 line-clamp-2">{ach.description}</p>
              <span className="text-[10px] font-mono font-bold text-[#FBBF24] mt-2">
                +{ach.xpReward} XP
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent History */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#171B24] border border-[#2A3140] space-y-3">
        <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Recent History</h2>
        {recentGames.length === 0 ? (
          <p className="text-xs text-[#94A3B8] py-2">No recent games recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {recentGames.map((rg: any) => (
              <div
                key={rg.id}
                className="p-3 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#171B24] border border-[#2A3140] flex items-center justify-center">
                    {getActivityIcon(rg.activity.slug, "w-4 h-4 text-[#A3E635]")}
                  </div>
                  <div>
                    <div className="font-display font-bold text-[#F8FAFC]">{rg.activity.title}</div>
                    <span className="text-[10px] text-[#94A3B8]">
                      {new Date(rg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
                <span className="font-mono font-bold text-[#A3E635]">Score: {rg.score}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
