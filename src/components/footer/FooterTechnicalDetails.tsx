"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useState } from "react";
import { FooterBarcode } from "./FooterBarcode";

const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "admin@bored.app";
const PRIVACY_URL = process.env.NEXT_PUBLIC_PRIVACY_URL;
const TERMS_URL = process.env.NEXT_PUBLIC_TERMS_URL;

/**
 * Compact 3-column arcade hardware specification strip + copyright bar.
 * Preserves honesty: uses project contact email and optional legal route env
 * variables without generating broken 404 links or fake legal pages.
 */
export function FooterTechnicalDetails() {
  const [legalNotice, setLegalNotice] = useState<string | null>(null);
  const year = new Date().getFullYear();

  return (
    <div className="@container w-full pt-1">
      <div className="grid grid-cols-1 @md:grid-cols-3 gap-5 @md:gap-4 items-start">
        {/* Column One: SAY HELLO */}
        <div className="flex flex-col items-start min-w-0">
          <h4 className="font-mono text-[10px] font-bold tracking-[0.22em] uppercase text-[#526774]">
            SAY HELLO
          </h4>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="mt-1.5 font-mono text-xs text-[#94A3B8] hover:text-[#BEF43E] focus-visible:text-[#BEF43E] transition-colors duration-200 break-all"
          >
            {CONTACT_EMAIL}
          </a>
        </div>

        {/* Column Two: BORED? ARCADE + Barcode */}
        <div className="flex flex-col items-start min-w-0">
          <h4 className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.22em] uppercase text-[#526774]">
            <Image
              src="/images/bored-alien-mark.png"
              alt=""
              width={512}
              height={512}
              aria-hidden="true"
              className="h-3 w-3 object-contain opacity-75"
            />
            <span>BORED? ARCADE</span>
          </h4>
          <div className="mt-1">
            <FooterBarcode />
          </div>
        </div>

        {/* Column Three: QUICK LINKS (Legal) */}
        <div className="flex flex-col items-start @md:items-end @md:text-right min-w-0">
          <h4 className="font-mono text-[10px] font-bold tracking-[0.22em] uppercase text-[#526774]">
            QUICK LINKS
          </h4>
          <div className="mt-1.5 flex flex-col items-start @md:items-end gap-1.5 font-mono text-xs">
            {PRIVACY_URL ? (
              <Link
                href={PRIVACY_URL}
                className="text-[#94A3B8] hover:text-[#BEF43E] transition-colors duration-200"
              >
                Privacy Policy
              </Link>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setLegalNotice("Privacy Policy route is not configured yet.")
                }
                title="Legal route not configured"
                className="text-[#94A3B8] hover:text-[#BEF43E] transition-colors duration-200 cursor-pointer text-left sm:text-right"
              >
                Privacy Policy
              </button>
            )}

            {TERMS_URL ? (
              <Link
                href={TERMS_URL}
                className="text-[#94A3B8] hover:text-[#BEF43E] transition-colors duration-200"
              >
                Terms of Service
              </Link>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setLegalNotice("Terms of Service route is not configured yet.")
                }
                title="Legal route not configured"
                className="text-[#94A3B8] hover:text-[#BEF43E] transition-colors duration-200 cursor-pointer text-left sm:text-right"
              >
                Terms of Service
              </button>
            )}
          </div>
        </div>
      </div>

      {legalNotice && (
        <p role="status" className="mt-3 font-mono text-[11px] text-[#94A3B8]">
          &gt; {legalNotice}
        </p>
      )}

      {/* Copyright strip */}
      <div className="mt-6 pt-4 border-t border-[#182029]/80 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] text-[#526774]">
        <p>
          &copy; <span suppressHydrationWarning>{year}</span> Bored? Arcade. All rights reserved.
        </p>
        <span className="uppercase">CRT // SYS-ONLINE</span>
      </div>
    </div>
  );
}
