import { describe, expect, it, vi } from "vite-plus/test";
import { drawArrow, drawCurve, drawEllipse, drawText } from "src/util/canvas";

function createMockCtx() {
  const coords: number[] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      for (const a of args) {
        if (typeof a === "number") coords.push(a);
      }
      return name;
    };

  const ctx = {
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(record("moveTo")),
    lineTo: vi.fn(record("lineTo")),
    quadraticCurveTo: vi.fn(record("quadraticCurveTo")),
    ellipse: vi.fn(record("ellipse")),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    fillText: vi.fn(),
    lineWidth: 1,
    strokeStyle: "",
    fillStyle: "",
    lineCap: "butt",
    lineJoin: "miter",
    textBaseline: "alphabetic",
    font: "",
  } as unknown as CanvasRenderingContext2D;

  return { ctx, coords };
}

describe("canvas draw helpers", () => {
  it("draws vertical, horizontal, and skips zero-length arrows without NaN", () => {
    const vertical = createMockCtx();
    drawArrow(vertical.ctx, [50, 10], [50, 100], 2, "#ff0000");
    expect(vertical.ctx.fill).toHaveBeenCalledTimes(1);
    expect(vertical.coords.every(Number.isFinite)).toBe(true);

    const horizontal = createMockCtx();
    drawArrow(horizontal.ctx, [10, 50], [100, 50], 2, "#ff0000");
    expect(horizontal.ctx.fill).toHaveBeenCalledTimes(1);
    expect(horizontal.coords.every(Number.isFinite)).toBe(true);

    const zero = createMockCtx();
    drawArrow(zero.ctx, [20, 20], [20, 20], 2, "#ff0000");
    expect(zero.ctx.fill).not.toHaveBeenCalled();
  });

  it("draws ellipse and skips degenerate zero radius", () => {
    const normal = createMockCtx();
    drawEllipse(normal.ctx, [10, 20], [110, 80], 2, "#00ff00");
    expect(normal.ctx.ellipse).toHaveBeenCalledWith(60, 50, 50, 30, 0, 0, Math.PI * 2);
    expect(normal.ctx.stroke).toHaveBeenCalledTimes(1);

    const zeroW = createMockCtx();
    drawEllipse(zeroW.ctx, [10, 20], [10, 80], 2, "#00ff00");
    expect(zeroW.ctx.ellipse).not.toHaveBeenCalled();
  });

  it("draws smooth curves and ignores paths shorter than 2 points", () => {
    const short = createMockCtx();
    drawCurve(short.ctx, [[1, 2]], 2, "#000");
    expect(short.ctx.stroke).not.toHaveBeenCalled();

    const normal = createMockCtx();
    drawCurve(
      normal.ctx,
      [
        [0, 0],
        [10, 20],
        [30, 10],
      ],
      3,
      "#000",
    );
    expect(normal.ctx.quadraticCurveTo).toHaveBeenCalledTimes(1);
    expect(normal.ctx.stroke).toHaveBeenCalledTimes(1);
  });

  it("draws multi-line text with line height spacing", () => {
    const { ctx } = createMockCtx();
    drawText(ctx, [10, 20], "Line 1\nLine 2\nLine 3", 20, "#ff0000");
    expect(ctx.fillText).toHaveBeenCalledTimes(3);
    expect(ctx.fillText).toHaveBeenNthCalledWith(1, "Line 1", 10, 20);
    expect(ctx.fillText).toHaveBeenNthCalledWith(2, "Line 2", 10, 48);
    expect(ctx.fillText).toHaveBeenNthCalledWith(3, "Line 3", 10, 76);
  });
});
