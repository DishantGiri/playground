"use client";

import React from "react";
import { latLonToSvg, svgToLatLon } from "@/lib/games/locationQuiz";

export interface MapPin {
  id: string | number;
  label: string;
  lat: number;
  lon: number;
  color?: string;
}

interface WorldMapSvgProps {
  pins?: MapPin[];
  target?: { lat: number; lon: number; label: string } | null;
  interactive?: boolean;
  onPick?: (lat: number, lon: number) => void;
  className?: string;
}

// Stylized equirectangular continent paths mapped to 800x400 coordinates
const CONTINENT_PATHS = [
  // North America
  "M 55 58 L 120 42 L 220 46 L 265 62 L 245 88 L 285 96 L 270 128 L 225 148 L 200 176 L 176 196 L 154 180 L 126 154 L 114 114 L 78 95 Z",
  // Greenland
  "M 275 26 L 332 22 L 348 48 L 315 70 L 282 56 Z",
  // South America
  "M 218 202 L 266 212 L 296 244 L 286 286 L 256 332 L 236 364 L 220 342 L 214 274 L 202 232 Z",
  // Europe
  "M 378 58 L 434 48 L 468 58 L 474 96 L 444 114 L 414 120 L 386 112 L 372 86 Z",
  // Africa
  "M 374 134 L 438 130 L 476 154 L 494 196 L 468 256 L 442 292 L 416 280 L 398 224 L 366 184 L 362 154 Z",
  // Madagascar
  "M 498 242 L 508 244 L 504 274 L 492 270 Z",
  // Asia
  "M 474 52 L 575 42 L 690 54 L 748 76 L 718 112 L 686 142 L 656 172 L 616 186 L 584 202 L 552 178 L 522 182 L 484 150 L 466 112 Z",
  // Maritime SE Asia
  "M 624 204 L 664 210 L 684 226 L 648 232 L 620 220 Z",
  // Australia
  "M 648 258 L 718 252 L 738 286 L 716 322 L 664 316 L 638 288 Z",
  // Antarctica
  "M 80 382 L 720 382 L 740 398 L 60 398 Z",
];

export function WorldMapSvg({
  pins = [],
  target = null,
  interactive = true,
  onPick,
  className = "",
}: WorldMapSvgProps) {
  function handleClick(e: React.MouseEvent<SVGSVGElement>) {
    if (!interactive || !onPick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * 800;
    const y = ((e.clientY - rect.top) / rect.height) * 400;
    const { lat, lon } = svgToLatLon(x, y, 800, 400);
    onPick(Math.round(lat * 100) / 100, Math.round(lon * 100) / 100);
  }

  const targetPos = target ? latLonToSvg(target.lat, target.lon, 800, 400) : null;

  return (
    <svg
      viewBox="0 0 800 400"
      onClick={handleClick}
      role="img"
      aria-label="Interactive world map"
      className={`w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-225px)] h-auto mx-auto block rounded-2xl border border-white/15 bg-[#081322] select-none ${
        interactive ? "cursor-crosshair" : "cursor-default"
      } ${className}`}
    >
      <defs>
        <radialGradient id="oceanGlow" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="#122947" />
          <stop offset="100%" stopColor="#07111e" />
        </radialGradient>
      </defs>

      <rect width="800" height="400" fill="url(#oceanGlow)" />

      {/* Lat/Lon graticule */}
      {[100, 200, 300].map((y) => (
        <line
          key={`h-${y}`}
          x1="0"
          y1={y}
          x2="800"
          y2={y}
          stroke="#1e3554"
          strokeWidth={y === 200 ? 1.4 : 0.8}
          strokeDasharray={y === 200 ? undefined : "4 4"}
        />
      ))}
      {[160, 320, 400, 480, 640].map((x) => (
        <line
          key={`v-${x}`}
          x1={x}
          y1="0"
          x2={x}
          y2="400"
          stroke="#1e3554"
          strokeWidth={x === 400 ? 1.4 : 0.8}
          strokeDasharray={x === 400 ? undefined : "4 4"}
        />
      ))}

      {/* Continents */}
      {CONTINENT_PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="#1b3a4b"
          stroke="#3b7a8c"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ))}

      {/* Great-circle connector lines from guesses to target */}
      {targetPos &&
        pins.map((pin) => {
          const pos = latLonToSvg(pin.lat, pin.lon, 800, 400);
          return (
            <line
              key={`line-${pin.id}`}
              x1={pos.x}
              y1={pos.y}
              x2={targetPos.x}
              y2={targetPos.y}
              stroke={pin.color || "#a78bfa"}
              strokeWidth="2"
              strokeDasharray="5 4"
              opacity="0.85"
            />
          );
        })}

      {/* Player pins */}
      {pins.map((pin) => {
        const pos = latLonToSvg(pin.lat, pin.lon, 800, 400);
        const color = pin.color || "#38bdf8";
        return (
          <g key={`pin-${pin.id}`} transform={`translate(${pos.x}, ${pos.y})`}>
            <circle r="11" fill={color} opacity="0.24" />
            <circle r="5.5" fill={color} stroke="#04070d" strokeWidth="2" />
            <text
              y="-10"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="11"
              fontWeight="700"
              style={{ textShadow: "0 1px 3px #000" }}
            >
              {pin.label}
            </text>
          </g>
        );
      })}

      {/* Revealed target pin */}
      {targetPos && target && (
        <g transform={`translate(${targetPos.x}, ${targetPos.y})`}>
          <circle r="16" fill="#bef43e" opacity="0.25" />
          <circle r="7.5" fill="#bef43e" stroke="#052e16" strokeWidth="2.5" />
          <text
            y="22"
            textAnchor="middle"
            fill="#bef43e"
            fontSize="12"
            fontWeight="800"
            style={{ textShadow: "0 1px 4px #000" }}
          >
            {target.label}
          </text>
        </g>
      )}
    </svg>
  );
}
