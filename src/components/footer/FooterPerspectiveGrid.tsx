import React from "react";

/**
 * Retro arcade floor perspective grid starting near the vertical midpoint
 * and fading smoothly into the #020304 chassis background.
 */
export function FooterPerspectiveGrid() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-x-0 bottom-0 top-[44%] z-0 overflow-hidden"
    >
      {/* Subtle horizon hairline */}
      <div
        className="absolute inset-x-[6%] top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, #182029 22%, #35434B 50%, #182029 78%, transparent 100%)",
          opacity: 0.6,
        }}
      />

      {/* CSS 3D perspective floor plane anchored at bottom edge, converging to top-center horizon */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          perspective: "500px",
          perspectiveOrigin: "50% 0%",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 26%, rgba(0,0,0,0.98) 88%, rgba(0,0,0,0.55) 100%)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 26%, rgba(0,0,0,0.98) 88%, rgba(0,0,0,0.55) 100%)",
        }}
      >
        <div
          className="footer-perspective-plane absolute -inset-x-[35%] bottom-0 h-[280%]"
          style={{
            transformOrigin: "50% 100%",
            transform: "rotateX(65deg)",
            opacity: 0.85,
          }}
        />
      </div>

      {/* Edge vignette so left/right borders melt cleanly into #020304 */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 84% 78% at 50% 68%, transparent 45%, rgba(2, 3, 4, 0.9) 100%)",
        }}
      />
    </div>
  );
}
