"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

interface ActiveInputs {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  btnA: boolean;
  btnB: boolean;
  btnX: boolean;
  btnY: boolean;
  l1: boolean;
  r1: boolean;
  stickLX: number;
  stickLY: number;
  stickRX: number;
  stickRY: number;
}

const DEFAULT_INPUTS: ActiveInputs = {
  up: false,
  down: false,
  left: false,
  right: false,
  btnA: false,
  btnB: false,
  btnX: false,
  btnY: false,
  l1: false,
  r1: false,
  stickLX: 0,
  stickLY: 0,
  stickRX: 0,
  stickRY: 0,
};

const SPRING_CFG = { stiffness: 170, damping: 20, mass: 0.6 };

/**
 * Interactive wireframe dual-hand controller hardware blueprint.
 * Responds to cursor 3D tilt, hover illumination, focused keyboard
 * (Arrow / WASD / Space), and optional physical Gamepad API events.
 */
export function FooterController() {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [keysDown, setKeysDown] = useState<Set<string>>(() => new Set());
  const [pointerStick, setPointerStick] = useState({ x: 0, y: 0 });
  const [gamepadInputs, setGamepadInputs] = useState<ActiveInputs>(DEFAULT_INPUTS);

  const targetTiltX = useMotionValue(0);
  const targetTiltY = useMotionValue(0);
  const rotateX = useSpring(targetTiltX, SPRING_CFG);
  const rotateY = useSpring(targetTiltY, SPRING_CFG);

  // Optional Web Gamepad API integration — active only while a physical pad is attached
  useEffect(() => {
    if (typeof navigator === "undefined" || !("getGamepads" in navigator)) return;

    let rafId = 0;

    const pollGamepad = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const activePad = Array.from(pads).find((pad): pad is Gamepad => Boolean(pad && pad.connected));
      if (!activePad) {
        setGamepadConnected(false);
        return;
      }

      const deadzone = (val: number) => (Math.abs(val) < 0.16 ? 0 : val);
      const ax0 = deadzone(activePad.axes[0] ?? 0);
      const ax1 = deadzone(activePad.axes[1] ?? 0);
      const ax2 = deadzone(activePad.axes[2] ?? 0);
      const ax3 = deadzone(activePad.axes[3] ?? 0);

      setGamepadInputs({
        btnA: Boolean(activePad.buttons[0]?.pressed),
        btnB: Boolean(activePad.buttons[1]?.pressed),
        btnX: Boolean(activePad.buttons[2]?.pressed),
        btnY: Boolean(activePad.buttons[3]?.pressed),
        l1: Boolean(activePad.buttons[4]?.pressed),
        r1: Boolean(activePad.buttons[5]?.pressed),
        up: Boolean(activePad.buttons[12]?.pressed),
        down: Boolean(activePad.buttons[13]?.pressed),
        left: Boolean(activePad.buttons[14]?.pressed),
        right: Boolean(activePad.buttons[15]?.pressed),
        stickLX: ax0 * 5,
        stickLY: ax1 * 5,
        stickRX: ax2 * 5,
        stickRY: ax3 * 5,
      });

      rafId = requestAnimationFrame(pollGamepad);
    };

    const startPolling = () => {
      setGamepadConnected(true);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(pollGamepad);
    };

    const onConnected = () => startPolling();
    const onDisconnected = () => {
      const pads = navigator.getGamepads?.() ?? [];
      if (!Array.from(pads).some((p) => p?.connected)) {
        cancelAnimationFrame(rafId);
        setGamepadConnected(false);
        setGamepadInputs(DEFAULT_INPUTS);
      }
    };

    window.addEventListener("gamepadconnected", onConnected);
    window.addEventListener("gamepaddisconnected", onDisconnected);

    const existingPads = navigator.getGamepads?.() ?? [];
    if (Array.from(existingPads).some((p) => p?.connected)) {
      startPolling();
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("gamepadconnected", onConnected);
      window.removeEventListener("gamepaddisconnected", onDisconnected);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const clampedX = Math.max(-1, Math.min(1, nx));
    const clampedY = Math.max(-1, Math.min(1, ny));

    targetTiltY.set(clampedX * 7);
    targetTiltX.set(-clampedY * 6);
    setPointerStick({ x: clampedX * 3.5, y: clampedY * 3.5 });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    targetTiltX.set(0);
    targetTiltY.set(0);
    setPointerStick({ x: 0, y: 0 });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const key = e.key.toLowerCase();
    const watched = new Set([
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "w",
      "a",
      "s",
      "d",
      " ",
    ]);
    if (!watched.has(key)) return;

    // Only prevent page scroll when the controller schematic itself holds focus
    if (key.startsWith("arrow") || key === " ") {
      e.preventDefault();
    }

    setKeysDown((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const key = e.key.toLowerCase();
    setKeysDown((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  };

  const wasdX = (keysDown.has("d") ? 4.5 : 0) - (keysDown.has("a") ? 4.5 : 0);
  const wasdY = (keysDown.has("s") ? 4.5 : 0) - (keysDown.has("w") ? 4.5 : 0);

  const upLit = keysDown.has("arrowup") || gamepadInputs.up;
  const downLit = keysDown.has("arrowdown") || gamepadInputs.down;
  const leftLit = keysDown.has("arrowleft") || gamepadInputs.left;
  const rightLit = keysDown.has("arrowright") || gamepadInputs.right;
  const aLit = keysDown.has(" ") || gamepadInputs.btnA;
  const bLit = gamepadInputs.btnB;
  const xLit = gamepadInputs.btnX;
  const yLit = gamepadInputs.btnY;
  const l1Lit = gamepadInputs.l1;
  const r1Lit = gamepadInputs.r1;

  const stickLX = wasdX !== 0 || wasdY !== 0 ? wasdX : gamepadInputs.stickLX || pointerStick.x;
  const stickLY = wasdX !== 0 || wasdY !== 0 ? wasdY : gamepadInputs.stickLY || pointerStick.y;
  const stickRX = gamepadInputs.stickRX || pointerStick.x;
  const stickRY = gamepadInputs.stickRY || pointerStick.y;

  const activeHighlight = isHovered || isFocused;
  const mainStroke = activeHighlight ? "#BEF43E" : "#526774";
  const secondaryStroke = activeHighlight ? "#526774" : "#35434B";
  const detailStroke = activeHighlight ? "#E2F9A6" : "#94A3B8";

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="region"
      aria-label="Interactive wireframe gaming controller. Focus and press Arrow keys, WASD, or Space to trigger controller inputs."
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onFocus={() => setIsFocused(true)}
      onBlur={() => {
        setIsFocused(false);
        setKeysDown(new Set());
      }}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      className="relative flex flex-col items-center justify-center w-full select-none outline-none focus-visible:outline-none cursor-crosshair"
      style={{ perspective: "900px" }}
    >
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        className={`w-full max-w-[270px] sm:max-w-[310px] lg:max-w-[360px] xl:max-w-[400px] transition-[opacity,filter] duration-200 ${
          activeHighlight ? "opacity-100" : "opacity-80"
        }`}
      >
        <svg
          viewBox="0 0 460 320"
          fill="none"
          className="w-full h-auto overflow-visible"
          style={
            activeHighlight
              ? { filter: "drop-shadow(0 0 8px rgba(190, 244, 62, 0.16))" }
              : undefined
          }
          aria-hidden="true"
        >
          {/* Blueprint alignment crosshairs & datum ticks */}
          <g stroke={secondaryStroke} strokeWidth="0.9" opacity="0.65">
            <line x1="230" y1="14" x2="230" y2="275" strokeDasharray="3 5" />
            <line x1="48" y1="152" x2="412" y2="152" strokeDasharray="3 5" />
            <path d="M56 36 H70 M63 29 V43" />
            <path d="M390 36 H404 M397 29 V43" />
            <path d="M196 26 H264" />
            <circle cx="230" cy="26" r="2" />
          </g>

          {/* Shoulder Triggers L1 / R1 */}
          <path
            d="M116 54 C126 39 149 35 178 41 L182 51"
            stroke={l1Lit ? "#BEF43E" : mainStroke}
            strokeWidth={l1Lit ? "2.4" : "1.7"}
            strokeLinecap="round"
            className="transition-colors duration-200"
          />
          <path
            d="M126 45 L168 41"
            stroke={l1Lit ? "#BEF43E" : detailStroke}
            strokeWidth="1"
            opacity="0.7"
          />

          <path
            d="M344 54 C334 39 311 35 282 41 L278 51"
            stroke={r1Lit ? "#BEF43E" : mainStroke}
            strokeWidth={r1Lit ? "2.4" : "1.7"}
            strokeLinecap="round"
            className="transition-colors duration-200"
          />
          <path
            d="M334 45 L292 41"
            stroke={r1Lit ? "#BEF43E" : detailStroke}
            strokeWidth="1"
            opacity="0.7"
          />

          {/* Primary Controller Body Silhouette & Contours */}
          <path
            d="M122 54 C144 48 168 50 186 58 H274 C292 50 316 48 338 54 C362 61 378 86 382 126 L388 188 C390 218 370 242 344 242 C324 242 311 224 300 198 C293 181 280 172 256 172 H204 C180 172 167 181 160 198 C149 224 136 242 116 242 C90 242 70 218 72 188 L78 126 C82 86 98 61 122 54 Z"
            stroke={mainStroke}
            strokeWidth="1.9"
            strokeLinejoin="round"
            className="transition-colors duration-200"
          />

          {/* Inner Architectural Frame & Palm Panel Seams */}
          <path
            d="M126 64 C146 59 169 61 186 67 H274 C291 61 314 59 334 64 C350 69 364 89 368 122"
            stroke={secondaryStroke}
            strokeWidth="1.15"
            fill="none"
          />
          <path
            d="M92 122 C96 89 110 69 126 64"
            stroke={secondaryStroke}
            strokeWidth="1.15"
          />
          <path
            d="M174 166 C190 156 202 154 230 154 C258 154 270 156 286 166"
            stroke={secondaryStroke}
            strokeWidth="1.1"
          />

          {/* Center Telemetry Touchpad / OLED Bridge */}
          <path
            d="M196 64 H264 L258 92 H202 Z"
            stroke={detailStroke}
            strokeWidth="1.35"
            strokeLinejoin="round"
            className="transition-colors duration-200"
          />
          <line x1="208" y1="73" x2="252" y2="73" stroke={secondaryStroke} strokeWidth="1" />
          <line x1="212" y1="81" x2="248" y2="81" stroke={secondaryStroke} strokeWidth="1" />
          <circle cx="230" cy="111" r="4.5" stroke={detailStroke} strokeWidth="1.2" />
          <rect x="197" y="102" width="12" height="5" rx="2.5" stroke={detailStroke} strokeWidth="1.1" />
          <rect x="251" y="102" width="12" height="5" rx="2.5" stroke={detailStroke} strokeWidth="1.1" />
          <path
            d="M214 126 H246 M220 132 H240 M225 138 H235"
            stroke={secondaryStroke}
            strokeWidth="1.1"
            strokeLinecap="round"
          />

          {/* Left Directional Pad (D-Pad) */}
          <g>
            <circle cx="150" cy="106" r="27" stroke={secondaryStroke} strokeWidth="1.1" />
            {/* Up Arm */}
            <path
              d="M143 99 V84 H157 V99 Z"
              stroke={upLit ? "#BEF43E" : detailStroke}
              fill={upLit ? "rgba(190, 244, 62, 0.28)" : "none"}
              strokeWidth={upLit ? "2" : "1.4"}
              strokeLinejoin="round"
              className="transition-colors duration-150"
            />
            {/* Down Arm */}
            <path
              d="M143 113 V128 H157 V113 Z"
              stroke={downLit ? "#BEF43E" : detailStroke}
              fill={downLit ? "rgba(190, 244, 62, 0.28)" : "none"}
              strokeWidth={downLit ? "2" : "1.4"}
              strokeLinejoin="round"
              className="transition-colors duration-150"
            />
            {/* Left Arm */}
            <path
              d="M143 99 H128 V113 H143 Z"
              stroke={leftLit ? "#BEF43E" : detailStroke}
              fill={leftLit ? "rgba(190, 244, 62, 0.28)" : "none"}
              strokeWidth={leftLit ? "2" : "1.4"}
              strokeLinejoin="round"
              className="transition-colors duration-150"
            />
            {/* Right Arm */}
            <path
              d="M157 99 H172 V113 H157 Z"
              stroke={rightLit ? "#BEF43E" : detailStroke}
              fill={rightLit ? "rgba(190, 244, 62, 0.28)" : "none"}
              strokeWidth={rightLit ? "2" : "1.4"}
              strokeLinejoin="round"
              className="transition-colors duration-150"
            />
            <circle cx="150" cy="106" r="4" stroke={secondaryStroke} strokeWidth="1" />
          </g>

          {/* Right Face Action Buttons (Diamond Y / X / B / A) */}
          <g>
            <circle cx="310" cy="106" r="28" stroke={secondaryStroke} strokeWidth="1.1" />
            {/* Y (Top) */}
            <circle
              cx="310"
              cy="87"
              r="7.5"
              stroke={yLit ? "#BEF43E" : detailStroke}
              fill={yLit ? "rgba(190, 244, 62, 0.3)" : "none"}
              strokeWidth={yLit ? "2" : "1.4"}
              className="transition-colors duration-150"
            />
            {/* X (Left) */}
            <circle
              cx="291"
              cy="106"
              r="7.5"
              stroke={xLit ? "#BEF43E" : detailStroke}
              fill={xLit ? "rgba(190, 244, 62, 0.3)" : "none"}
              strokeWidth={xLit ? "2" : "1.4"}
              className="transition-colors duration-150"
            />
            {/* B (Right) */}
            <circle
              cx="329"
              cy="106"
              r="7.5"
              stroke={bLit ? "#BEF43E" : detailStroke}
              fill={bLit ? "rgba(190, 244, 62, 0.3)" : "none"}
              strokeWidth={bLit ? "2" : "1.4"}
              className="transition-colors duration-150"
            />
            {/* A (Bottom - Spacebar primary action) */}
            <circle
              cx="310"
              cy="125"
              r="7.5"
              stroke={aLit ? "#BEF43E" : detailStroke}
              fill={aLit ? "rgba(190, 244, 62, 0.35)" : "none"}
              strokeWidth={aLit ? "2.2" : "1.4"}
              className="transition-colors duration-150"
            />
            <circle
              cx="310"
              cy="125"
              r="2.2"
              fill={aLit ? "#BEF43E" : secondaryStroke}
            />
          </g>

          {/* Left Analog Stick Gimbal + Dynamic Deflecting Cap */}
          <g>
            <circle cx="188" cy="152" r="22" stroke={secondaryStroke} strokeWidth="1.2" />
            <circle cx="188" cy="152" r="16" stroke={mainStroke} strokeWidth="1.1" strokeDasharray="2 3" />
            <g
              transform={`translate(${stickLX.toFixed(2)}, ${stickLY.toFixed(2)})`}
              style={{ transition: "transform 90ms ease-out" }}
            >
              <circle
                cx="188"
                cy="152"
                r="12"
                stroke={wasdX !== 0 || wasdY !== 0 || activeHighlight ? "#BEF43E" : detailStroke}
                fill={wasdX !== 0 || wasdY !== 0 ? "rgba(190, 244, 62, 0.16)" : "none"}
                strokeWidth="1.6"
              />
              <circle cx="188" cy="152" r="6.5" stroke={secondaryStroke} strokeWidth="1" />
            </g>
          </g>

          {/* Right Analog Stick Gimbal + Dynamic Deflecting Cap */}
          <g>
            <circle cx="272" cy="152" r="22" stroke={secondaryStroke} strokeWidth="1.2" />
            <circle cx="272" cy="152" r="16" stroke={mainStroke} strokeWidth="1.1" strokeDasharray="2 3" />
            <g
              transform={`translate(${stickRX.toFixed(2)}, ${stickRY.toFixed(2)})`}
              style={{ transition: "transform 90ms ease-out" }}
            >
              <circle
                cx="272"
                cy="152"
                r="12"
                stroke={activeHighlight ? "#BEF43E" : detailStroke}
                strokeWidth="1.6"
              />
              <circle cx="272" cy="152" r="6.5" stroke={secondaryStroke} strokeWidth="1" />
            </g>
          </g>

          {/* LEFT WIREFRAME HAND GRIPPING CONTROLLER */}
          <g strokeLinecap="round" strokeLinejoin="round">
            {/* Left index finger over L1 edge */}
            <path
              d="M94 86 C86 68 96 47 120 42 C131 40 139 46 135 55 C128 60 116 61 108 72"
              stroke={detailStroke}
              strokeWidth="1.5"
            />
            {/* Left palm + outer grip wrap */}
            <path
              d="M42 294 L66 226 C57 195 57 156 68 122 C74 104 86 92 100 88"
              stroke={detailStroke}
              strokeWidth="1.65"
            />
            <path
              d="M108 300 L124 242 C136 238 148 228 156 212"
              stroke={detailStroke}
              strokeWidth="1.65"
            />
            {/* Articulated middle, ring, and pinky fingers curling around left grip */}
            <path
              d="M66 134 C82 134 94 142 93 154 C92 164 78 166 64 162"
              stroke={mainStroke}
              strokeWidth="1.45"
            />
            <path
              d="M64 164 C80 165 92 174 90 185 C88 195 74 196 63 190"
              stroke={mainStroke}
              strokeWidth="1.45"
            />
            <path
              d="M65 193 C79 196 89 204 86 214 C84 222 72 222 65 215"
              stroke={mainStroke}
              strokeWidth="1.45"
            />
            {/* Left Thumb resting gracefully toward Left Analog / D-Pad */}
            <path
              d="M84 198 C94 176 112 152 134 142 C148 135 162 142 160 156 C158 169 141 180 124 190 C112 197 104 208 102 224"
              stroke={detailStroke}
              strokeWidth="1.65"
            />
            {/* Left thumb joint crease & wireframe thumbnail */}
            <path
              d="M124 152 C128 159 131 164 132 171"
              stroke={secondaryStroke}
              strokeWidth="1.1"
            />
            <path
              d="M142 145 C150 144 155 149 152 157 C148 161 142 159 140 153 Z"
              stroke={secondaryStroke}
              strokeWidth="1.05"
            />
            {/* Wrist hardware contour & wireframe cuff ribs */}
            <path
              d="M54 270 L108 286 M60 250 L114 266"
              stroke={secondaryStroke}
              strokeWidth="1.05"
              strokeDasharray="3 3"
            />
          </g>

          {/* RIGHT WIREFRAME HAND GRIPPING CONTROLLER */}
          <g strokeLinecap="round" strokeLinejoin="round">
            {/* Right index finger over R1 edge */}
            <path
              d="M366 86 C374 68 364 47 340 42 C329 40 321 46 325 55 C332 60 344 61 352 72"
              stroke={detailStroke}
              strokeWidth="1.5"
            />
            {/* Right palm + outer grip wrap */}
            <path
              d="M418 294 L394 226 C403 195 403 156 392 122 C386 104 374 92 360 88"
              stroke={detailStroke}
              strokeWidth="1.65"
            />
            <path
              d="M352 300 L336 242 C324 238 312 228 304 212"
              stroke={detailStroke}
              strokeWidth="1.65"
            />
            {/* Articulated middle, ring, and pinky fingers curling around right grip */}
            <path
              d="M394 134 C378 134 366 142 367 154 C368 164 382 166 396 162"
              stroke={mainStroke}
              strokeWidth="1.45"
            />
            <path
              d="M396 164 C380 165 368 174 370 185 C372 195 386 196 397 190"
              stroke={mainStroke}
              strokeWidth="1.45"
            />
            <path
              d="M395 193 C381 196 371 204 374 214 C376 222 388 222 395 215"
              stroke={mainStroke}
              strokeWidth="1.45"
            />
            {/* Right Thumb poised over Action Cluster / Right Stick */}
            <path
              d="M376 198 C366 176 348 150 328 138 C314 130 300 137 302 151 C304 164 321 176 336 188 C348 197 356 208 358 224"
              stroke={detailStroke}
              strokeWidth="1.65"
            />
            {/* Right thumb joint crease & wireframe thumbnail */}
            <path
              d="M337 149 C333 156 330 161 329 168"
              stroke={secondaryStroke}
              strokeWidth="1.1"
            />
            <path
              d="M318 140 C310 139 305 144 308 152 C312 156 318 154 320 148 Z"
              stroke={secondaryStroke}
              strokeWidth="1.05"
            />
            {/* Wrist hardware contour & wireframe cuff ribs */}
            <path
              d="M406 270 L352 286 M400 250 L346 266"
              stroke={secondaryStroke}
              strokeWidth="1.05"
              strokeDasharray="3 3"
            />
          </g>
        </svg>
      </motion.div>

      {/* Subtle interactive telemetry caption */}
      <div className="mt-1 flex flex-wrap items-center justify-center gap-3 font-mono text-[9px] tracking-[0.2em] uppercase text-[#526774]">
        <span className={activeHighlight ? "text-[#BEF43E]" : ""}>
          [ARROWS · WASD · SPACE]
        </span>
        {gamepadConnected && (
          <span className="text-[#BEF43E]">GAMEPAD LINKED</span>
        )}
      </div>
    </div>
  );
}
