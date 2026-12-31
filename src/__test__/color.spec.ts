import { describe, expect, it } from "vite-plus/test";
import { hsv2rgb, hsvFormatHex, rgbToHex } from "src/util/color";

describe("color helpers", () => {
  it("converts rgb channels to hex with clamping", () => {
    expect(rgbToHex(255, 16, 0)).toBe("#ff1000");
    expect(rgbToHex(0, 0, 0)).toBe("#000000");
    expect(rgbToHex(255, 255, 255)).toBe("#ffffff");
    expect(rgbToHex(-10, 300, 128.4)).toBe("#00ff80");
  });

  it("converts hsv to rgb across primary hues", () => {
    expect(hsv2rgb(0, 100, 100)).toEqual([255, 0, 0]);
    expect(hsv2rgb(120, 100, 100)).toEqual([0, 255, 0]);
    expect(hsv2rgb(240, 100, 100)).toEqual([0, 0, 255]);
    expect(hsv2rgb(360, 100, 100)).toEqual([255, 0, 0]);
    expect(hsv2rgb(0, 0, 0)).toEqual([0, 0, 0]);
    expect(hsv2rgb(0, 0, 100)).toEqual([255, 255, 255]);
  });

  it("formats hsv values as hex strings", () => {
    expect(hsvFormatHex(0)).toBe("#ff0000");
    expect(hsvFormatHex(120)).toBe("#00ff00");
    expect(hsvFormatHex(240)).toBe("#0000ff");
    expect(hsvFormatHex(60, 100, 100)).toBe("#ffff00");
  });
});
