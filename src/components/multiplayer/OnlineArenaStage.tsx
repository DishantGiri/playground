"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, Flame, Volume2, VolumeX, Zap } from "lucide-react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { ScorePulse } from "@/components/game/GameMotion";
import { PlayerScoreboard, buildScoreboardEntries } from "@/components/multiplayer/PlayerScoreboard";
import { WinnerPodium } from "@/components/multiplayer/WinnerPodium";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  seat: number;
  offset: number;
  busy: boolean;
  error: string;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  onLeave: () => void;
}

const SEAT_COLORS = ["#bef43e", "#38bdf8", "#f472b6", "#fbbf24", "#a78bfa", "#34d399", "#fb7185", "#93c5fd"];

const GAME_LABELS: Record<string, string> = {
  "snake-battle": "Snake Battle",
  "balloon-battle": "Balloon Battle",
  "archery-duel": "Archery Duel",
  "air-hockey": "Air Hockey",
  "pool-battle": "Pool Battle",
  "territory-wars": "Territory Wars",
  "king-of-the-platform": "King of the Platform",
  "last-one-standing": "Last One Standing",
  "alien-arena": "Alien Arena",
  "alien-racing": "Alien Racing",
};

export function OnlineArenaStage({ room, seat, offset, busy, onAction, onLeave, error }: Props) {
  const s = room.arena!;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [aimX, setAimX] = useState(0);
  const [aimY, setAimY] = useState(0);
  const [poolAngle, setPoolAngle] = useState(0);
  const [poolPower, setPoolPower] = useState(72);

  useEffect(() => sound.subscribe(setMuted), []);

  const done = s.phase === "done";
  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setNowMs(Date.now()), 120);
    return () => clearInterval(id);
  }, [done]);

  const now = nowMs + offset;
  const left = Math.max(0, (s.until - now) / 1000);
  const seatName = (n: number) =>
    n === seat ? "You" : room.players.find((p) => p.playerNumber === n)?.name || `Seat #${n}`;

  const sortedSeats = [...s.players].sort((a, b) => (s.scores[b] ?? 0) - (s.scores[a] ?? 0));

  // Keyboard shortcuts for arcade & turn-based controls
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done || (e.target as HTMLElement)?.closest("input,textarea")) return;
      if (s.game === "snake-battle") {
        const map: Record<string, "U" | "D" | "L" | "R"> = {
          ArrowUp: "U", KeyW: "U", ArrowDown: "D", KeyS: "D", ArrowLeft: "L", KeyA: "L", ArrowRight: "R", KeyD: "R",
        };
        if (map[e.code]) {
          e.preventDefault();
          void onAction("steer", { dir: map[e.code] });
        }
      } else if (s.game === "king-of-the-platform" || s.game === "alien-arena") {
        const vec: Record<string, { dx: number; dy: number }> = {
          ArrowUp: { dx: 0, dy: -1 }, KeyW: { dx: 0, dy: -1 },
          ArrowDown: { dx: 0, dy: 1 }, KeyS: { dx: 0, dy: 1 },
          ArrowLeft: { dx: -1, dy: 0 }, KeyA: { dx: -1, dy: 0 },
          ArrowRight: { dx: 1, dy: 0 }, KeyD: { dx: 1, dy: 0 },
        };
        if (vec[e.code]) {
          e.preventDefault();
          void onAction(s.game === "alien-arena" ? "arena_move" : "move_vec", vec[e.code]);
        } else if (e.code === "Space") {
          e.preventDefault();
          if (s.game === "alien-arena") {
            void onAction("fire_pulse", { angle: (poolAngle * Math.PI) / 180 });
          } else {
            void onAction("dash", { dx: 1, dy: 0 });
          }
        }
      } else if (s.game === "last-one-standing") {
        const stepMap: Record<string, { dx: number; dy: number }> = {
          ArrowUp: { dx: 0, dy: -1 }, KeyW: { dx: 0, dy: -1 },
          ArrowDown: { dx: 0, dy: 1 }, KeyS: { dx: 0, dy: 1 },
          ArrowLeft: { dx: -1, dy: 0 }, KeyA: { dx: -1, dy: 0 },
          ArrowRight: { dx: 1, dy: 0 }, KeyD: { dx: 1, dy: 0 },
        };
        if (stepMap[e.code]) {
          e.preventDefault();
          void onAction("step_tile", stepMap[e.code]);
        }
      } else if (s.game === "alien-racing") {
        if (e.code === "ArrowUp" || e.code === "KeyW") {
          e.preventDefault();
          void onAction("race_steer", { laneDelta: -1 });
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          e.preventDefault();
          void onAction("race_steer", { laneDelta: 1 });
        } else if (e.code === "Space") {
          e.preventDefault();
          void onAction("race_steer", { laneDelta: 0, boost: true });
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, s.game, poolAngle, onAction]);

  return (
    <div className="w-full max-w-none mx-auto px-2 sm:px-4 py-2">
      <header className="flex items-center gap-2 text-sm font-bold mb-3">
        <strong className="mr-auto text-slate-100">
          {GAME_LABELS[s.game] ?? s.game} · {room.code}
        </strong>
        <button
          className="h-10 w-10 grid place-items-center rounded-xl bg-white/5 hover:bg-white/10"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={() => sound.toggleMute()}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button className="rounded-xl bg-white/10 hover:bg-white/15 h-10 px-4" onClick={onLeave}>
          Leave
        </button>
      </header>

      <section className="border border-white/10 rounded-3xl overflow-hidden bg-[#151823]">
        {done ? (
          <div className="p-4 sm:p-6">
            <WinnerPodium
              title={
                s.winners.length > 0
                  ? `${s.winners.map(seatName).join(" & ")} ${s.winners.length === 1 ? "wins!" : "tie!"}`
                  : "Match Complete"
              }
              subtitle={s.notice}
              standings={sortedSeats.map((pNum) => {
                const p = room.players.find((pl) => pl.playerNumber === pNum);
                return {
                  playerNumber: pNum,
                  name: p?.name || seatName(pNum),
                  avatarId: p?.avatar,
                  score: s.scores[pNum] ?? 0,
                  isYou: pNum === seat,
                  isHost: p?.role === "host",
                };
              })}
              isSubmitting={busy}
              onPlayAgain={() => void onAction("rematch")}
              onReturnToLobby={() => void onAction("return_to_lobby")}
              onLeaveRoom={onLeave}
            />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-3 text-xs sm:text-sm font-bold border-b border-white/10 bg-black/20">
              <span className="text-slate-300">
                {s.maxRounds > 1 ? `Round ${s.round} / ${s.maxRounds}` : `${s.alive.length} active`}
              </span>
              <span className="text-lime-300">
                <ScorePulse value={s.scores[seat] ?? 0}>{s.scores[seat] ?? 0}</ScorePulse> pts
              </span>
              <span className={`font-mono text-base transition-colors ${left < 5 ? "text-rose-400 animate-pulse" : "text-slate-200"}`}>
                {left.toFixed(1)}s
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <p role="status" className="text-center text-sm font-semibold text-slate-200">
                {s.notice}
              </p>

              {/* 1. SNAKE BATTLE */}
              {s.game === "snake-battle" && s.snakes && (
                <div className="space-y-3">
                  <svg viewBox="0 0 400 300" className="w-full rounded-2xl border border-white/15 bg-[#090d16]">
                    <defs>
                      <pattern id="snake-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                        <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#ffffff08" strokeWidth="0.6" />
                      </pattern>
                    </defs>
                    <rect width="400" height="300" fill="url(#snake-grid)" />
                    {s.foods?.map((f, idx) => (
                      <g key={idx} transform={`translate(${f.x * 10 + 5}, ${f.y * 10 + 5})`}>
                        <circle r="6" fill="#fbbf2433" />
                        <circle r="3.8" fill="#fbbf24" />
                      </g>
                    ))}
                    {Object.values(s.snakes).map((sn) =>
                      sn.alive
                        ? sn.cells.map((c, ci) => {
                            const isHead = ci === 0;
                            const fill = SEAT_COLORS[(sn.seat - 1) % SEAT_COLORS.length];
                            return (
                              <g
                                key={`${sn.seat}-${ci}`}
                                transform={`translate(${c.x * 10 + 1}, ${c.y * 10 + 1})`}
                                style={{ transition: "transform 90ms linear" }}
                              >
                                <rect
                                  width="8"
                                  height="8"
                                  rx={isHead ? 3.5 : 2.5}
                                  fill={fill}
                                  opacity={isHead ? 1 : 0.78}
                                />
                                {isHead && (
                                  <>
                                    <circle cx="2.5" cy="2.5" r="1" fill="#090B10" />
                                    <circle cx="5.5" cy="2.5" r="1" fill="#090B10" />
                                  </>
                                )}
                              </g>
                            );
                          })
                        : null
                    )}
                  </svg>
                  <div className="flex justify-center gap-2">
                    {(["L", "U", "D", "R"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => void onAction("steer", { dir: d })}
                        className="h-11 w-14 rounded-xl bg-white/10 hover:bg-white/15 active:scale-95 grid place-items-center text-white transition"
                      >
                        {d === "L" ? <ArrowLeft size={18} /> : d === "U" ? <ArrowUp size={18} /> : d === "D" ? <ArrowDown size={18} /> : <ArrowRight size={18} />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. BALLOON BATTLE */}
              {s.game === "balloon-battle" && s.balloons && (
                <svg
                  viewBox="0 0 600 360"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 600;
                    const y = ((e.clientY - rect.top) / rect.height) * 360;
                    sound.playClick();
                    void onAction("pop_balloon", { x, y });
                  }}
                  className="w-full rounded-2xl border border-white/15 bg-gradient-to-b from-[#0b1736] to-[#1a1840] cursor-crosshair select-none"
                >
                  {s.balloons.map((b) => {
                    const fill =
                      b.kind === "decoy" ? "#be123c" : b.kind === "gold" ? "#fbbf24" : b.kind === "sky" ? "#38bdf8" : "#bef43e";
                    return (
                      <g
                        key={b.id}
                        transform={`translate(${b.x}, ${b.y})`}
                        style={{ transition: "transform 85ms linear" }}
                      >
                        <line x1="0" y1={b.r} x2="0" y2={b.r + 22} stroke="#ffffff55" strokeWidth="1.5" />
                        <circle r={b.r} fill={fill} />
                        <ellipse cx={-b.r * 0.3} cy={-b.r * 0.3} rx={b.r * 0.25} ry={b.r * 0.16} fill="#ffffff66" />
                        {b.kind === "decoy" && (
                          <line x1="-12" y1="-12" x2="12" y2="12" stroke="#09090b" strokeWidth="4" />
                        )}
                      </g>
                    );
                  })}
                </svg>
              )}

              {/* 3. ARCHERY DUEL */}
              {s.game === "archery-duel" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-4 text-xs font-mono text-sky-300">
                    <span>Wind Drift: ({(s.windX ?? 0) > 0 ? `+${s.windX}` : s.windX}, {(s.windY ?? 0) > 0 ? `+${s.windY}` : s.windY})</span>
                  </div>
                  <svg
                    viewBox="-110 -110 220 220"
                    onClick={(e) => {
                      if (s.archeryPendingSeats?.includes(seat) || s.phase !== "active") return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = Math.round(((e.clientX - rect.left) / rect.width) * 220 - 110);
                      const y = Math.round(((e.clientY - rect.top) / rect.height) * 220 - 110);
                      setAimX(x);
                      setAimY(y);
                    }}
                    className="w-full max-w-xs mx-auto rounded-2xl border border-white/15 bg-[#0b1322] cursor-crosshair"
                  >
                    {[95, 75, 55, 35, 16].map((r, idx) => (
                      <circle
                        key={r}
                        r={r}
                        fill={["#f8fafc", "#1e293b", "#38bdf8", "#fb7185", "#fbbf24"][idx]}
                      />
                    ))}
                    <circle cx={aimX} cy={aimY} r="5" fill="none" stroke="#bef43e" strokeWidth="2.5" />
                    {Object.entries(s.archeryShots ?? {}).map(([seatStr, shot]) => (
                      <circle
                        key={seatStr}
                        cx={shot.impactX}
                        cy={shot.impactY}
                        r="6"
                        fill={SEAT_COLORS[(Number(seatStr) - 1) % SEAT_COLORS.length]}
                        stroke="#090d16"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={busy || s.phase !== "active" || s.archeryPendingSeats?.includes(seat)}
                      onClick={() => {
                        sound.playClick();
                        void onAction("shoot_arrow", { aimX, aimY });
                      }}
                      className="rounded-xl bg-lime-300 text-black font-bold px-6 py-2.5 flex items-center gap-2 disabled:opacity-40"
                    >
                      <Crosshair size={16} />{" "}
                      {s.archeryPendingSeats?.includes(seat) ? "Arrow Loosed" : "Loose Arrow"}
                    </button>
                  </div>
                </div>
              )}

              {/* 4. AIR HOCKEY */}
              {s.game === "air-hockey" && s.puck && s.paddles && (
                <svg
                  viewBox="0 0 600 360"
                  onPointerMove={(e) => {
                    if (e.buttons === 0 && e.pointerType === "mouse") return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 600;
                    const y = ((e.clientY - rect.top) / rect.height) * 360;
                    void onAction("paddle_move", { x, y });
                  }}
                  onPointerDown={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 600;
                    const y = ((e.clientY - rect.top) / rect.height) * 360;
                    void onAction("paddle_move", { x, y });
                  }}
                  className="w-full rounded-2xl border border-sky-400/30 bg-[#07111e] cursor-none touch-none"
                >
                  <line x1="300" y1="0" x2="300" y2="360" stroke="#1e3a5f" strokeWidth="3" />
                  <circle cx="300" cy="180" r="46" fill="none" stroke="#1e3a5f" strokeWidth="3" />
                  <rect x="0" y="115" width="8" height="130" fill="#bef43e" />
                  <rect x="592" y="115" width="8" height="130" fill="#38bdf8" />
                  {Object.entries(s.paddles).map(([k, pad]) => (
                    <g
                      key={k}
                      transform={`translate(${pad.x}, ${pad.y})`}
                      style={{ transition: "transform 70ms linear" }}
                    >
                      <circle r="22" fill={Number(k) === seat ? "#bef43e" : "#38bdf8"} stroke="#090d16" strokeWidth="3" />
                      <circle r="9" fill="#090d16" opacity="0.35" />
                    </g>
                  ))}
                  <g
                    transform={`translate(${s.puck.x}, ${s.puck.y})`}
                    style={{ transition: "transform 70ms linear" }}
                  >
                    <circle r="15" fill="#f8fafc22" />
                    <circle r="13" fill="#f8fafc" />
                  </g>
                </svg>
              )}

              {/* 5. POOL BATTLE */}
              {s.game === "pool-battle" && s.poolBalls && (
                <div className="space-y-3">
                  <svg viewBox="0 0 600 320" className="w-full rounded-2xl border-8 border-[#451a03] bg-[#064e3b]">
                    <rect x="6" y="6" width="588" height="308" rx="10" fill="none" stroke="#10b98122" strokeWidth="2" />
                    {[
                      [18, 18], [300, 14], [582, 18],
                      [18, 302], [300, 306], [582, 302],
                    ].map(([px, py], i) => (
                      <circle key={i} cx={px} cy={py} r="15" fill="#020617" />
                    ))}
                    {s.poolTurn === seat && (() => {
                      const cue = s.poolBalls.find((b) => b.id === 0);
                      if (!cue) return null;
                      const rad = (poolAngle * Math.PI) / 180;
                      const pullback = 16 + (poolPower / 100) * 28;
                      return (
                        <>
                          <line
                            x1={cue.x}
                            y1={cue.y}
                            x2={cue.x + Math.cos(rad) * 115}
                            y2={cue.y + Math.sin(rad) * 115}
                            stroke="#bef43e"
                            strokeDasharray="5 4"
                            strokeWidth="2.5"
                          />
                          {/* Pool cue stick pulled back proportionally to power */}
                          <line
                            x1={cue.x - Math.cos(rad) * pullback}
                            y1={cue.y - Math.sin(rad) * pullback}
                            x2={cue.x - Math.cos(rad) * (pullback + 85)}
                            y2={cue.y - Math.sin(rad) * (pullback + 85)}
                            stroke="#d97706"
                            strokeWidth="5"
                            strokeLinecap="round"
                          />
                        </>
                      );
                    })()}
                    {s.poolBalls.map((b) =>
                      !b.sunk ? (
                        <g
                          key={b.id}
                          transform={`translate(${b.x}, ${b.y})`}
                          style={{ transition: "transform 85ms linear" }}
                        >
                          <circle r="10" fill={b.color} stroke="#0f172a" strokeWidth="1.5" />
                          {b.id > 0 && (
                            <circle cx="0" cy="0" r="3.5" fill="#f8fafc" opacity="0.85" />
                          )}
                        </g>
                      ) : null
                    )}
                  </svg>
                  <div className="flex flex-wrap items-center gap-3 bg-black/25 p-3 rounded-xl border border-white/10">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                      Angle {poolAngle}°
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={poolAngle}
                        onChange={(e) => setPoolAngle(Number(e.target.value))}
                        className="accent-lime-300"
                      />
                    </label>
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                      Power {poolPower}%
                      <input
                        type="range"
                        min={20}
                        max={100}
                        value={poolPower}
                        onChange={(e) => setPoolPower(Number(e.target.value))}
                        className="accent-sky-400"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy || s.poolTurn !== seat}
                      onClick={() => {
                        sound.playClick();
                        void onAction("cue_shot", { angleDeg: poolAngle, power: poolPower });
                      }}
                      className="ml-auto rounded-xl bg-lime-300 text-black font-bold px-5 py-2 disabled:opacity-40"
                    >
                      {s.poolTurn === seat ? "Take Shot" : `Seat #${s.poolTurn}'s Turn`}
                    </button>
                  </div>
                </div>
              )}

              {/* 6. TERRITORY WARS */}
              {s.game === "territory-wars" && s.territoryHexes && (
                <div className="space-y-3">
                  <svg viewBox="-160 -130 320 260" className="w-full max-w-md mx-auto rounded-2xl border border-white/15 bg-[#090d16]">
                    {s.territoryHexes.map((h) => {
                      const cx = 36 * Math.sqrt(3) * (h.q + h.r / 2) * 0.65;
                      const cy = 36 * 1.5 * h.r * 0.65;
                      const fill =
                        h.owner !== null
                          ? SEAT_COLORS[(h.owner - 1) % SEAT_COLORS.length]
                          : "#1e293b";
                      return (
                        <g
                          key={h.id}
                          transform={`translate(${cx}, ${cy})`}
                          onClick={() => {
                            if (s.territoryTurn !== seat || busy) return;
                            sound.playClick();
                            void onAction("capture_hex", { hexId: h.id });
                          }}
                          className={s.territoryTurn === seat ? "cursor-pointer" : "cursor-default"}
                        >
                          <circle r="17" fill={fill} stroke="#0f172a" strokeWidth="2.5" />
                          <text
                            y="4"
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="900"
                            fill={h.owner !== null ? "#090d16" : "#f8fafc"}
                          >
                            {h.troops}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                  <div className="text-center text-xs font-bold text-slate-300">
                    {s.territoryTurn === seat
                      ? "Your Turn: Click your hex (+2 troops) or an adjacent hex to capture!"
                      : `Waiting on ${seatName(s.territoryTurn ?? 1)}...`}
                  </div>
                </div>
              )}

              {/* 7. KING OF THE PLATFORM */}
              {s.game === "king-of-the-platform" && s.fighters && (
                <div className="space-y-3">
                  <svg viewBox="0 0 600 400" className="w-full rounded-2xl border border-white/15 bg-[#080d1a]">
                    <circle
                      cx="300"
                      cy="200"
                      r={s.platformRadius ?? 175}
                      fill="#1e293b"
                      stroke="#bef43e66"
                      strokeWidth="4"
                    />
                    {Object.values(s.fighters).map((f) =>
                      f.alive ? (
                        <g
                          key={f.seat}
                          transform={`translate(${f.x}, ${f.y})`}
                          style={{ transition: "transform 85ms linear" }}
                        >
                          <ellipse cx="0" cy="14" rx="13" ry="5" fill="#090d1688" />
                          <circle
                            r="16"
                            fill={SEAT_COLORS[(f.seat - 1) % SEAT_COLORS.length]}
                            stroke={f.seat === seat ? "#fff" : "#090d16"}
                            strokeWidth="2.5"
                          />
                          <text y="4" textAnchor="middle" fontSize="9" fontWeight="900" fill="#090d16">
                            {seatName(f.seat).slice(0, 4)}
                          </text>
                        </g>
                      ) : null
                    )}
                  </svg>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      { label: "←", dx: -1, dy: 0 },
                      { label: "↑", dx: 0, dy: -1 },
                      { label: "↓", dx: 0, dy: 1 },
                      { label: "→", dx: 1, dy: 0 },
                    ].map((b) => (
                      <button
                        key={b.label}
                        type="button"
                        onClick={() => void onAction("move_vec", { dx: b.dx, dy: b.dy })}
                        className="h-11 w-14 rounded-xl bg-white/10 font-bold text-white"
                      >
                        {b.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => void onAction("dash", { dx: 1, dy: 0 })}
                      className="px-4 h-11 rounded-xl bg-lime-300 text-black font-bold flex items-center gap-1"
                    >
                      <Zap size={16} /> Dash (Space)
                    </button>
                  </div>
                </div>
              )}

              {/* 8. LAST ONE STANDING */}
              {s.game === "last-one-standing" && s.losTiles && s.losPlayers && (
                <div className="space-y-3">
                  <div className="grid grid-cols-8 gap-1.5 max-w-md mx-auto bg-black/40 p-3 rounded-2xl border border-white/10">
                    {s.losTiles.map((t) => {
                      const occ = Object.entries(s.losPlayers!).find(
                        ([, p]) => p.alive && p.gx === t.gx && p.gy === t.gy
                      );
                      return (
                        <div
                          key={t.id}
                          className={`aspect-square rounded-lg grid place-items-center text-xs font-black transition ${
                            t.hp === 0
                              ? "bg-transparent border border-dashed border-white/5"
                              : t.hp === 1
                                ? "bg-amber-500/35 border border-amber-400/60"
                                : "bg-slate-700 border border-slate-500/40"
                          }`}
                        >
                          {occ && (
                            <span
                              style={{ backgroundColor: SEAT_COLORS[(Number(occ[0]) - 1) % SEAT_COLORS.length] }}
                              className="size-6 rounded-full text-[#090d16] grid place-items-center"
                            >
                              {occ[0]}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-center gap-2">
                    {[
                      { label: "←", dx: -1, dy: 0 },
                      { label: "↑", dx: 0, dy: -1 },
                      { label: "↓", dx: 0, dy: 1 },
                      { label: "→", dx: 1, dy: 0 },
                    ].map((b) => (
                      <button
                        key={b.label}
                        type="button"
                        onClick={() => void onAction("step_tile", { dx: b.dx, dy: b.dy })}
                        className="h-11 w-14 rounded-xl bg-lime-300 text-black font-black"
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 9. ALIEN ARENA */}
              {s.game === "alien-arena" && s.fighters && (
                <div className="space-y-3">
                  <svg
                    viewBox="0 0 600 380"
                    onClick={(e) => {
                      const me = s.fighters?.[seat];
                      if (!me) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const tx = ((e.clientX - rect.left) / rect.width) * 600;
                      const ty = ((e.clientY - rect.top) / rect.height) * 380;
                      const ang = Math.atan2(ty - me.y, tx - me.x);
                      setPoolAngle(Math.round((ang * 180) / Math.PI));
                      sound.playClick();
                      void onAction("fire_pulse", { angle: ang });
                    }}
                    className="w-full rounded-2xl border border-white/15 bg-[#080b18] cursor-crosshair"
                  >
                    {s.bolts?.map((b, idx) => (
                      <circle
                        key={idx}
                        cx={b.x}
                        cy={b.y}
                        r="5"
                        fill={SEAT_COLORS[(b.owner - 1) % SEAT_COLORS.length]}
                      />
                    ))}
                    {Object.values(s.fighters).map((f) => (
                      <g
                        key={f.seat}
                        transform={`translate(${f.x}, ${f.y})`}
                        style={{ transition: "transform 85ms linear" }}
                      >
                        <circle
                          r="16"
                          fill={SEAT_COLORS[(f.seat - 1) % SEAT_COLORS.length]}
                          stroke="#fff"
                          strokeWidth={f.seat === seat ? 2.5 : 0}
                        />
                        <text y="4" textAnchor="middle" fontSize="9" fontWeight="900" fill="#090d16">
                          {seatName(f.seat).slice(0, 4)}
                        </text>
                      </g>
                    ))}
                  </svg>
                  <div className="flex justify-center gap-2 text-xs text-slate-300">
                    <span>Move with WASD/Arrows · Click anywhere on arena to fire plasma pulse!</span>
                  </div>
                </div>
              )}

              {/* 10. ALIEN RACING */}
              {s.game === "alien-racing" && s.karts && (
                <div className="space-y-3">
                  <svg viewBox="0 0 600 220" className="w-full rounded-2xl border border-white/15 bg-[#0b101d]">
                    {[0, 1, 2, 3].map((lane) => (
                      <rect
                        key={lane}
                        x="10"
                        y={20 + lane * 46}
                        width="580"
                        height="40"
                        rx="6"
                        fill={lane % 2 === 0 ? "#131b2e" : "#101726"}
                      />
                    ))}
                    {s.boostPads?.map((pad, idx) => (
                      <rect
                        key={idx}
                        x={20 + (pad.pos / 1000) * 550}
                        y={28 + pad.lane * 46}
                        width="24"
                        height="24"
                        rx="4"
                        fill="#38bdf8"
                        opacity="0.7"
                      />
                    ))}
                    {Object.values(s.karts).map((k) => (
                      <g
                        key={k.seat}
                        transform={`translate(${20 + ((k.progress % 1000) / 1000) * 550}, ${40 + k.lane * 46})`}
                        style={{ transition: "transform 110ms linear" }}
                      >
                        <rect
                          x="-14"
                          y="-10"
                          width="28"
                          height="20"
                          rx="6"
                          fill={SEAT_COLORS[(k.seat - 1) % SEAT_COLORS.length]}
                        />
                        <text y="-13" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff">
                          #{k.seat} L{k.lap}/3
                        </text>
                      </g>
                    ))}
                  </svg>
                  <div className="flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => void onAction("race_steer", { laneDelta: -1 })}
                      className="px-4 py-2.5 rounded-xl bg-white/10 font-bold text-white"
                    >
                      Lane ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => void onAction("race_steer", { laneDelta: 1 })}
                      className="px-4 py-2.5 rounded-xl bg-white/10 font-bold text-white"
                    >
                      Lane ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => void onAction("race_steer", { laneDelta: 0, boost: true })}
                      className="px-5 py-2.5 rounded-xl bg-lime-300 text-black font-black flex items-center gap-1.5"
                    >
                      <Flame size={16} /> Nitro Boost ({Math.round(s.karts[seat]?.boost ?? 0)}%)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="text-rose-300 text-sm font-medium px-4 pb-2">
            {error}
          </p>
        )}

        <div className="p-3 border-t border-white/10 bg-black/25">
          <PlayerScoreboard
            variant="grid"
            myPlayerNumber={seat}
            entries={buildScoreboardEntries(room.players, s.scores, {
              currentTurnPlayerNumber: s.poolTurn ?? s.territoryTurn ?? null,
              eliminatedPlayerNumbers: s.players.filter((n) => !s.alive.includes(n)),
            })}
          />
        </div>
      </section>
    </div>
  );
}
