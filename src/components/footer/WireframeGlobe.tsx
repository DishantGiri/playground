import React from "react";

interface WireframeGlobeProps {
  spinning?: boolean;
  fast?: boolean;
  className?: string;
}

/** Crisp geometric wireframe globe SVG for the newsletter submit trigger. */
export function WireframeGlobe({
  spinning = false,
  fast = false,
  className = "",
}: WireframeGlobeProps) {
  const spinClass = fast
    ? "footer-globe-fast"
    : spinning
      ? "footer-globe-spin"
      : "footer-globe-idle";

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`w-5 h-5 ${spinClass} ${className}`}
    >
      <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1.35" />
      <ellipse cx="16" cy="16" rx="6.2" ry="12" stroke="currentColor" strokeWidth="1.15" />
      <ellipse
        cx="16"
        cy="16"
        rx="12"
        ry="5.2"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <line x1="4" y1="16" x2="28" y2="16" stroke="currentColor" strokeWidth="1.1" />
      <line x1="16" y1="4" x2="16" y2="28" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="16" cy="16" r="1.4" fill="currentColor" />
    </svg>
  );
}
