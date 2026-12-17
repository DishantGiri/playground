"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { motion } from "framer-motion";
import {
  Maximize2,
  Minimize2,
  Settings,
  ArrowLeft,
  Sparkles,
  LogOut,
  User as UserIcon,
  ShieldCheck,
} from "lucide-react";
import { sound } from "@/lib/audio";
import {
  getSavedAvatar,
  getSavedPlayerName,
  saveAvatar,
  savePlayerName,
} from "@/lib/playerIdentity";
import { AudioControls } from "@/components/ui/AudioControls";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { SettingsDialog } from "@/components/ui/SettingsDialog";

const NAV_ITEMS = [
  { label: "Explore", href: "/explore" },
  { label: "Multiplayer", href: "/multiplayer" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "Daily", href: "/daily" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isSurprising, setIsSurprising] = useState(false);
  const [playerName, setPlayerName] = useState("Guest");
  const [playerAvatar, setPlayerAvatar] = useState("fox");

  useEffect(() => {
    const saved = getSavedPlayerName();
    if (saved) {
      setPlayerName(saved);
    } else if (session?.user?.name) {
      setPlayerName(session.user.name.split(" ")[0]);
    }
    setPlayerAvatar(getSavedAvatar());
  }, [session?.user?.name]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    sound.playClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const handleSurpriseMe = async () => {
    sound.playClick();
    try {
      setIsSurprising(true);
      const res = await fetch("/api/surprise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      router.push(data.targetUrl || "/explore");
    } catch {
      router.push("/explore");
    } finally {
      setIsSurprising(false);
    }
  };

  const isGameplayPage = pathname?.startsWith("/play/") || pathname?.startsWith("/quiz/");
  const isRoomPage = pathname?.startsWith("/room/");
  const user = session?.user;
  const isAdmin = (user as any)?.role === "ADMIN";

  if (isGameplayPage) {
    return (
      <>
        <header className="sticky top-0 z-40 w-full bg-[#0C0E13]/90 backdrop-blur-md border-b border-[#2C303A]">
          <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Link
                href="/explore"
                className="min-h-[40px] px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#20232C] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Explore</span>
              </Link>
              <div className="h-4 w-px bg-[#2C303A]" />
              <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="Bored? Home">
                <Image
                  src="/images/bored-alien-mark.png"
                  alt="Bored?"
                  width={512}
                  height={512}
                  className="h-7 w-7 object-contain sm:hidden"
                  priority
                />
                <Image
                  src="/images/bored-logo.png"
                  alt="Bored?"
                  width={1932}
                  height={376}
                  className="hidden sm:block h-7 w-auto object-contain"
                  priority
                />
              </Link>
            </div>

            <div className="flex items-center gap-1.5">
              <AudioControls compact />
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Toggle fullscreen"
                className="hidden sm:flex min-w-[44px] min-h-[44px] rounded-xl items-center justify-center bg-[#181B23] border border-[#2C303A] text-[#A1A1AA] hover:text-white hover:bg-[#20232C] transition-colors cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSettingsOpen(true);
                }}
                aria-label="Settings"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center bg-[#181B23] border border-[#2C303A] text-[#A1A1AA] hover:text-white hover:bg-[#20232C] transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleSurpriseMe}
                disabled={isSurprising}
                className="min-h-[44px] px-3.5 rounded-xl text-xs font-display font-bold text-[#0C0E13] bg-[#C1FA38] hover:bg-[#D0FC65] flex items-center gap-1.5 cursor-pointer btn-tactile"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isSurprising ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">{isSurprising ? "Picking…" : "Next Game"}</span>
              </button>
            </div>
          </div>
        </header>

        <SettingsDialog
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onProfileChange={(name, av) => {
            setPlayerName(name);
            setPlayerAvatar(av);
          }}
        />
      </>
    );
  }

  if (isRoomPage) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#0C0E13]/85 backdrop-blur-md border-b border-[#2C303A]">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Left: Brand + Primary Navigation */}
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href="/"
              className="flex items-center group min-h-[44px] shrink-0"
              aria-label="Bored? Home"
            >
              <Image
                src="/images/bored-logo.png"
                alt="Bored?"
                width={1932}
                height={376}
                className="h-7 sm:h-8 w-auto object-contain transition-transform duration-150 group-hover:scale-[1.03]"
                priority
              />
            </Link>

            <nav className="hidden md:flex items-center gap-1 h-16" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href === "/explore" && pathname === "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative h-full px-3.5 flex items-center text-sm font-medium transition-colors ${
                      isActive ? "text-white" : "text-[#A1A1AA] hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-underline"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute bottom-0 inset-x-3 h-[2px] rounded-full bg-[#C1FA38]"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Sound, Fullscreen, Settings, Profile */}
          <div className="flex items-center gap-2 shrink-0">
            <AudioControls compact />

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="hidden sm:flex min-w-[44px] min-h-[44px] rounded-xl items-center justify-center bg-[#181B23] border border-[#2C303A] text-[#A1A1AA] hover:text-white hover:bg-[#20232C] transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSettingsOpen(true);
              }}
              aria-label="Game Settings"
              title="Settings"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center bg-[#181B23] border border-[#2C303A] text-[#A1A1AA] hover:text-white hover:bg-[#20232C] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  if (status === "authenticated") {
                    setUserMenuOpen((v) => !v);
                  } else {
                    setSettingsOpen(true);
                  }
                }}
                className="min-h-[44px] pl-1.5 pr-3 py-1 rounded-xl bg-[#181B23] hover:bg-[#20232C] border border-[#2C303A] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <PlayerAvatar avatarId={playerAvatar} name={playerName} size="xs" />
                <span className="text-xs font-display font-semibold text-white max-w-[84px] truncate">
                  {status === "authenticated" && user?.name
                    ? user.name.split(" ")[0]
                    : playerName}
                </span>
              </button>

              {userMenuOpen && status === "authenticated" && (
                <div
                  className="absolute right-0 mt-2 w-48 rounded-2xl bg-[#181B23] border border-[#2C303A] shadow-2xl p-1.5 z-50 text-xs"
                  onMouseLeave={() => setUserMenuOpen(false)}
                >
                  <Link
                    href="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-white hover:bg-[#20232C] font-semibold"
                  >
                    <UserIcon className="w-4 h-4 text-[#C1FA38]" />
                    <span>Profile &amp; XP</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setSettingsOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-white hover:bg-[#20232C] font-semibold text-left cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#A1A1AA]" />
                    <span>Player Settings</span>
                  </button>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-[#FBBF24] hover:bg-[#20232C] font-semibold"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Admin</span>
                    </Link>
                  )}
                  <div className="h-px bg-[#2C303A] my-1" />
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/explore" })}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-[#F87171] hover:bg-[#F87171]/10 font-semibold text-left cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Compact Mobile Navigation Strip */}
        <nav
          className="md:hidden border-t border-[#2C303A]/70 px-4 flex items-center gap-1 overflow-x-auto scrollbar-none"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href === "/explore" && pathname === "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-3 py-2.5 text-xs font-semibold shrink-0 transition-colors ${
                  isActive ? "text-white" : "text-[#A1A1AA]"
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 inset-x-2.5 h-[2px] rounded-full bg-[#C1FA38]" />
                )}
              </Link>
            );
          })}
        </nav>
      </header>

      <SettingsDialog
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onProfileChange={(name, av) => {
          setPlayerName(name);
          setPlayerAvatar(av);
          savePlayerName(name);
          saveAvatar(av);
        }}
      />
    </>
  );
}
