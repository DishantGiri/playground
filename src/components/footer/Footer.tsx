"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import "./footer.css";
import { FooterBrand } from "./FooterBrand";
import { FooterPerspectiveGrid } from "./FooterPerspectiveGrid";
import { FooterSocialLinks } from "./FooterSocialLinks";
import { FooterNewsletter } from "./FooterNewsletter";
import { FooterController } from "./FooterController";
import { FooterQuickLinks } from "./FooterQuickLinks";
import { FooterTechnicalDetails } from "./FooterTechnicalDetails";

/**
 * Retro-futuristic Y2K arcade editorial footer chassis.
 * Intentionally hidden on active game/quiz/room routes to keep play views focused.
 */
export function Footer() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  if (
    pathname?.startsWith("/play/") ||
    pathname?.startsWith("/quiz/") ||
    pathname?.startsWith("/room/")
  ) {
    return null;
  }

  return (
    <motion.footer
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.04 }}
      transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto my-3 w-[calc(100%-24px)] rounded-[20px] border-2 border-[#35434B] bg-[#020304] px-5 py-8 overflow-hidden md:my-6 md:w-[calc(100%-48px)] md:max-w-[1800px] md:min-h-[580px] md:rounded-[28px] md:px-[6%] lg:px-[7%] md:py-10 xl:py-12"
    >
      {/* Layer 1: Retro perspective arcade floor grid (bottom half) */}
      <FooterPerspectiveGrid />

      {/* Layer 2: Subtle background gaming artwork behind left-column editorial content */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-[-24px] top-[52%] md:top-[24%] z-0 w-[320px] sm:w-[420px] opacity-[0.04] text-[#94A3B8]"
      >
        <svg viewBox="0 0 420 380" fill="none" className="w-full h-auto">
          {/* Oversized pixelated alien silhouette watermark */}
          <g fill="currentColor">
            <rect x="64" y="34" width="18" height="18" />
            <rect x="190" y="34" width="18" height="18" />
            <rect x="82" y="52" width="18" height="18" />
            <rect x="172" y="52" width="18" height="18" />
            <rect x="64" y="70" width="144" height="18" />
            <rect x="46" y="88" width="36" height="18" />
            <rect x="100" y="88" width="72" height="18" />
            <rect x="190" y="88" width="36" height="18" />
            <rect x="28" y="106" width="216" height="36" />
            <rect x="28" y="142" width="18" height="36" />
            <rect x="64" y="142" width="144" height="18" />
            <rect x="226" y="142" width="18" height="36" />
            <rect x="82" y="178" width="36" height="18" />
            <rect x="154" y="178" width="36" height="18" />
          </g>

          {/* Abstract wireframe crosshair & distressed graffiti ink stroke */}
          <path
            d="M42 268 C118 242 212 292 316 250"
            stroke="currentColor"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="332" cy="244" r="6" fill="currentColor" />
          <circle cx="348" cy="238" r="3.5" fill="currentColor" />
          <path
            d="M276 92 H346 M311 57 V127"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <circle
            cx="311"
            cy="92"
            r="46"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />
        </svg>
      </div>

      {/* Layer 3: Foreground Editorial Layout */}
      <div className="relative z-10 flex flex-col gap-6 md:gap-7">
        {/* Top Monumental Wordmark + Graffiti Signature */}
        <FooterBrand />

        {/* Asymmetric 2-Column Desktop / Stacked Prioritized Mobile Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-y-8 md:gap-y-5 md:gap-x-8 xl:gap-x-10 items-start">
          {/* Controller Illustration (Mobile #1, Desktop Right Top) */}
          <div className="order-1 md:order-none md:col-start-7 md:col-span-6 md:row-start-1 flex items-center justify-center">
            <FooterController />
          </div>

          {/* Retro Quick Nav (Mobile #2, Desktop Right Middle) */}
          <div className="order-2 md:order-none md:col-start-7 md:col-span-6 md:row-start-2">
            <FooterQuickLinks />
          </div>

          {/* Social Links (Mobile #3, Desktop Left Top) */}
          <div className="order-3 md:order-none md:col-start-1 md:col-span-5 md:row-start-1">
            <FooterSocialLinks />
          </div>

          {/* Newsletter Subscription (Mobile #4, Desktop Left Bottom) */}
          <div className="order-4 md:order-none md:col-start-1 md:col-span-5 md:row-start-2 md:row-span-2 md:self-end md:pt-1">
            <FooterNewsletter />
          </div>

          {/* Technical Hardware Metadata + Barcode + Legal + Copyright (Mobile #5, Desktop Right Bottom) */}
          <div className="order-5 md:order-none md:col-start-7 md:col-span-6 md:row-start-3 md:self-end">
            <FooterTechnicalDetails />
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
