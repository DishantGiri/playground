"use client";

import React, { useState } from "react";

interface SocialPlatform {
  id: string;
  label: string;
  code: string;
  href?: string;
  renderIcon: () => React.ReactNode;
}

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  {
    id: "facebook",
    label: "FACEBOOK",
    code: "01",
    href: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK,
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M14 8h2.5V4.5H13.8C10.9 4.5 9.5 6.3 9.5 9.1V11H7v3.4h2.5V20h3.7v-5.6h2.9l.5-3.4h-3.4V9.3c0-.8.3-1.3.8-1.3Z" />
      </svg>
    ),
  },
  {
    id: "pinterest",
    label: "PINTEREST",
    code: "02",
    href: process.env.NEXT_PUBLIC_SOCIAL_PINTEREST,
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M12.2 3.5c-4.7 0-7.7 3.2-7.7 6.8 0 1.6.9 3.6 2.3 4.2.2.1.4 0 .4-.2l.3-1.2c.1-.2 0-.4-.1-.6-.5-.6-.8-1.5-.8-2.4 0-2.7 2-5.1 5.3-5.1 2.9 0 4.8 1.9 4.8 4.6 0 3.1-1.6 5.4-3.7 5.4-1.2 0-2.1-1-1.8-2.2.3-1.4 1-2.9 1-3.9 0-.9-.5-1.7-1.5-1.7-1.2 0-2.2 1.2-2.2 2.9 0 1 .4 1.8.4 1.8L7.7 19c-.3 1.3-.1 3 .1 3.3.1.1.2.1.3 0 .1-.2 1.6-2 2.1-3.7l.7-2.6c.4.8 1.5 1.4 2.7 1.4 3.5 0 6-3.2 6-7.4 0-3.9-3.2-6.5-7.4-6.5Z" />
      </svg>
    ),
  },
  {
    id: "twitter",
    label: "X / TWITTER",
    code: "03",
    href: process.env.NEXT_PUBLIC_SOCIAL_TWITTER,
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M4 4h4.2l4.4 6.1L17.9 4H20l-6.4 7.3L20.5 20h-4.2l-4.8-6.6L5.8 20H3.6l6.8-7.7L4 4Zm3.2 1.6 9.1 12.8h1.5L8.7 5.6H7.2Z" />
      </svg>
    ),
  },
  {
    id: "instagram",
    label: "INSTAGRAM",
    code: "04",
    href: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="4.5" />
        <circle cx="12" cy="12" r="3.6" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: "discord",
    label: "DISCORD",
    code: "05",
    href: process.env.NEXT_PUBLIC_SOCIAL_DISCORD,
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M19.3 6.2A14.3 14.3 0 0 0 15.7 5l-.4.9a13 13 0 0 0-6.6 0L8.3 5a14.3 14.3 0 0 0-3.6 1.2C2.4 9.7 1.8 13.1 2.1 16.5a14.5 14.5 0 0 0 4.4 2.2l.9-1.5a9.3 9.3 0 0 1-1.5-.7l.4-.3c2.9 1.3 6.1 1.3 9 0l.4.3c-.5.3-1 .5-1.5.7l.9 1.5a14.5 14.5 0 0 0 4.4-2.2c.4-3.9-.6-7.3-2.2-10.3ZM9.4 14.3c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8c.9 0 1.6.8 1.6 1.8s-.7 1.8-1.6 1.8Zm5.2 0c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8Z" />
      </svg>
    ),
  },
  {
    id: "youtube",
    label: "YOUTUBE",
    code: "06",
    href: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE,
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M21.4 7.3a2.7 2.7 0 0 0-1.9-1.9C17.8 5 12 5 12 5s-5.8 0-7.5.4A2.7 2.7 0 0 0 2.6 7.3C2.2 9 2.2 12 2.2 12s0 3 .4 4.7a2.7 2.7 0 0 0 1.9 1.9c1.7.4 7.5.4 7.5.4s5.8 0 7.5-.4a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.7.4-4.7s0-3-.4-4.7ZM10 15V9l5.2 3-5.2 3Z" />
      </svg>
    ),
  },
];

/**
 * Custom retro typographic social links rendered with lavender-to-lime
 * hover microinteractions and authentic inline vector emblems.
 */
export function FooterSocialLinks() {
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <section aria-labelledby="footer-social-heading" className="w-full max-w-[480px]">
      <div className="flex items-center gap-2.5">
        <span className="font-mono text-[10px] tracking-[0.22em] text-[#526774]">
          {"// 01"}
        </span>
        <h3
          id="footer-social-heading"
          className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.28em] text-[#F1F5F9]"
        >
          SOCIAL
        </h3>
      </div>

      <p className="mt-2.5 font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
        Follow us on social media.
      </p>
      <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#94A3B8]">
        &ldquo;Discover new games, challenge your friends and be the first to play our latest releases.&rdquo;
      </p>

      <div className="my-4 h-px w-full bg-[#182029]" />

      <div className="@container w-full">
        <div className="grid grid-cols-2 @md:grid-cols-3 gap-x-5 gap-y-4">
          {SOCIAL_PLATFORMS.map((item) => {
            const inner = (
              <>
                <span className="flex items-center justify-between text-[9px] font-mono tracking-[0.2em] text-[#526774] group-hover:text-[#BEF43E]/80 transition-colors duration-200">
                  <span>CH.{item.code}</span>
                  <span aria-hidden="true" className="inline-block w-1.5 h-1.5 bg-current opacity-60" />
                </span>

                <span className="mt-1 flex items-center gap-1.5 footer-glitch-target min-w-0">
                  {item.renderIcon()}
                  <span className="font-display text-[11px] sm:text-xs font-extrabold tracking-[0.09em] uppercase truncate">
                    {item.label}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className="mt-1.5 block h-[2px] w-full bg-[#182029] overflow-hidden"
                >
                  <span className="block h-full w-1/3 bg-current transition-all duration-200 ease-out group-hover:w-full" />
                </span>
              </>
            );

            if (item.href) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link group inline-flex min-w-0 flex-col text-[#A78BFA] hover:text-[#BEF43E] focus-visible:text-[#BEF43E] transition-colors duration-200 bg-transparent"
                >
                  {inner}
                </a>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setNotice(`${item.label} official URL is not configured in site environment yet.`)
                }
                title={`${item.label} (link not configured in site config)`}
                className="footer-social-link group inline-flex min-w-0 flex-col text-left text-[#A78BFA] hover:text-[#BEF43E] focus-visible:text-[#BEF43E] transition-colors duration-200 bg-transparent cursor-pointer"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <p role="status" className="mt-3 font-mono text-[11px] text-[#94A3B8]">
          &gt; {notice}
        </p>
      )}
    </section>
  );
}
