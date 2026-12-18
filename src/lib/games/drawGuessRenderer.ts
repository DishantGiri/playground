import {
  DRAW_LOGICAL_HEIGHT,
  DRAW_LOGICAL_WIDTH,
  type DrawPoint,
  type DrawStrokeOperation,
} from "./drawGuessEngine";

/**
 * Renders a smooth continuous polyline using quadratic midpoint Bézier smoothing
 * with optional stylus pressure modulation.
 */
export function renderSmoothStroke(
  ctx: CanvasRenderingContext2D,
  points: DrawPoint[],
  color: string,
  baseSize: number,
  tool: "pencil" | "brush" | "eraser",
  canvasW: number,
  canvasH: number
): void {
  if (points.length === 0) return;
  const scaleFactor = canvasW / DRAW_LOGICAL_WIDTH;
  const strokeColor = tool === "eraser" ? "#ffffff" : color;
  const baseWidth = Math.max(1, baseSize * scaleFactor * (tool === "pencil" ? 0.72 : 1));

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  if (tool === "pencil") {
    ctx.globalAlpha = 0.92;
  }

  // Single tap dot
  if (points.length === 1) {
    const p0 = points[0];
    const r = (baseWidth * pressureScale(p0.p)) / 2;
    ctx.beginPath();
    ctx.arc(p0.x * canvasW, p0.y * canvasH, Math.max(0.75, r), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const hasPressure = points.some((p) => p.p !== undefined && p.p > 0);
  if (hasPressure) {
    // Variable-width smoothed segments for stylus/pressure input
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const prevMidX = i === 1 ? a.x * canvasW : ((points[i - 2].x + a.x) * 0.5) * canvasW;
      const prevMidY = i === 1 ? a.y * canvasH : ((points[i - 2].y + a.y) * 0.5) * canvasH;
      const nextMidX = i === points.length - 1 ? b.x * canvasW : ((a.x + b.x) * 0.5) * canvasW;
      const nextMidY = i === points.length - 1 ? b.y * canvasH : ((a.y + b.y) * 0.5) * canvasH;

      ctx.beginPath();
      ctx.lineWidth = Math.max(1, baseWidth * pressureScale(a.p, b.p));
      ctx.moveTo(prevMidX, prevMidY);
      ctx.quadraticCurveTo(a.x * canvasW, a.y * canvasH, nextMidX, nextMidY);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Single fast quadratic Bézier path for standard mouse/touch
  ctx.beginPath();
  ctx.lineWidth = baseWidth;
  ctx.moveTo(points[0].x * canvasW, points[0].y * canvasH);

  if (points.length === 2) {
    ctx.lineTo(points[1].x * canvasW, points[1].y * canvasH);
    ctx.stroke();
    ctx.restore();
    return;
  }

  for (let i = 1; i < points.length - 1; i++) {
    const midX = ((points[i].x + points[i + 1].x) * 0.5) * canvasW;
    const midY = ((points[i].y + points[i + 1].y) * 0.5) * canvasH;
    ctx.quadraticCurveTo(points[i].x * canvasW, points[i].y * canvasH, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x * canvasW, last.y * canvasH);
  ctx.stroke();
  ctx.restore();
}

function pressureScale(p1?: number, p2?: number): number {
  const avg =
    p1 !== undefined && p2 !== undefined
      ? (p1 + p2) * 0.5
      : p1 !== undefined
        ? p1
        : 0.5;
  if (avg <= 0) return 1;
  return 0.55 + Math.max(0.1, Math.min(1, avg)) * 0.85;
}

export function renderGeometricShape(
  ctx: CanvasRenderingContext2D,
  tool: "line" | "rect" | "circle",
  from: DrawPoint,
  to: DrawPoint,
  color: string,
  baseSize: number,
  canvasW: number,
  canvasH: number
): void {
  const x0 = from.x * canvasW;
  const y0 = from.y * canvasH;
  const x1 = to.x * canvasW;
  const y1 = to.y * canvasH;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, baseSize * (canvasW / DRAW_LOGICAL_WIDTH));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();

  if (tool === "line") {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  } else if (tool === "rect") {
    const rx = Math.min(x0, x1);
    const ry = Math.min(y0, y1);
    const rw = Math.abs(x1 - x0);
    const rh = Math.abs(y1 - y0);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.restore();
    return;
  } else {
    const cx = (x0 + x1) * 0.5;
    const cy = (y0 + y1) * 0.5;
    const rx = Math.abs(x1 - x0) * 0.5;
    const ry = Math.abs(y1 - y0) * 0.5;
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  }

  ctx.stroke();
  ctx.restore();
}

function parseHexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.padEnd(6, "0");
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return [r, g, b, 255];
}

/**
 * Fast iterative scanline flood-fill in pixel buffer space.
 * Bounded strictly to [0, w) x [0, h) with tolerance handling for anti-aliased edges.
 */
export function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  normX: number,
  normY: number,
  fillHex: string,
  canvasW: number,
  canvasH: number
): void {
  const startX = Math.max(0, Math.min(canvasW - 1, Math.round(normX * canvasW)));
  const startY = Math.max(0, Math.min(canvasH - 1, Math.round(normY * canvasH)));

  const imageData = ctx.getImageData(0, 0, canvasW, canvasH);
  const data = imageData.data;
  const idx0 = (startY * canvasW + startX) * 4;
  const targetR = data[idx0];
  const targetG = data[idx0 + 1];
  const targetB = data[idx0 + 2];
  const targetA = data[idx0 + 3];

  const [fillR, fillG, fillB, fillA] = parseHexToRgba(fillHex);
  if (
    Math.abs(targetR - fillR) <= 4 &&
    Math.abs(targetG - fillG) <= 4 &&
    Math.abs(targetB - fillB) <= 4 &&
    Math.abs(targetA - fillA) <= 4
  ) {
    return;
  }

  const tol = 34;
  const visited = new Uint8Array(canvasW * canvasH);
  const matchesTarget = (pIdx: number): boolean => {
    const o = pIdx * 4;
    return (
      Math.abs(data[o] - targetR) <= tol &&
      Math.abs(data[o + 1] - targetG) <= tol &&
      Math.abs(data[o + 2] - targetB) <= tol &&
      Math.abs(data[o + 3] - targetA) <= tol
    );
  };

  const stack: number[] = [startX, startY];
  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    let lx = x;
    while (lx >= 0 && !visited[y * canvasW + lx] && matchesTarget(y * canvasW + lx)) {
      lx--;
    }
    lx++;

    let rx = x;
    while (rx < canvasW && !visited[y * canvasW + rx] && matchesTarget(y * canvasW + rx)) {
      rx++;
    }
    rx--;

    let spanAbove = false;
    let spanBelow = false;
    for (let cx = lx; cx <= rx; cx++) {
      const pIdx = y * canvasW + cx;
      visited[pIdx] = 1;
      const o = pIdx * 4;
      data[o] = fillR;
      data[o + 1] = fillG;
      data[o + 2] = fillB;
      data[o + 3] = fillA;

      if (y > 0) {
        const upIdx = (y - 1) * canvasW + cx;
        const upMatch = !visited[upIdx] && matchesTarget(upIdx);
        if (!spanAbove && upMatch) {
          stack.push(cx, y - 1);
          spanAbove = true;
        } else if (spanAbove && !upMatch) {
          spanAbove = false;
        }
      }

      if (y < canvasH - 1) {
        const downIdx = (y + 1) * canvasW + cx;
        const downMatch = !visited[downIdx] && matchesTarget(downIdx);
        if (!spanBelow && downMatch) {
          stack.push(cx, y + 1);
          spanBelow = true;
        } else if (spanBelow && !downMatch) {
          spanBelow = false;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

export function clearWhitePaperCanvas(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number
): void {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.restore();
}

/**
 * Replays a complete ordered DrawStrokeOperation list onto a target 2D context.
 * Starts from the latest `clear` op to avoid wasting work on wiped strokes.
 */
export function replayDrawOperations(
  ctx: CanvasRenderingContext2D,
  ops: DrawStrokeOperation[],
  canvasW: number,
  canvasH: number
): void {
  clearWhitePaperCanvas(ctx, canvasW, canvasH);

  let startIdx = 0;
  for (let i = ops.length - 1; i >= 0; i--) {
    if (ops[i].kind === "clear") {
      startIdx = i + 1;
      break;
    }
  }

  for (let i = startIdx; i < ops.length; i++) {
    const op = ops[i];
    if (op.kind === "stroke") {
      renderSmoothStroke(ctx, op.points, op.color, op.size, op.tool, canvasW, canvasH);
    } else if (op.kind === "shape") {
      renderGeometricShape(
        ctx,
        op.tool,
        op.from,
        op.to,
        op.color,
        op.size,
        canvasW,
        canvasH
      );
    } else if (op.kind === "fill") {
      floodFillCanvas(ctx, op.x, op.y, op.color, canvasW, canvasH);
    } else if (op.kind === "clear") {
      clearWhitePaperCanvas(ctx, canvasW, canvasH);
    }
  }
}

export function downloadCanvasAsPng(
  ops: DrawStrokeOperation[],
  filename = "bored-drawing.png"
): void {
  if (typeof document === "undefined") return;
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = DRAW_LOGICAL_WIDTH;
  exportCanvas.height = DRAW_LOGICAL_HEIGHT;
  const ctx = exportCanvas.getContext("2d");
  if (!ctx) return;

  replayDrawOperations(ctx, ops, DRAW_LOGICAL_WIDTH, DRAW_LOGICAL_HEIGHT);
  const url = exportCanvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
