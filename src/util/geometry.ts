import type {
  ActionHistoryItem,
  Bound,
  CaptureLayer,
  ImageTransform,
  Point,
  ResizePointPosition,
  ToolActionType,
} from "src/type";
import { DEFAULT_FONT_SIZE } from "./const";
import { clamp } from "./util";

/** 根据历史操作计算已绘制内容的外接矩形 */
export function computeDrawBound(history: ReadonlyArray<ActionHistoryItem>): Nullable<Bound> {
  if (history.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const includePoint = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  for (const item of history) {
    if (item.path?.length) {
      for (const [x, y] of item.path) {
        includePoint(x, y);
      }
    }
    if (item.id === "TEXT" && item.position && item.text) {
      const [px, py] = item.position;
      const fontSize = item.attr?.fontSize ?? DEFAULT_FONT_SIZE;
      const lines = item.text.split("\n");
      const lineHeight = fontSize * 1.4;
      const maxLineLen = Math.max(...lines.map((l) => l.length), 1);
      includePoint(px, py);
      includePoint(px + maxLineLen * fontSize * 0.65, py + lines.length * lineHeight);
    }
  }

  if (!Number.isFinite(minX)) return null;

  return {
    x: { min: minX, max: maxX },
    y: { min: minY, max: maxY },
  };
}

/** 将坐标点限制在选区矩形内 */
export function clampPointToRect([x, y]: Point, rect: CaptureLayer): Point {
  return [clamp(x, rect.x, rect.x + rect.w), clamp(y, rect.y, rect.y + rect.h)];
}

/** 按住 Shift 键时约束绘图终点（正方形 / 正圆 / 45° 直线与箭头） */
export function constrainPointWithShift(start: Point, end: Point, tool: ToolActionType): Point {
  const [x0, y0] = start;
  const [x1, y1] = end;
  const dx = x1 - x0;
  const dy = y1 - y0;

  if (tool === "RECT" || tool === "ELLIPSE") {
    const size = Math.max(Math.abs(dx), Math.abs(dy));
    return [x0 + (dx < 0 ? -size : size), y0 + (dy < 0 ? -size : size)];
  }

  if (tool === "LINE" || tool === "ARROW") {
    const length = Math.hypot(dx, dy);
    if (length === 0) return end;
    const angle = Math.atan2(dy, dx);
    const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    return [x0 + Math.cos(snapped) * length, y0 + Math.sin(snapped) * length];
  }

  return end;
}

/** 计算移动后的选区左上角坐标（受视口与已绘制内容边界共同约束） */
export function computeSelectionMove(
  origin: CaptureLayer,
  dx: number,
  dy: number,
  viewport: Bound,
  drawBound: Nullable<Bound>,
): { x: number; y: number } {
  const { w, h } = origin;
  const minX = Math.max(viewport.x.min, (drawBound?.x.max ?? -Infinity) - w);
  const maxX = Math.min(viewport.x.max - w, drawBound?.x.min ?? Infinity);
  const minY = Math.max(viewport.y.min, (drawBound?.y.max ?? -Infinity) - h);
  const maxY = Math.min(viewport.y.max - h, drawBound?.y.min ?? Infinity);

  return {
    x: minX <= maxX ? clamp(origin.x + dx, minX, maxX) : origin.x,
    y: minY <= maxY ? clamp(origin.y + dy, minY, maxY) : origin.y,
  };
}

/** 计算缩放后的选区矩形（受已绘制内容边界约束） */
export function computeSelectionResize(
  origin: CaptureLayer,
  mode: ReadonlyArray<ResizePointPosition>,
  targetPoint: Point,
  drawBound: Nullable<Bound>,
): CaptureLayer {
  let [x1, y1] = targetPoint;
  const result: CaptureLayer = { ...origin };

  if (mode.includes("top")) {
    y1 = Math.min(y1, drawBound?.y.min ?? Infinity);
    result.y = Math.min(y1, origin.y + origin.h);
    result.h = Math.abs(origin.y - y1 + origin.h);
  } else if (mode.includes("bottom")) {
    y1 = Math.max(y1, drawBound?.y.max ?? -Infinity);
    result.y = Math.min(y1, origin.y);
    result.h = Math.abs(y1 - origin.y);
  }

  if (mode.includes("left")) {
    x1 = Math.min(x1, drawBound?.x.min ?? Infinity);
    result.x = Math.min(x1, origin.x + origin.w);
    result.w = Math.abs(origin.x - x1 + origin.w);
  } else if (mode.includes("right")) {
    x1 = Math.max(x1, drawBound?.x.max ?? -Infinity);
    result.x = Math.min(x1, origin.x);
    result.w = Math.abs(x1 - origin.x);
  }

  return result;
}

/** 计算图片居中适配视口的变换参数（小图保持原尺寸居中，不强行放大糊化） */
export function computeImageContainRect(
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number,
): ImageTransform {
  if (imgW <= 0 || imgH <= 0 || viewW <= 0 || viewH <= 0) {
    return { offsetX: 0, offsetY: 0, drawWidth: 0, drawHeight: 0, scale: 1 };
  }
  const scale = Math.min(1, viewW / imgW, viewH / imgH);
  const drawWidth = imgW * scale;
  const drawHeight = imgH * scale;
  return {
    offsetX: (viewW - drawWidth) / 2,
    offsetY: (viewH - drawHeight) / 2,
    drawWidth,
    drawHeight,
    scale,
  };
}
