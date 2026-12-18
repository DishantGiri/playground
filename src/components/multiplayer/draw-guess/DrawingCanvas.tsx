"use client";

import React, { useEffect, useImperativeHandle, useRef } from "react";
import {
  DRAW_LOGICAL_HEIGHT,
  DRAW_LOGICAL_WIDTH,
  type DrawPoint,
  type DrawStrokeOperation,
  type DrawTool,
  type DrawWireDelta,
} from "@/lib/games/drawGuessEngine";
import {
  clearWhitePaperCanvas,
  floodFillCanvas,
  renderGeometricShape,
  renderSmoothStroke,
  replayDrawOperations,
} from "@/lib/games/drawGuessRenderer";
import { getCanvasDprCap } from "@/lib/performanceMode";

export interface DrawingCanvasHandle {
  emitLocalUndo: () => void;
  emitLocalRedo: () => void;
  emitLocalClear: () => void;
}

interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  xPct: number;
}

interface DrawingCanvasProps {
  turnId: number;
  canDraw: boolean;
  tool: DrawTool;
  color: string;
  size: number;
  serverOperations: DrawStrokeOperation[];
  floatingReactions: FloatingReaction[];
  subscribeDrawDeltas: (cb: (deltas: DrawWireDelta[]) => void) => () => void;
  onDispatchCommands: (turnId: number, commands: DrawWireDelta[]) => void;
}

export const DrawingCanvas = React.forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(
  function DrawingCanvas(
    {
      turnId,
      canDraw,
      tool,
      color,
      size,
      serverOperations,
      floatingReactions,
      subscribeDrawDeltas,
      onDispatchCommands,
    },
    ref
  ) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const committedCanvasRef = useRef<HTMLCanvasElement>(null);
    const activeCanvasRef = useRef<HTMLCanvasElement>(null);

    // Non-React-state refs so pointer drawing never triggers React rerenders
    const localOpsRef = useRef<DrawStrokeOperation[]>([]);
    const undoneOpsRef = useRef<DrawStrokeOperation[]>([]);
    const remoteInProgressRef = useRef<Map<string, DrawStrokeOperation>>(new Map());
    const turnIdRef = useRef<number>(turnId);
    const seqRef = useRef<number>(0);

    const activeOpRef = useRef<{
      opId: string;
      mode: "stroke" | "shape";
      tool: DrawTool;
      color: string;
      size: number;
      points: DrawPoint[];
      from: DrawPoint;
      to: DrawPoint;
      pointerId: number;
    } | null>(null);

    const pendingQueueRef = useRef<DrawWireDelta[]>([]);
    const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const dirtyActiveRafRef = useRef<number | null>(null);

    const canvasDimsRef = useRef<{ w: number; h: number }>({
      w: DRAW_LOGICAL_WIDTH,
      h: DRAW_LOGICAL_HEIGHT,
    });

    const canDrawRef = useRef(canDraw);
    canDrawRef.current = canDraw;
    const toolRef = useRef(tool);
    toolRef.current = tool;
    const colorRef = useRef(color);
    colorRef.current = color;
    const sizeRef = useRef(size);
    sizeRef.current = size;
    const onDispatchRef = useRef(onDispatchCommands);
    onDispatchRef.current = onDispatchCommands;

    const flushOutgoing = () => {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      if (pendingQueueRef.current.length === 0) return;
      const batch = pendingQueueRef.current.splice(0, pendingQueueRef.current.length);
      onDispatchRef.current(turnIdRef.current, batch);
    };

    const queueDelta = (delta: DrawWireDelta, immediate = false) => {
      pendingQueueRef.current.push(delta);
      if (immediate) {
        flushOutgoing();
      } else if (!flushTimerRef.current) {
        flushTimerRef.current = setTimeout(flushOutgoing, 24);
      }
    };

    const redrawCommitted = () => {
      const canvas = committedCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      replayDrawOperations(ctx, localOpsRef.current, canvas.width, canvas.height);
    };

    const scheduleActiveLayerDraw = () => {
      if (dirtyActiveRafRef.current !== null) return;
      dirtyActiveRafRef.current = requestAnimationFrame(() => {
        dirtyActiveRafRef.current = null;
        const activeCanvas = activeCanvasRef.current;
        if (!activeCanvas) return;
        const ctx = activeCanvas.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, activeCanvas.width, activeCanvas.height);

        const cur = activeOpRef.current;
        if (cur) {
          if (cur.mode === "stroke") {
            renderSmoothStroke(
              ctx,
              cur.points,
              cur.color,
              cur.size,
              cur.tool as "pencil" | "brush" | "eraser",
              activeCanvas.width,
              activeCanvas.height
            );
          } else if (cur.mode === "shape") {
            renderGeometricShape(
              ctx,
              cur.tool as "line" | "rect" | "circle",
              cur.from,
              cur.to,
              cur.color,
              cur.size,
              activeCanvas.width,
              activeCanvas.height
            );
          }
        }

        for (const [, remoteOp] of remoteInProgressRef.current) {
          if (remoteOp.kind === "stroke") {
            renderSmoothStroke(
              ctx,
              remoteOp.points,
              remoteOp.color,
              remoteOp.size,
              remoteOp.tool,
              activeCanvas.width,
              activeCanvas.height
            );
          }
        }
      });
    };

    // Sync canvas physical buffer cleanly on ResizeObserver with adaptive DPR
    useEffect(() => {
      const wrap = wrapperRef.current;
      const committed = committedCanvasRef.current;
      const active = activeCanvasRef.current;
      if (!wrap || !committed || !active) return;

      const syncCanvasSize = () => {
        const rect = wrap.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());
        const targetW = Math.max(
          320,
          Math.min(1600, Math.round(Math.max(rect.width, 320) * dpr))
        );
        const targetH = Math.round((targetW * DRAW_LOGICAL_HEIGHT) / DRAW_LOGICAL_WIDTH);
        if (committed.width !== targetW || committed.height !== targetH) {
          committed.width = targetW;
          committed.height = targetH;
          active.width = targetW;
          active.height = targetH;
          canvasDimsRef.current = { w: targetW, h: targetH };
          redrawCommitted();
          scheduleActiveLayerDraw();
        }
      };

      syncCanvasSize();
      const observer = new ResizeObserver(syncCanvasSize);
      observer.observe(wrap);
      return () => observer.disconnect();
    }, []);

    // Synchronize turn changes & late-join snapshots
    useEffect(() => {
      if (turnIdRef.current !== turnId) {
        turnIdRef.current = turnId;
        localOpsRef.current = [...serverOperations];
        undoneOpsRef.current = [];
        remoteInProgressRef.current.clear();
        activeOpRef.current = null;
        pendingQueueRef.current = [];
        if (flushTimerRef.current) {
          clearTimeout(flushTimerRef.current);
          flushTimerRef.current = null;
        }
        redrawCommitted();
        scheduleActiveLayerDraw();
        return;
      }

      // If local state is behind server snapshot (e.g., missed delta or initial load), catch up
      if (!canDrawRef.current && serverOperations.length !== localOpsRef.current.length) {
        localOpsRef.current = [...serverOperations];
        redrawCommitted();
        scheduleActiveLayerDraw();
      }
    }, [turnId, serverOperations]);

    // Subscribe directly to SSE delta commands (zero React state involvement)
    useEffect(() => {
      return subscribeDrawDeltas((deltas) => {
        const committed = committedCanvasRef.current;
        const cCtx = committed?.getContext("2d");
        let needCommittedReplay = false;
        let needActiveRender = false;

        for (const d of deltas) {
          if ("turnId" in d && d.turnId !== turnIdRef.current) continue;

          if (d.type === "stroke:start") {
            remoteInProgressRef.current.set(d.opId, {
              opId: d.opId,
              turnId: d.turnId,
              seq: d.seq,
              kind: "stroke",
              tool: d.tool,
              color: d.color,
              size: d.size,
              points: [d.point],
            });
            needActiveRender = true;
          } else if (d.type === "stroke:points") {
            const op = remoteInProgressRef.current.get(d.opId);
            if (op && op.kind === "stroke") {
              for (const pt of d.points) op.points.push(pt);
              needActiveRender = true;
            }
          } else if (d.type === "stroke:end") {
            const op = remoteInProgressRef.current.get(d.opId);
            if (op && op.kind === "stroke") {
              remoteInProgressRef.current.delete(d.opId);
              localOpsRef.current.push(op);
              if (cCtx && committed) {
                renderSmoothStroke(
                  cCtx,
                  op.points,
                  op.color,
                  op.size,
                  op.tool,
                  committed.width,
                  committed.height
                );
              }
              needActiveRender = true;
            }
          } else if (d.type === "canvas:shape") {
            const shapeOp: DrawStrokeOperation = {
              opId: d.opId,
              turnId: d.turnId,
              seq: d.seq,
              kind: "shape",
              tool: d.tool,
              color: d.color,
              size: d.size,
              from: d.from,
              to: d.to,
            };
            localOpsRef.current.push(shapeOp);
            if (cCtx && committed) {
              renderGeometricShape(
                cCtx,
                d.tool,
                d.from,
                d.to,
                d.color,
                d.size,
                committed.width,
                committed.height
              );
            }
          } else if (d.type === "canvas:fill") {
            const fillOp: DrawStrokeOperation = {
              opId: d.opId,
              turnId: d.turnId,
              seq: d.seq,
              kind: "fill",
              x: d.x,
              y: d.y,
              color: d.color,
            };
            localOpsRef.current.push(fillOp);
            if (cCtx && committed) {
              floodFillCanvas(cCtx, d.x, d.y, d.color, committed.width, committed.height);
            }
          } else if (d.type === "canvas:undo") {
            if (localOpsRef.current.length > 0) {
              const popped = localOpsRef.current.pop()!;
              undoneOpsRef.current.push(popped);
              needCommittedReplay = true;
            }
          } else if (d.type === "canvas:redo") {
            if (undoneOpsRef.current.length > 0) {
              const restored = undoneOpsRef.current.pop()!;
              localOpsRef.current.push(restored);
              needCommittedReplay = true;
            }
          } else if (d.type === "canvas:clear") {
            localOpsRef.current.push({
              opId: `clr_${d.seq}`,
              turnId: d.turnId,
              seq: d.seq,
              kind: "clear",
            });
            if (cCtx && committed) {
              clearWhitePaperCanvas(cCtx, committed.width, committed.height);
            }
          }
        }

        if (needCommittedReplay) {
          redrawCommitted();
        }
        if (needActiveRender) {
          scheduleActiveLayerDraw();
        }
      });
    }, [subscribeDrawDeltas]);

    // Clean unmount cleanup
    useEffect(() => {
      return () => {
        if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
        if (dirtyActiveRafRef.current !== null) cancelAnimationFrame(dirtyActiveRafRef.current);
      };
    }, []);

    useImperativeHandle(ref, () => ({
      emitLocalUndo() {
        if (!canDrawRef.current || localOpsRef.current.length === 0) return;
        const popped = localOpsRef.current.pop()!;
        undoneOpsRef.current.push(popped);
        redrawCommitted();
        queueDelta({ type: "canvas:undo", turnId: turnIdRef.current, seq: ++seqRef.current }, true);
      },
      emitLocalRedo() {
        if (!canDrawRef.current || undoneOpsRef.current.length === 0) return;
        const restored = undoneOpsRef.current.pop()!;
        localOpsRef.current.push(restored);
        redrawCommitted();
        queueDelta({ type: "canvas:redo", turnId: turnIdRef.current, seq: ++seqRef.current }, true);
      },
      emitLocalClear() {
        if (!canDrawRef.current) return;
        const seq = ++seqRef.current;
        localOpsRef.current.push({
          opId: `clr_${seq}`,
          turnId: turnIdRef.current,
          seq,
          kind: "clear",
        });
        undoneOpsRef.current = [];
        redrawCommitted();
        queueDelta({ type: "canvas:clear", turnId: turnIdRef.current, seq }, true);
      },
    }));

    const toNormalizedPoint = (
      e: React.PointerEvent<HTMLCanvasElement> | PointerEvent
    ): DrawPoint => {
      const canvas = activeCanvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      const pressure =
        e.pointerType === "pen" && e.pressure > 0 ? Math.max(0.1, Math.min(1, e.pressure)) : undefined;
      return {
        x: Math.round(x * 10000) / 10000,
        y: Math.round(y * 10000) / 10000,
        p: pressure !== undefined ? Math.round(pressure * 100) / 100 : undefined,
      };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!canDrawRef.current) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();

      const activeCanvas = activeCanvasRef.current;
      const committed = committedCanvasRef.current;
      if (!activeCanvas || !committed) return;

      const pt = toNormalizedPoint(e);
      const t = toolRef.current;
      const col = colorRef.current;
      const sz = sizeRef.current;

      if (t === "fill") {
        const seq = ++seqRef.current;
        const opId = `fill_${turnIdRef.current}_${seq}`;
        const ctx = committed.getContext("2d");
        if (ctx) {
          floodFillCanvas(ctx, pt.x, pt.y, col, committed.width, committed.height);
        }
        localOpsRef.current.push({ opId, turnId: turnIdRef.current, seq, kind: "fill", x: pt.x, y: pt.y, color: col });
        undoneOpsRef.current = [];
        queueDelta({ type: "canvas:fill", turnId: turnIdRef.current, opId, seq, x: pt.x, y: pt.y, color: col }, true);
        return;
      }

      try {
        activeCanvas.setPointerCapture(e.pointerId);
      } catch {}

      const seq = ++seqRef.current;
      const opId = `op_${turnIdRef.current}_${seq}_${Math.random().toString(36).slice(2, 6)}`;

      if (t === "line" || t === "rect" || t === "circle") {
        activeOpRef.current = {
          opId,
          mode: "shape",
          tool: t,
          color: col,
          size: sz,
          points: [],
          from: pt,
          to: pt,
          pointerId: e.pointerId,
        };
        scheduleActiveLayerDraw();
        return;
      }

      activeOpRef.current = {
        opId,
        mode: "stroke",
        tool: t,
        color: t === "eraser" ? "#ffffff" : col,
        size: sz,
        points: [pt],
        from: pt,
        to: pt,
        pointerId: e.pointerId,
      };
      scheduleActiveLayerDraw();
      queueDelta({
        type: "stroke:start",
        turnId: turnIdRef.current,
        opId,
        seq,
        tool: t,
        color: t === "eraser" ? "#ffffff" : col,
        size: sz,
        point: pt,
      });
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const cur = activeOpRef.current;
      if (!cur || cur.pointerId !== e.pointerId || !canDrawRef.current) return;
      e.preventDefault();

      if (cur.mode === "shape") {
        cur.to = toNormalizedPoint(e);
        scheduleActiveLayerDraw();
        return;
      }

      const nativeEv = e.nativeEvent as PointerEvent & {
        getCoalescedEvents?: () => PointerEvent[];
      };
      const coalesced =
        typeof nativeEv.getCoalescedEvents === "function"
          ? nativeEv.getCoalescedEvents()
          : [nativeEv];
      const added: DrawPoint[] = [];

      for (const cev of coalesced.length > 0 ? coalesced : [nativeEv]) {
        const pt = toNormalizedPoint(cev);
        const last = cur.points[cur.points.length - 1];
        const dx = (pt.x - last.x) * canvasDimsRef.current.w;
        const dy = (pt.y - last.y) * canvasDimsRef.current.h;
        if (dx * dx + dy * dy >= 2.5) {
          cur.points.push(pt);
          added.push(pt);
        }
      }

      if (added.length > 0) {
        scheduleActiveLayerDraw();
        queueDelta({
          type: "stroke:points",
          turnId: turnIdRef.current,
          opId: cur.opId,
          seq: ++seqRef.current,
          points: added,
        });
      }
    };

    const finishPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const cur = activeOpRef.current;
      if (!cur || cur.pointerId !== e.pointerId) return;
      activeOpRef.current = null;

      try {
        activeCanvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {}

      const committed = committedCanvasRef.current;
      const cCtx = committed?.getContext("2d");

      if (cur.mode === "stroke") {
        const op: DrawStrokeOperation = {
          opId: cur.opId,
          turnId: turnIdRef.current,
          seq: seqRef.current,
          kind: "stroke",
          tool: cur.tool as "pencil" | "brush" | "eraser",
          color: cur.color,
          size: cur.size,
          points: [...cur.points],
        };
        localOpsRef.current.push(op);
        undoneOpsRef.current = [];
        if (cCtx && committed) {
          renderSmoothStroke(
            cCtx,
            op.points,
            op.color,
            op.size,
            op.tool,
            committed.width,
            committed.height
          );
        }
        queueDelta(
          { type: "stroke:end", turnId: turnIdRef.current, opId: cur.opId, seq: ++seqRef.current },
          true
        );
      } else {
        const seq = ++seqRef.current;
        const shapeOp: DrawStrokeOperation = {
          opId: cur.opId,
          turnId: turnIdRef.current,
          seq,
          kind: "shape",
          tool: cur.tool as "line" | "rect" | "circle",
          color: cur.color,
          size: cur.size,
          from: cur.from,
          to: cur.to,
        };
        localOpsRef.current.push(shapeOp);
        undoneOpsRef.current = [];
        if (cCtx && committed) {
          renderGeometricShape(
            cCtx,
            cur.tool as "line" | "rect" | "circle",
            cur.from,
            cur.to,
            cur.color,
            cur.size,
            committed.width,
            committed.height
          );
        }
        queueDelta(
          {
            type: "canvas:shape",
            turnId: turnIdRef.current,
            opId: cur.opId,
            seq,
            tool: cur.tool as "line" | "rect" | "circle",
            color: cur.color,
            size: cur.size,
            from: cur.from,
            to: cur.to,
          },
          true
        );
      }

      scheduleActiveLayerDraw();
    };

    return (
      <div
        ref={wrapperRef}
        className="relative w-full h-full flex items-center justify-center min-h-0"
      >
        <div
          className="relative w-full max-h-full aspect-[16/10] rounded-[16px] bg-white border-2 border-[#29303D] shadow-xl overflow-hidden"
          style={{ width: "min(100%, calc(100% * 1))" }}
        >
          <canvas
            ref={committedCanvasRef}
            width={DRAW_LOGICAL_WIDTH}
            height={DRAW_LOGICAL_HEIGHT}
            className="absolute inset-0 w-full h-full block bg-white pointer-events-none"
          />
          <canvas
            ref={activeCanvasRef}
            width={DRAW_LOGICAL_WIDTH}
            height={DRAW_LOGICAL_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointer}
            onPointerCancel={finishPointer}
            className={`absolute inset-0 w-full h-full block ${
              canDraw ? "cursor-crosshair" : "cursor-default"
            }`}
            style={{ touchAction: canDraw ? "none" : "auto" }}
            aria-label={canDraw ? "Interactive drawing canvas" : "Live drawing canvas"}
          />

          {/* Non-intrusive Edge Floating Emoji Reactions */}
          <div className="pointer-events-none absolute right-3 bottom-3 top-3 w-28 flex flex-col justify-end items-end gap-1.5 overflow-hidden">
            {floatingReactions.map((rx) => (
              <div
                key={rx.id}
                className="px-2.5 py-1 rounded-full bg-[#090B10]/80 border border-[#29303D] text-xs font-semibold text-white flex items-center gap-1.5 shadow-md animate-game-pop"
              >
                <span className="text-base leading-none">{rx.emoji}</span>
                <span className="text-[10px] text-[#A5ADBD] truncate max-w-[60px]">
                  {rx.senderName}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
);
