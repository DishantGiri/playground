import React from "react";
import type { CategorySlug } from "@/lib/categoryCatalog";

export function CategoryIllustration({ category }: { category: CategorySlug }) {
  switch (category) {
    case "arcade":
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none" aria-hidden="true">
          <circle cx="92" cy="60" r="46" fill="#22D3EE" fillOpacity="0.16" />
          {/* Retro arcade cabinet & joystick */}
          <rect x="46" y="24" width="68" height="80" rx="10" fill="#141821" stroke="#38BDF8" strokeWidth="2.5" />
          <rect x="55" y="34" width="50" height="32" rx="5" fill="#0E1726" stroke="#22D3EE" strokeWidth="1.5" />
          <path d="M66 54L74 44L84 50L94 40" stroke="#B8F13B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="64" y="76" width="6" height="14" rx="2" fill="#94A3B8" />
          <circle cx="67" cy="74" r="6" fill="#F87171" />
          <circle cx="88" cy="83" r="4" fill="#B8F13B" />
          <circle cx="99" cy="83" r="4" fill="#FBBF24" />
          {/* Floating coins */}
          <circle cx="136" cy="34" r="11" fill="#FBBF24" stroke="#FEF08A" strokeWidth="2" />
          <path d="M136 29V39" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="28" cy="48" r="6" fill="#22D3EE" fillOpacity="0.8" />
        </svg>
      );

    case "puzzle":
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none" aria-hidden="true">
          <circle cx="95" cy="60" r="48" fill="#8B5CF6" fillOpacity="0.2" />
          {/* Rubik-style isometric cube */}
          <path d="M116 24L146 40V76L116 92L86 76V40L116 24Z" fill="#1B202C" stroke="#A78BFA" strokeWidth="2.5" />
          <path d="M116 24V58M116 58L146 40M116 58L86 40" stroke="#C4B5FD" strokeWidth="2" />
          <polygon points="94,45 108,37 108,51 94,59" fill="#8B5CF6" />
          <polygon points="124,37 138,45 138,59 124,51" fill="#22D3EE" />
          <polygon points="98,74 112,82 112,68 98,60" fill="#B8F13B" />
          {/* Interlocking puzzle piece */}
          <path
            d="M34 52H48C48 46 56 46 56 52H68V66C74 66 74 74 68 74V88H34V52Z"
            fill="#8B5CF6"
            stroke="#DDD6FE"
            strokeWidth="2"
          />
        </svg>
      );

    case "word":
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none" aria-hidden="true">
          <circle cx="90" cy="60" r="46" fill="#22D3EE" fillOpacity="0.16" />
          {/* Letter blocks */}
          <rect x="30" y="34" width="36" height="36" rx="8" transform="rotate(-8 30 34)" fill="#22C55E" stroke="#86EFAC" strokeWidth="2" />
          <text x="41" y="57" fill="#090B10" fontSize="18" fontWeight="900" fontFamily="monospace">W</text>
          <rect x="74" y="24" width="38" height="38" rx="8" fill="#FBBF24" stroke="#FEF08A" strokeWidth="2" />
          <text x="87" y="49" fill="#090B10" fontSize="18" fontWeight="900" fontFamily="monospace">O</text>
          <rect x="118" y="40" width="36" height="36" rx="8" transform="rotate(8 118 40)" fill="#22D3EE" stroke="#A5F3FC" strokeWidth="2" />
          <text x="128" y="64" fill="#090B10" fontSize="18" fontWeight="900" fontFamily="monospace">R</text>
          {/* Floating keycap */}
          <rect x="64" y="74" width="54" height="24" rx="6" fill="#141821" stroke="#38BDF8" strokeWidth="2" />
          <line x1="78" y1="86" x2="104" y2="86" stroke="#22D3EE" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case "quiz":
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none" aria-hidden="true">
          <circle cx="92" cy="58" r="46" fill="#FBBF24" fillOpacity="0.18" />
          {/* Glowing lightbulb + question mark + buzzer */}
          <path d="M58 46C58 31 70 20 84 20C98 20 110 31 110 46C110 56 104 64 98 69V76H70V69C64 64 58 56 58 46Z" fill="#FBBF24" fillOpacity="0.9" stroke="#FEF08A" strokeWidth="2.5" />
          <rect x="74" y="80" width="20" height="8" rx="3" fill="#CBD5E1" />
          <text x="77" y="54" fill="#090B10" fontSize="24" fontWeight="900">?</text>
          {/* Quiz buzzer */}
          <ellipse cx="132" cy="86" rx="22" ry="8" fill="#1B202C" stroke="#FBBF24" strokeWidth="2" />
          <path d="M116 84C116 72 123 66 132 66C141 66 148 72 148 84H116Z" fill="#EF4444" stroke="#FCA5A5" strokeWidth="2" />
        </svg>
      );

    case "strategy":
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none" aria-hidden="true">
          <circle cx="92" cy="60" r="46" fill="#818CF8" fillOpacity="0.2" />
          {/* Mini checkered board */}
          <rect x="34" y="64" width="66" height="34" rx="7" fill="#141821" stroke="#818CF8" strokeWidth="2.5" />
          <rect x="42" y="72" width="12" height="8" fill="#818CF8" />
          <rect x="66" y="72" width="12" height="8" fill="#818CF8" />
          <rect x="54" y="82" width="12" height="8" fill="#818CF8" />
          <rect x="78" y="82" width="12" height="8" fill="#818CF8" />
          {/* Chess knight */}
          <path d="M56 64V54L50 42L62 24L78 28L82 40L70 46L78 64H56Z" fill="#E0E7FF" stroke="#818CF8" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Die */}
          <rect x="114" y="34" width="36" height="36" rx="8" transform="rotate(10 114 34)" fill="#1B202C" stroke="#B8F13B" strokeWidth="2.5" />
          <circle cx="124" cy="46" r="3" fill="#B8F13B" />
          <circle cx="136" cy="58" r="3" fill="#B8F13B" />
          <circle cx="130" cy="52" r="3" fill="#B8F13B" />
        </svg>
      );

    case "multiplayer":
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none" aria-hidden="true">
          <circle cx="90" cy="60" r="46" fill="#B8F13B" fillOpacity="0.16" />
          {/* Left controller */}
          <rect x="24" y="42" width="48" height="32" rx="14" transform="rotate(-10 24 42)" fill="#141821" stroke="#22D3EE" strokeWidth="2.5" />
          <circle cx="40" cy="56" r="4" fill="#22D3EE" />
          <circle cx="58" cy="53" r="3.5" fill="#B8F13B" />
          {/* Right controller */}
          <rect x="108" y="34" width="48" height="32" rx="14" transform="rotate(10 108 34)" fill="#141821" stroke="#8B5CF6" strokeWidth="2.5" />
          <circle cx="122" cy="50" r="4" fill="#8B5CF6" />
          <circle cx="140" cy="53" r="3.5" fill="#FBBF24" />
          {/* VS lightning badge */}
          <circle cx="90" cy="62" r="18" fill="#B8F13B" />
          <text x="77" y="68" fill="#090B10" fontSize="16" fontWeight="900">VS</text>
        </svg>
      );

    case "creative":
    default:
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" fill="none" aria-hidden="true">
          <circle cx="90" cy="60" r="46" fill="#FB7185" fillOpacity="0.18" />
          {/* Color palette */}
          <path d="M52 44C68 24 114 26 124 52C132 72 110 96 86 90C76 88 78 72 68 72C56 72 40 60 52 44Z" fill="#1B202C" stroke="#FB7185" strokeWidth="2.5" />
          <circle cx="72" cy="46" r="6" fill="#FBBF24" />
          <circle cx="94" cy="40" r="6" fill="#22D3EE" />
          <circle cx="108" cy="58" r="6" fill="#B8F13B" />
          {/* Paintbrush */}
          <path d="M126 24L142 36L116 68L104 58L126 24Z" fill="#F43F5E" stroke="#FDA4AF" strokeWidth="2" />
          {/* Musical note */}
          <path d="M40 74V94M40 74L54 70V90" stroke="#22D3EE" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="36" cy="95" r="4.5" fill="#22D3EE" />
          <circle cx="50" cy="91" r="4.5" fill="#22D3EE" />
        </svg>
      );
  }
}
