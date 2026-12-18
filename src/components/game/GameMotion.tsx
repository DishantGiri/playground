"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion, type Transition } from "framer-motion";

/**
 * Checks both OS `prefers-reduced-motion` and the in-game `GameShell` `[data-reduce="true"]` toggle.
 */
export function useGameReducedMotion(): boolean {
  const osReduced = useReducedMotion();
  const [shellReduced, setShellReduced] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const shell = document.querySelector(".game-shell");
    if (!shell) return;

    const sync = () => {
      setShellReduced(shell.getAttribute("data-reduce") === "true");
    };
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(shell, { attributes: true, attributeFilter: ["data-reduce"] });
    return () => observer.disconnect();
  }, []);

  return Boolean(osReduced || shellReduced);
}

const SPRING_FAST: Transition = { type: "spring", stiffness: 460, damping: 28 };
const REDUCED_FADE: Transition = { duration: 0.14 };

export function GamePop({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useGameReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 0.35 } : { opacity: 0, scale: 0.88, y: 8 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      transition={reduced ? REDUCED_FADE : { ...SPRING_FAST, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function GameShake({
  children,
  shakeKey,
  className = "",
}: {
  children: React.ReactNode;
  shakeKey: number;
  className?: string;
}) {
  const reduced = useGameReducedMotion();
  return (
    <motion.div
      key={shakeKey}
      initial={false}
      animate={
        shakeKey > 0 && !reduced
          ? { x: [0, -7, 7, -5, 4, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.32, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScorePulse({
  value,
  children,
  className = "",
}: {
  value: string | number;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useGameReducedMotion();
  return (
    <motion.span
      key={String(value)}
      initial={reduced ? { opacity: 0.7 } : { scale: 1.18, opacity: 0.85 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={reduced ? REDUCED_FADE : SPRING_FAST}
      className={`inline-flex items-center ${className}`}
    >
      {children}
    </motion.span>
  );
}

export function TurnBeacon({
  active,
  colorClass = "bg-lime-400",
}: {
  active: boolean;
  colorClass?: string;
}) {
  const reduced = useGameReducedMotion();
  if (!active) {
    return <span className="inline-block w-2 h-2 rounded-full bg-slate-500/40" aria-hidden="true" />;
  }
  return (
    <span className="relative inline-flex w-2.5 h-2.5" aria-hidden="true">
      {!reduced && (
        <span
          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${colorClass}`}
        />
      )}
      <span className={`relative inline-flex rounded-full w-2.5 h-2.5 ${colorClass}`} />
    </span>
  );
}

export function VictoryCallout({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useGameReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      transition={reduced ? REDUCED_FADE : { type: "spring", stiffness: 360, damping: 24 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
