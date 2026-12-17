"use client";

import React, { useRef, useState } from "react";
import { WireframeGlobe } from "./WireframeGlobe";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Pill-shaped retro email subscription bar with client validation,
 * duplicate guard, rotating wireframe globe trigger, and honest API feedback.
 */
export function FooterNewsletter() {
  const [email, setEmail] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const submittedEmailsRef = useRef<Set<string>>(new Set());

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const normalized = email.trim().toLowerCase();
    if (!normalized || !EMAIL_PATTERN.test(normalized)) {
      setFeedback({
        type: "error",
        message: "Please enter a valid email address.",
      });
      return;
    }

    if (submittedEmailsRef.current.has(normalized)) {
      setFeedback({
        type: "error",
        message: "This email has already been submitted.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const endpoint =
        process.env.NEXT_PUBLIC_NEWSLETTER_ENDPOINT || "/api/newsletter";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized }),
      });

      const contentType = response.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? await response.json().catch(() => null)
        : null;

      if (!response.ok) {
        const message =
          payload?.error ||
          payload?.message ||
          (response.status === 404
            ? "Newsletter endpoint (/api/newsletter) is not configured yet."
            : `Subscription failed (HTTP ${response.status}).`);
        setFeedback({ type: "error", message });
        return;
      }

      submittedEmailsRef.current.add(normalized);
      setEmail("");
      setFeedback({
        type: "success",
        message: payload?.message || "Subscribed to Bored? Arcade dispatches.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Network error — could not reach newsletter service.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="footer-subscribe-heading" className="w-full max-w-[420px]">
      <div className="flex items-center gap-2.5">
        <span className="font-mono text-[10px] tracking-[0.22em] text-[#526774]">
          {"// 02"}
        </span>
        <h3
          id="footer-subscribe-heading"
          className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.28em] text-[#F1F5F9]"
        >
          SUBSCRIBE
        </h3>
      </div>

      <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-[#94A3B8]">
        &ldquo;Get new games, daily challenges and arcade updates delivered to your inbox.&rdquo;
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4">
        <div
          className={`flex items-center h-[54px] w-full max-w-[420px] rounded-full bg-[#020304]/90 border transition-colors duration-200 pl-5 pr-1.5 ${
            isFocused
              ? "border-[#BEF43E]"
              : "border-[#526774]/80 hover:border-[#94A3B8]"
          }`}
        >
          <label htmlFor="footer-newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="footer-newsletter-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (feedback) setFeedback(null);
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Enter your email address"
            disabled={isSubmitting}
            aria-invalid={feedback?.type === "error" ? "true" : undefined}
            className="w-full min-w-0 bg-transparent font-mono text-xs sm:text-[13px] text-[#F1F5F9] placeholder:text-[#526774] focus:outline-none disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            aria-label="Subscribe to newsletter"
            className={`ml-2 shrink-0 w-[42px] h-[42px] rounded-full border flex items-center justify-center transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed ${
              isFocused || isSubmitting
                ? "border-[#BEF43E] text-[#BEF43E] bg-[#BEF43E]/10"
                : "border-[#35434B] text-[#94A3B8] hover:border-[#BEF43E] hover:text-[#BEF43E]"
            }`}
          >
            <WireframeGlobe spinning={isFocused} fast={isSubmitting} />
          </button>
        </div>

        {feedback && (
          <p
            role={feedback.type === "error" ? "alert" : "status"}
            className={`mt-2.5 font-mono text-[11px] leading-snug ${
              feedback.type === "success" ? "text-[#BEF43E]" : "text-[#F87171]"
            }`}
          >
            &gt; {feedback.message}
          </p>
        )}
      </form>
    </section>
  );
}
