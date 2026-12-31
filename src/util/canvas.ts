import type { ActionHistoryItem, CaptureLayer, Point } from "src/type";
import {
  DEFAULT_COLOR,
  DEFAULT_FONT_SIZE,
  DEFAULT_MOSAIC_BLOCK_SIZE,
  DEFAULT_MOSAIC_WIDTH,
  DEFAULT_WIDTH,
} from "./const";
import { computeImageContainRect } from "./geometry";

/** PI / 6 */
const ARROW_ANGLE = Math.PI / 6;

/** 配置 HiDPI Canvas 物理像素与逻辑坐标系变换 */
export function setupHiDPICanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  dpr = window.devicePixelRatio || 1,
  contextOptions?: CanvasRenderingContext2DSettings,
): Nullable<CanvasRenderingContext2D> {
  const safeW = Math.max(0, Math.round(width));
  const safeH = Math.max(0, Math.round(height));
  canvas.width = Math.round(safeW * dpr);
  canvas.height = Math.round(safeH * dpr);
  canvas.style.width = `${safeW}px`;
  canvas.style.height = `${safeH}px`;
  const ctx = canvas.getContext("2d", contextOptions);
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return ctx;
}

/** 绘制箭头（基于 atan2 + hypot，避免垂直或零长度时的 NaN） */
export function drawArrow(
  ctx: CanvasRenderingContext2D,
  startPoint: Point,
  endPoint: Point,
  width: number,
  fillStyle: CanvasFillStrokeStyles["fillStyle"],
) {
  const [x1, y1] = startPoint;
  const [x2, y2] = endPoint;
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return;

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const arrowHeight = Math.min(length, 6 + width * 2.5);
  const x3 = x2 - Math.cos(angle - ARROW_ANGLE) * arrowHeight;
  const y3 = y2 - Math.sin(angle - ARROW_ANGLE) * arrowHeight;
  const x4 = x2 - Math.cos(angle + ARROW_ANGLE) * arrowHeight;
  const y4 = y2 - Math.sin(angle + ARROW_ANGLE) * arrowHeight;

  const xa = (x4 - x3) / 3;
  const ya = (y4 - y3) / 3;
  const x5 = x3 + xa;
  const y5 = y3 + ya;
  const x6 = x4 - xa;
  const y6 = y4 - ya;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x5, y5);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x4, y4);
  ctx.lineTo(x6, y6);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
}

export function drawLine(
  ctx: CanvasRenderingContext2D,
  startPoint: Point,
  endPoint: Point,
  lineWidth: number,
  strokeStyle: CanvasFillStrokeStyles["strokeStyle"],
) {
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(startPoint[0], startPoint[1]);
  ctx.lineTo(endPoint[0], endPoint[1]);
  ctx.stroke();
}

export function drawRect(
  ctx: CanvasRenderingContext2D,
  startPoint: Point,
  endPoint: Point,
  lineWidth: number,
  strokeStyle: CanvasFillStrokeStyles["strokeStyle"],
) {
  const [x1, y1] = startPoint;
  const [x2, y2] = endPoint;
  ctx.beginPath();
  ctx.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.lineJoin = "miter";
  ctx.stroke();
}

/** 绘制椭圆（使用原生 ctx.ellipse，零半径安全返回） */
export function drawEllipse(
  ctx: CanvasRenderingContext2D,
  startPoint: Point,
  endPoint: Point,
  lineWidth: number,
  strokeStyle: CanvasFillStrokeStyles["strokeStyle"],
) {
  const [x1, y1] = startPoint;
  const [x2, y2] = endPoint;
  const rx = Math.abs(x2 - x1) / 2;
  const ry = Math.abs(y2 - y1) / 2;
  if (rx <= 0 || ry <= 0) return;

  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.closePath();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.stroke();
}

export function drawCurve(
  ctx: CanvasRenderingContext2D,
  path: ReadonlyArray<Point>,
  lineWidth: number,
  strokeStyle: CanvasFillStrokeStyles["strokeStyle"],
) {
  if (path.length < 2) return;
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(path[0][0], path[0][1]);

  for (let i = 1; i < path.length - 1; i++) {
    const [cx, cy] = path[i];
    const [nx, ny] = path[i + 1];
    const ex = cx + (nx - cx) / 2;
    const ey = cy + (ny - cy) / 2;
    ctx.quadraticCurveTo(cx, cy, ex, ey);
  }

  const last = path[path.length - 1];
  ctx.lineTo(last[0], last[1]);
  ctx.stroke();
}

/** 绘制多行文字标注 */
export function drawText(
  ctx: CanvasRenderingContext2D,
  position: Point,
  text: string,
  fontSize: number,
  fillStyle: CanvasFillStrokeStyles["fillStyle"],
) {
  if (!text) return;
  const lines = text.split("\n");
  const lineHeight = fontSize * 1.4;
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.textBaseline = "top";
  ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif`;
  lines.forEach((line, index) => {
    ctx.fillText(line, position[0], position[1] + index * lineHeight);
  });
  ctx.restore();
}

/** GPU 加速生成缩略马赛克纹理画布 */
export function createMosaicPatternCanvas(
  sourceCanvas: HTMLCanvasElement,
  viewW: number,
  viewH: number,
  blockSize = DEFAULT_MOSAIC_BLOCK_SIZE,
): HTMLCanvasElement {
  const safeBlock = Math.max(2, blockSize);
  const mw = Math.max(1, Math.ceil(viewW / safeBlock));
  const mh = Math.max(1, Math.ceil(viewH / safeBlock));
  const pattern = document.createElement("canvas");
  pattern.width = mw;
  pattern.height = mh;
  const pCtx = pattern.getContext("2d");
  if (pCtx) {
    pCtx.imageSmoothingEnabled = false;
    pCtx.drawImage(sourceCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height, 0, 0, mw, mh);
  }
  return pattern;
}

let reusableMaskCanvas: Nullable<HTMLCanvasElement> = null;

function getMaskCanvas(width: number, height: number): HTMLCanvasElement {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  if (!reusableMaskCanvas) {
    reusableMaskCanvas = document.createElement("canvas");
  }
  if (reusableMaskCanvas.width !== safeW || reusableMaskCanvas.height !== safeH) {
    reusableMaskCanvas.width = safeW;
    reusableMaskCanvas.height = safeH;
  }
  return reusableMaskCanvas;
}

/** GPU 加速局部马赛克涂抹（零全屏像素循环） */
export function drawMosaic(
  ctx: CanvasRenderingContext2D,
  path: ReadonlyArray<Point>,
  mosaicPatternCanvas: HTMLCanvasElement,
  viewW: number,
  viewH: number,
  brushWidth = DEFAULT_MOSAIC_WIDTH,
) {
  if (path.length === 0 || viewW <= 0 || viewH <= 0) return;

  const mask = getMaskCanvas(viewW, viewH);
  const mCtx = mask.getContext("2d");
  if (!mCtx) return;

  mCtx.save();
  mCtx.clearRect(0, 0, mask.width, mask.height);
  mCtx.strokeStyle = "#000";
  mCtx.fillStyle = "#000";
  mCtx.lineWidth = brushWidth;
  mCtx.lineCap = "round";
  mCtx.lineJoin = "round";

  if (path.length === 1) {
    mCtx.beginPath();
    mCtx.arc(path[0][0], path[0][1], brushWidth / 2, 0, Math.PI * 2);
    mCtx.fill();
  } else {
    mCtx.beginPath();
    mCtx.moveTo(path[0][0], path[0][1]);
    for (let i = 1; i < path.length; i++) {
      mCtx.lineTo(path[i][0], path[i][1]);
    }
    mCtx.stroke();
  }

  mCtx.globalCompositeOperation = "source-in";
  mCtx.imageSmoothingEnabled = false;
  mCtx.drawImage(mosaicPatternCanvas, 0, 0, viewW, viewH);
  mCtx.restore();

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(mask, 0, 0, viewW, viewH);
  ctx.restore();
}

/** 清空并按等比居中方式绘制底图 */
export function renderBaseImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  viewW: number,
  viewH: number,
) {
  ctx.clearRect(0, 0, viewW, viewH);
  if (!image.naturalWidth || !image.naturalHeight) return;
  const { offsetX, offsetY, drawWidth, drawHeight } = computeImageContainRect(
    image.naturalWidth,
    image.naturalHeight,
    viewW,
    viewH,
  );
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
}

/** 渲染单个历史标注项 */
export function renderActionItem(
  ctx: CanvasRenderingContext2D,
  item: ActionHistoryItem,
  viewW: number,
  viewH: number,
  getMosaicPattern?: (item: ActionHistoryItem) => Nullable<HTMLCanvasElement>,
) {
  const {
    width = DEFAULT_WIDTH,
    color = DEFAULT_COLOR,
    fontSize = DEFAULT_FONT_SIZE,
  } = item.attr ?? {};

  ctx.save();
  switch (item.id) {
    case "LINE": {
      if (item.path && item.path.length >= 2) {
        drawLine(ctx, item.path[0], item.path[1], width, color);
      }
      break;
    }
    case "RECT": {
      if (item.path && item.path.length >= 2) {
        drawRect(ctx, item.path[0], item.path[1], width, color);
      }
      break;
    }
    case "ARROW": {
      if (item.path && item.path.length >= 2) {
        drawArrow(ctx, item.path[0], item.path[1], width, color);
      }
      break;
    }
    case "ELLIPSE": {
      if (item.path && item.path.length >= 2) {
        drawEllipse(ctx, item.path[0], item.path[1], width, color);
      }
      break;
    }
    case "BRUSH": {
      if (item.path && item.path.length >= 2) {
        drawCurve(ctx, item.path, width, color);
      }
      break;
    }
    case "MOSAIC": {
      if (item.path && item.path.length >= 1) {
        const pattern = item.mosaicCanvas ?? getMosaicPattern?.(item) ?? null;
        if (pattern) {
          drawMosaic(
            ctx,
            item.path,
            pattern,
            viewW,
            viewH,
            item.attr?.width ?? DEFAULT_MOSAIC_WIDTH,
          );
        }
      }
      break;
    }
    case "TEXT": {
      if (item.position && item.text) {
        drawText(ctx, item.position, item.text, fontSize, color);
      }
      break;
    }
  }
  ctx.restore();
}

export const canvasToBlob = (canvas: HTMLCanvasElement, type = "image/png") =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((file) => {
      if (file) resolve(file);
      else reject(new Error("Failed to convert canvas to blob"));
    }, type),
  );

/** 按物理像素合并多层 Canvas 并裁剪选区 */
export function cropMergedCanvases(
  canvases: ReadonlyArray<HTMLCanvasElement>,
  rect: CaptureLayer,
  dpr = window.devicePixelRatio || 1,
): HTMLCanvasElement {
  const sw = Math.round(rect.w * dpr);
  const sh = Math.round(rect.h * dpr);
  if (sw <= 0 || sh <= 0) {
    throw new Error("选区尺寸无效，请先框选有效区域");
  }
  const sx = Math.round(rect.x * dpr);
  const sy = Math.round(rect.y * dpr);

  const output = document.createElement("canvas");
  output.width = sw;
  output.height = sh;
  const ctx = output.getContext("2d");
  if (!ctx) {
    throw new Error("无法创建导出画布上下文");
  }
  for (const layer of canvases) {
    ctx.drawImage(layer, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return output;
}

export async function downloadCanvas(
  canvas: HTMLCanvasElement,
  filename = `screenshot-${Date.now()}.png`,
) {
  const blob = await canvasToBlob(canvas, "image/png");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function writeCanvasToClipboard(canvas: HTMLCanvasElement) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("当前环境不支持写入图片到剪贴板");
  }
  const blob = await canvasToBlob(canvas, "image/png");
  await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
}
