import React from "react";
import {
  CalendarCheck,
  Download,
  Gamepad2,
  Smartphone,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

const FEATURE_PILLS = [
  { label: "Free to Play", icon: Sparkles, color: "text-[#B8F13B]" },
  { label: "No Downloads", icon: Download, color: "text-[#22D3EE]" },
  { label: "Instant Browser Play", icon: Zap, color: "text-[#FBBF24]" },
  { label: "Mobile Friendly", icon: Smartphone, color: "text-[#A78BFA]" },
  { label: "Multiplayer Games", icon: Users, color: "text-[#B8F13B]" },
  { label: "Daily Challenges", icon: CalendarCheck, color: "text-[#FB7185]" },
] as const;

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B8F13B]">
          <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>How It Works</span>
        </div>
        <h2
          id="how-it-works-heading"
          className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#F5F7FA]"
        >
          From Bored to Playing in Seconds.
        </h2>
      </div>

      {/* Three Illustrated Steps with Dotted Connector on Desktop */}
      <div className="relative grid grid-cols-1 md:grid-cols-3 gap-5">
        <svg
          aria-hidden="true"
          viewBox="0 0 900 40"
          className="hidden md:block pointer-events-none absolute top-[62px] left-[16%] w-[68%] h-10 z-0"
          fill="none"
        >
          <path
            d="M10 20H890"
            stroke="#272D39"
            strokeWidth="3"
            strokeDasharray="8 10"
            strokeLinecap="round"
          />
          <circle cx="290" cy="20" r="4" fill="#B8F13B" />
          <circle cx="610" cy="20" r="4" fill="#22D3EE" />
        </svg>

        {/* Step 01 */}
        <article className="relative z-10 rounded-[20px] border border-[#272D39] bg-[#141821] p-5 sm:p-6 flex flex-col items-center text-center gap-4">
          <div className="w-full h-28 flex items-center justify-center">
            <svg viewBox="0 0 180 110" className="w-40 h-28" fill="none" aria-hidden="true">
              <rect x="26" y="24" width="64" height="44" rx="10" transform="rotate(-6 26 24)" fill="#1B202C" stroke="#8B5CF6" strokeWidth="2.5" />
              <rect x="86" y="18" width="68" height="48" rx="10" fill="#1B202C" stroke="#B8F13B" strokeWidth="2.5" />
              <rect x="96" y="28" width="48" height="18" rx="4" fill="#0E1118" />
              <circle cx="114" cy="70" r="5" fill="#B8F13B" />
              <path d="M126 62L144 88L133 88L128 96L122 86L114 86L126 62Z" fill="#F5F7FA" stroke="#090B10" strokeWidth="1.5" />
            </svg>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#B8F13B]/15 text-[#B8F13B] font-mono text-xs font-extrabold">
            01
          </span>
          <div className="space-y-1">
            <h3 className="font-heading text-lg font-bold text-[#F5F7FA]">Choose a Game</h3>
            <p className="text-xs sm:text-sm text-[#A5ADBD]">
              Search or pick any puzzle, arcade sprint, quiz, or strategy board right in your
              browser.
            </p>
          </div>
        </article>

        {/* Step 02 */}
        <article className="relative z-10 rounded-[20px] border border-[#272D39] bg-[#141821] p-5 sm:p-6 flex flex-col items-center text-center gap-4">
          <div className="w-full h-28 flex items-center justify-center">
            <svg viewBox="0 0 180 110" className="w-40 h-28" fill="none" aria-hidden="true">
              <rect x="34" y="28" width="112" height="58" rx="26" fill="#1B202C" stroke="#22D3EE" strokeWidth="2.5" />
              <rect x="56" y="47" width="8" height="22" rx="2" fill="#F5F7FA" />
              <rect x="49" y="54" width="22" height="8" rx="2" fill="#F5F7FA" />
              <circle cx="90" cy="57" r="14" fill="#B8F13B" />
              <path d="M86 51L97 57L86 63V51Z" fill="#090B10" />
              <circle cx="122" cy="52" r="4" fill="#FBBF24" />
              <circle cx="128" cy="63" r="4" fill="#FB7185" />
            </svg>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#22D3EE]/15 text-[#22D3EE] font-mono text-xs font-extrabold">
            02
          </span>
          <div className="space-y-1">
            <h3 className="font-heading text-lg font-bold text-[#F5F7FA]">Start Playing</h3>
            <p className="text-xs sm:text-sm text-[#A5ADBD]">
              Zero downloads or setup steps—tap Start and go fullscreen anytime on desktop or phone.
            </p>
          </div>
        </article>

        {/* Step 03 */}
        <article className="relative z-10 rounded-[20px] border border-[#272D39] bg-[#141821] p-5 sm:p-6 flex flex-col items-center text-center gap-4">
          <div className="w-full h-28 flex items-center justify-center">
            <svg viewBox="0 0 180 110" className="w-40 h-28" fill="none" aria-hidden="true">
              <circle cx="48" cy="50" r="18" fill="#1B202C" stroke="#B8F13B" strokeWidth="2.5" />
              <circle cx="132" cy="50" r="18" fill="#1B202C" stroke="#8B5CF6" strokeWidth="2.5" />
              <path d="M74 30H106V46C106 54 99 61 90 61C81 61 74 54 74 46V30Z" fill="#FBBF24" />
              <rect x="86" y="61" width="8" height="9" fill="#F59E0B" />
              <rect x="52" y="76" width="76" height="20" rx="6" fill="#0E1118" stroke="#272D39" strokeWidth="2" />
              <text x="64" y="90" fill="#B8F13B" fontSize="11" fontFamily="monospace" fontWeight="900">
                2 7 4 9
              </text>
            </svg>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#8B5CF6]/20 text-[#C4B5FD] font-mono text-xs font-extrabold">
            03
          </span>
          <div className="space-y-1">
            <h3 className="font-heading text-lg font-bold text-[#F5F7FA]">Challenge Friends</h3>
            <p className="text-xs sm:text-sm text-[#A5ADBD]">
              Open a private room in one click and share a 4-digit code to duel live together.
            </p>
          </div>
        </article>
      </div>

      {/* Compact Platform Feature Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {FEATURE_PILLS.map((feat) => {
          const Icon = feat.icon;
          return (
            <span
              key={feat.label}
              className="inline-flex items-center gap-2 rounded-xl border border-[#272D39] bg-[#141821] px-3.5 py-2 text-xs font-bold text-[#F5F7FA]"
            >
              <Icon className={`w-3.5 h-3.5 ${feat.color}`} aria-hidden="true" />
              <span>{feat.label}</span>
            </span>
          );
        })}
      </div>
    </section>
  );
}
