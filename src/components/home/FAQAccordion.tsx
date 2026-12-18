"use client";

import React, { useState } from "react";
import Link from "next/link";
import { HelpCircle, Minus, Plus } from "lucide-react";
import { HOME_FAQS } from "@/lib/seo";

export function FAQAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      aria-labelledby="faq-accordion-heading"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-[24px] border border-[#272D39] bg-[#141821] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 35% Alien Question Illustration + Intro */}
        <div className="lg:col-span-4 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B8F13B]">
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>Answers</span>
          </div>

          <h2
            id="faq-accordion-heading"
            className="font-heading text-2xl sm:text-3xl font-extrabold text-[#F5F7FA]"
          >
            Got Questions?
          </h2>

          <p className="text-sm text-[#A5ADBD] leading-relaxed">
            Everything you need to know about launching browser games, hosting 4-digit friend rooms,
            and saving streaks.
          </p>

          {/* Original Alien + Floating Question Marks SVG */}
          <svg
            viewBox="0 0 260 150"
            className="w-full max-w-[240px] h-auto"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="130" cy="84" r="56" fill="#8B5CF6" fillOpacity="0.14" />
            <line x1="106" y1="36" x2="112" y2="54" stroke="#B8F13B" strokeWidth="4" strokeLinecap="round" />
            <circle cx="104" cy="32" r="6" fill="#B8F13B" />
            <line x1="154" y1="36" x2="148" y2="54" stroke="#B8F13B" strokeWidth="4" strokeLinecap="round" />
            <circle cx="156" cy="32" r="6" fill="#B8F13B" />
            <rect x="90" y="50" width="80" height="68" rx="34" fill="#B8F13B" />
            <ellipse cx="114" cy="80" rx="8" ry="10" fill="#090B10" />
            <ellipse cx="146" cy="80" rx="8" ry="10" fill="#090B10" />
            <circle cx="116" cy="77" r="2.5" fill="#F5F7FA" />
            <circle cx="148" cy="77" r="2.5" fill="#F5F7FA" />
            <path d="M120 97Q130 104 140 97" stroke="#090B10" strokeWidth="3.5" strokeLinecap="round" />
            <text x="42" y="64" fill="#22D3EE" fontSize="28" fontWeight="900">?</text>
            <text x="200" y="58" fill="#FBBF24" fontSize="32" fontWeight="900">?</text>
            <text x="210" y="114" fill="#8B5CF6" fontSize="22" fontWeight="900">?</text>
          </svg>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link href="/experiences" className="text-[#B8F13B] hover:underline">
              Browse All Games →
            </Link>
            <Link href="/daily" className="text-[#22D3EE] hover:underline">
              View Daily Challenges →
            </Link>
          </div>
        </div>

        {/* Right 65% Interactive Accessible Accordion (Answers kept in SSR DOM) */}
        <div className="lg:col-span-8 divide-y divide-[#272D39]">
          {HOME_FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `faq-panel-${idx}`;
            const buttonId = `faq-btn-${idx}`;

            return (
              <div key={faq.question} className="py-1">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full py-3.5 px-2 rounded-xl flex items-center justify-between gap-4 text-left hover:bg-[#1B202C]/60 transition-colors cursor-pointer"
                  >
                    <span className="font-heading text-sm sm:text-base font-bold text-[#F5F7FA]">
                      {faq.question}
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#1B202C] border border-[#272D39] flex items-center justify-center text-[#B8F13B] shrink-0">
                      {isOpen ? (
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="px-2 pb-4 text-xs sm:text-sm text-[#A5ADBD] leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
