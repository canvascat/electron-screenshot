import { describe, expect, it } from "vite-plus/test";
import {
  clampPointToRect,
  computeDrawBound,
  computeImageContainRect,
  computeSelectionMove,
  computeSelectionResize,
  constrainPointWithShift,
} from "src/util/geometry";

describe("geometry", () => {
  it("computes draw bound from paths and text items", () => {
    expect(computeDrawBound([])).toBeNull();

    const bound = computeDrawBound([
      {
        id: "LINE",
        path: [
          [10, 20],
          [50, 80],
        ],
      },
      { id: "TEXT", position: [60, 10], text: "Hello\nWorld", attr: { fontSize: 20 } },
    ]);
    expect(bound).not.toBeNull();
    expect(bound!.x.min).toBe(10);
    expect(bound!.y.min).toBe(10);
    expect(bound!.x.max).toBeGreaterThan(60);
    expect(bound!.y.max).toBeGreaterThan(50);
  });

  it("clamps points inside selection rect", () => {
    const rect = { x: 10, y: 20, w: 100, h: 50 };
    expect(clampPointToRect([5, 10], rect)).toEqual([10, 20]);
    expect(clampPointToRect([200, 100], rect)).toEqual([110, 70]);
    expect(clampPointToRect([50, 40], rect)).toEqual([50, 40]);
  });

  it("constrains rect/ellipse to square/circle with shift", () => {
    expect(constrainPointWithShift([10, 10], [50, 30], "RECT")).toEqual([50, 50]);
    expect(constrainPointWithShift([10, 10], [-20, 0], "ELLIPSE")).toEqual([-20, -20]);
  });

  it("snaps line/arrow angle to 45deg increments with shift", () => {
    const snapped = constrainPointWithShift([0, 0], [100, 10], "LINE");
    expect(snapped[0]).toBeCloseTo(Math.hypot(100, 10), 2);
    expect(snapped[1]).toBeCloseTo(0, 2);

    const diag = constrainPointWithShift([0, 0], [80, 70], "ARROW");
    expect(diag[0]).toBeCloseTo(diag[1], 2);
  });

  it("constrains selection move within viewport and draw bound", () => {
    const viewport = { x: { min: 0, max: 500 }, y: { min: 0, max: 400 } };
    const origin = { x: 100, y: 100, w: 100, h: 100 };
    const db = { x: { min: 120, max: 180 }, y: { min: 120, max: 180 } };

    // dx=-50 会让 x=50 < db.max - w = 80，应被钳制到 80
    expect(computeSelectionMove(origin, -50, -50, viewport, db)).toEqual({ x: 80, y: 80 });
    // dx=50 会让 x=150 > db.min = 120，应被钳制到 120
    expect(computeSelectionMove(origin, 50, 50, viewport, db)).toEqual({ x: 120, y: 120 });
  });

  it("resizes selection respecting draw bound", () => {
    const origin = { x: 100, y: 100, w: 200, h: 150 };
    const db = { x: { min: 150, max: 250 }, y: { min: 120, max: 200 } };
    const resized = computeSelectionResize(origin, ["top", "left"], [180, 180], db);
    expect(resized).toEqual({ x: 150, y: 120, w: 150, h: 130 });
  });

  it("computes contain transform without upscaling small images", () => {
    const small = computeImageContainRect(400, 300, 1000, 800);
    expect(small).toEqual({
      offsetX: 300,
      offsetY: 250,
      drawWidth: 400,
      drawHeight: 300,
      scale: 1,
    });

    const large = computeImageContainRect(2000, 1000, 1000, 800);
    expect(large.scale).toBeCloseTo(0.5);
    expect(large.drawWidth).toBeCloseTo(1000);
    expect(large.drawHeight).toBeCloseTo(500);
    expect(large.offsetY).toBeCloseTo(150);
  });
});
