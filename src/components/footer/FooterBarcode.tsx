import React from "react";

const BAR_PATTERN: Array<{ x: number; w: number; h?: number }> = [
  { x: 2, w: 3 },
  { x: 7, w: 1.5 },
  { x: 11, w: 4 },
  { x: 17, w: 1.5 },
  { x: 21, w: 2.5 },
  { x: 26, w: 1.5 },
  { x: 30, w: 4.5 },
  { x: 37, w: 2 },
  { x: 41, w: 1.5 },
  { x: 45, w: 3.5 },
  { x: 51, w: 2 },
  { x: 55, w: 4 },
  { x: 61, w: 1.5 },
  { x: 65, w: 2.5 },
  { x: 70, w: 3.5 },
  { x: 76, w: 1.5 },
  { x: 80, w: 4 },
  { x: 86, w: 2 },
  { x: 90, w: 1.5 },
  { x: 94, w: 3 },
  { x: 99, w: 2 },
  { x: 103, w: 4.5 },
  { x: 110, w: 1.5 },
  { x: 114, w: 3 },
  { x: 119, w: 2 },
  { x: 123, w: 3.5 },
  { x: 129, w: 1.5 },
  { x: 133, w: 4 },
  { x: 139, w: 1.5 },
  { x: 143, w: 3 },
];

/** Hardware-inspired vector barcode with hover laser sweep. */
export function FooterBarcode() {
  return (
    <div
      className="group relative inline-flex flex-col items-start select-none"
      aria-label="Arcade hardware serial BRD-ARCADE-001"
    >
      <div className="relative overflow-hidden py-1 pr-2">
        <svg
          viewBox="0 0 148 34"
          className="w-[144px] h-[32px] text-[#94A3B8] transition-colors duration-200 group-hover:text-[#F1F5F9]"
          fill="currentColor"
          aria-hidden="true"
        >
          {BAR_PATTERN.map((bar, index) => (
            <rect
              key={bar.x}
              x={bar.x}
              y={index === 0 || index === BAR_PATTERN.length - 1 ? 0 : 2}
              width={bar.w}
              height={index === 0 || index === BAR_PATTERN.length - 1 ? 34 : 28}
              rx="0.4"
            />
          ))}
        </svg>
        <div
          aria-hidden="true"
          className="footer-barcode-laser pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-transparent via-[#BEF43E]/70 to-transparent"
        />
      </div>
      <span className="mt-1 font-mono text-[10px] tracking-[0.22em] text-[#94A3B8] group-hover:text-[#BEF43E] transition-colors duration-200 uppercase">
        BRD-ARCADE-001
      </span>
    </div>
  );
}
