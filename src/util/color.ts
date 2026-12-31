type ColorArray = [number, number, number];

const bound01 = (value: number, max: number): number => {
  const num = Math.min(max, Math.max(0, value));
  if (Math.abs(num - max) < 0.000001) return 1;
  return (num % max) / max;
};

export const rgbToHex = (r: number, g: number, b: number): string =>
  "#" +
  [r, g, b]
    .map((v) =>
      Math.min(255, Math.max(0, Math.round(v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export function hsv2rgb(h: number, s: number, v: number): ColorArray {
  const hn = bound01(h, 360) * 6;
  const sn = bound01(s, 100);
  const vn = bound01(v, 100);

  const i = Math.floor(hn);
  const f = hn - i;
  const p = vn * (1 - sn);
  const q = vn * (1 - f * sn);
  const t = vn * (1 - (1 - f) * sn);
  const mod = i % 6;
  const r = [vn, q, p, p, t, vn][mod];
  const g = [t, vn, vn, q, p, p][mod];
  const b = [p, p, t, vn, vn, q][mod];

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export function hsvFormatHex(hue: number, sat = 100, val = 100): string {
  const [r, g, b] = hsv2rgb(hue, sat, val);
  return rgbToHex(r, g, b);
}
