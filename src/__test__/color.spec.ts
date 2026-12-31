import { describe, expect, it } from "vite-plus/test";
import Color, { hsl2hsv, hsv2rgb, hsvFormatHex, rgb2hsv, rgbToHex } from "src/util/color";

describe("Color", () => {
  it("initializes red correctly in rgb format", () => {
    const color = new Color({ color: "#FF0000", format: "rgb" });
    expect(color.color).toBe("rgb(255, 0, 0)");
  });

  it("initializes non-red colors without resetting to red", () => {
    const green = new Color({ color: "#00ff00", format: "hex" });
    expect(green.color).toBe("#00ff00");

    const blue = new Color({ color: "#0088ff", format: "rgb" });
    expect(blue.color).toBe("rgb(0, 136, 255)");

    const gray = new Color({ color: "#808080", format: "hex" });
    expect(gray.color).toBe("#808080");
  });

  it("supports 3-digit and 8-digit hex strings", () => {
    const shortHex = new Color({ color: "#0f0", format: "hex" });
    expect(shortHex.color).toBe("#00ff00");

    const hexWithAlpha = new Color({ color: "#ff000080", enableAlpha: true, format: "rgb" });
    expect(hexWithAlpha.alpha).toBe(50);
    expect(hexWithAlpha.color).toBe("rgba(255, 0, 0, 0.5)");
  });

  it("parses rgb, rgba, hsl, and hsv strings", () => {
    const c1 = new Color({ format: "hex" });
    c1.fromString("rgb(10, 20, 30)");
    expect(c1.color).toBe("#0a141e");

    const c2 = new Color({ enableAlpha: true, format: "rgb" });
    c2.fromString("rgba(255, 0, 0, 0.25)");
    expect(c2.color).toBe("rgba(255, 0, 0, 0.25)");

    const c3 = new Color({ format: "hex" });
    c3.fromString("hsl(120, 100%, 50%)");
    expect(c3.color).toBe("#00ff00");

    const c4 = new Color({ format: "hex" });
    c4.fromString("hsv(240, 100%, 100%)");
    expect(c4.color).toBe("#0000ff");
  });

  it("ignores invalid color strings without mutating current color", () => {
    const color = new Color({ color: "#123456", format: "hex" });
    color.fromString("#zzzzzz");
    color.fromString("#12");
    color.fromString("rgb(not-a-number)");
    expect(color.color).toBe("#123456");
  });

  it("converts between color helpers consistently", () => {
    expect(rgbToHex(255, 16, 0)).toBe("#ff1000");
    expect(hsvFormatHex(0, 100, 100)).toBe("#ff0000");
    expect(hsv2rgb(120, 100, 100)).toEqual([0, 255, 0]);
    expect(rgb2hsv(0, 0, 255)[0]).toBeCloseTo(240, 1);
    expect(hsl2hsv(0, 100, 50).s).toBeCloseTo(100, 1);
  });
});
