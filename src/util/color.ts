type ColorArray = [number, number, number]
type HexArray = [string, string, string]
type FormatType = 'hex' | 'rgb' | 'hsl' | 'hsv'
type ColorUpdateData = {
  hue?: number
  saturation?: number
  value?: number
  alpha?: number
}

const hsv2hsl = (hue: number, sat = 100, val = 100): [number, number, number] => {
  const s = sat / 100
  const l = ((2 - s) * val) / 2
  const denom = l === 0 || l === 100 ? 1 : l < 50 ? l * 2 : 200 - l * 2
  const hslS = l === 0 || l === 100 ? 0 : (s * val) / (denom / 100)
  return [
    hue,
    Math.round(Math.min(100, Math.max(0, hslS))),
    Math.round(Math.min(100, Math.max(0, l))),
  ]
}

export function hsvFormatHsl(hue: number, sat = 100, val = 100, alpha = 100) {
  const hsl = hsv2hsl(hue, sat, val)
  return `hsla(${hue}, ${hsl[1]}%, ${hsl[2]}%, ${alpha / 100})`
}

export function hsvFormatHsv(hue: number, sat = 100, val = 100, alpha = 100) {
  return `hsva(${hue}, ${Math.round(sat)}%, ${Math.round(val)}%, ${alpha / 100})`
}

export function hsvFormatRgb(hue: number, sat = 100, val = 100, alpha = 100) {
  const [r, g, b] = hsv2rgb(hue, sat, val)
  return `rgba(${r}, ${g}, ${b}, ${alpha / 100})`
}

export function hsvFormatHex(hue: number, sat = 100, val = 100, alpha?: number) {
  const [h, e, x] = hsv2hex(hue, sat, val)
  const a =
    typeof alpha === 'number'
      ? Math.round((alpha * 255) / 100)
          .toString(16)
          .padStart(2, '0')
      : ''
  return `#${h}${e}${x}${a}`
}

const isOnePointZero = (n: unknown) =>
  typeof n === 'string' && n.includes('.') && parseFloat(n) === 1

const isPercentage = (n: unknown) => typeof n === 'string' && n.includes('%')

const bound01 = (value: number | string, max: number): number => {
  if (isOnePointZero(value)) value = '100%'

  const processPercent = isPercentage(value)
  let num = Math.min(max, Math.max(0, parseFloat(String(value))))
  if (Number.isNaN(num)) return 0

  if (processPercent) {
    num = parseInt(String(num * max), 10) / 100
  }

  if (Math.abs(num - max) < 0.000001) {
    return 1
  }

  return (num % max) / max
}

export const rgbToHex = (r: number, g: number, b: number): string =>
  '#' +
  [r, g, b]
    .map((v) =>
      Math.min(255, Math.max(0, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

const rgb2hex = (r: number, g: number, b: number): HexArray => [
  Math.min(255, Math.max(0, Math.round(r)))
    .toString(16)
    .padStart(2, '0'),
  Math.min(255, Math.max(0, Math.round(g)))
    .toString(16)
    .padStart(2, '0'),
  Math.min(255, Math.max(0, Math.round(b)))
    .toString(16)
    .padStart(2, '0'),
]

export function hsl2hsv(hue: number, sat: number, light: number) {
  let s = sat / 100
  let l = light / 100
  let smin = s
  const lmin = Math.max(l, 0.01)

  l *= 2
  s *= l <= 1 ? l : 2 - l
  smin *= lmin <= 1 ? lmin : 2 - lmin
  const v = (l + s) / 2
  const sv = l === 0 ? (2 * smin) / (lmin + smin) : (2 * s) / (l + s)

  return {
    h: hue,
    s: sv * 100,
    v: v * 100,
  }
}

export function rgb2hsv(r: number, g: number, b: number): ColorArray {
  const rn = bound01(r, 255)
  const gn = bound01(g, 255)
  const bn = bound01(b, 255)

  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  let h = 0
  const v = max

  const d = max - min
  const s = max === 0 ? 0 : d / max

  if (max !== min) {
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0)
        break
      case gn:
        h = (bn - rn) / d + 2
        break
      case bn:
        h = (rn - gn) / d + 4
        break
    }
    h /= 6
  }

  return [h * 360, s * 100, v * 100]
}

export function hsv2rgb(h: number, s: number, v: number): ColorArray {
  const hn = bound01(h, 360) * 6
  const sn = bound01(s, 100)
  const vn = bound01(v, 100)

  const i = Math.floor(hn)
  const f = hn - i
  const p = vn * (1 - sn)
  const q = vn * (1 - f * sn)
  const t = vn * (1 - (1 - f) * sn)
  const mod = i % 6
  const r = [vn, q, p, p, t, vn][mod]
  const g = [t, vn, vn, q, p, p][mod]
  const b = [p, p, t, vn, vn, q][mod]

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)]
}

export function hsv2hex(h: number, s: number, v: number): HexArray {
  return rgb2hex(...hsv2rgb(h, s, v))
}

export interface Options {
  enableAlpha?: boolean
  format?: FormatType
  color?: string
}

export default class Color {
  hue = 0
  saturation = 100
  value = 100
  alpha = 100

  public enableAlpha = false
  public format: FormatType = 'hex'
  public color = ''

  constructor(options?: Options) {
    if (options) {
      if (typeof options.enableAlpha === 'boolean') {
        this.enableAlpha = options.enableAlpha
      }
      if (options.format) {
        this.format = options.format
      }
      if (options.color) {
        this.fromString(options.color)
        return
      }
    }

    this.update()
  }

  toRgb(): ColorArray {
    return hsv2rgb(this.hue, this.saturation, this.value)
  }

  fromString(val: string) {
    if (!val) {
      this.update({ hue: 0, saturation: 100, value: 100, alpha: 100 })
      return
    }

    const trimmed = val.trim()
    const fromHSV = (h: number, s: number, v: number) =>
      this.update({
        hue: Math.max(0, Math.min(360, h)),
        saturation: Math.max(0, Math.min(100, s)),
        value: Math.max(0, Math.min(100, v)),
      })

    if (trimmed.includes('hsl')) {
      const parts = trimmed
        .replace(/hsla|hsl|\(|\)/g, '')
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((v, i) => (i > 2 ? parseFloat(v) : parseInt(v, 10)))

      if (parts.length < 3 || parts.some(Number.isNaN)) return
      this.alpha = parts.length === 4 ? Math.round(Math.min(1, Math.max(0, parts[3])) * 100) : 100
      const { h, s, v } = hsl2hsv(parts[0], parts[1], parts[2])
      fromHSV(h, s, v)
    } else if (trimmed.includes('hsv')) {
      const parts = trimmed
        .replace(/hsva|hsv|\(|\)/g, '')
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((v, i) => (i > 2 ? parseFloat(v) : parseInt(v, 10)))

      if (parts.length < 3 || parts.some(Number.isNaN)) return
      this.alpha = parts.length === 4 ? Math.round(Math.min(1, Math.max(0, parts[3])) * 100) : 100
      fromHSV(parts[0], parts[1], parts[2])
    } else if (trimmed.includes('rgb')) {
      const parts = trimmed
        .replace(/rgba|rgb|\(|\)/g, '')
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((v, i) => (i > 2 ? parseFloat(v) : parseInt(v, 10)))

      if (parts.length < 3 || parts.some(Number.isNaN)) return
      this.alpha = parts.length === 4 ? Math.round(Math.min(1, Math.max(0, parts[3])) * 100) : 100
      fromHSV(...rgb2hsv(parts[0], parts[1], parts[2]))
    } else if (trimmed.startsWith('#')) {
      const hex = trimmed.slice(1).trim()
      if (!/^[0-9a-fA-F]+$/.test(hex)) return
      const len = hex.length
      if (![3, 4, 6, 8].includes(len)) return
      const channelLen = len === 3 || len === 4 ? 1 : 2
      const count = len / channelLen
      const channels: number[] = []
      for (let i = 0; i < count; i++) {
        const chunk = hex.slice(i * channelLen, (i + 1) * channelLen)
        const normalized = channelLen === 1 ? chunk + chunk : chunk
        channels.push(parseInt(normalized, 16))
      }
      const [r, g, b, a] = channels
      this.alpha = Math.round(((a ?? 255) / 255) * 100)
      fromHSV(...rgb2hsv(r, g, b))
    }
  }

  compare(color: Color) {
    return (
      Math.abs(color.hue - this.hue) < 2 &&
      Math.abs(color.saturation - this.saturation) < 1 &&
      Math.abs(color.value - this.value) < 1 &&
      Math.abs(color.alpha - this.alpha) < 1
    )
  }

  update(data?: ColorUpdateData) {
    if (data) {
      if (typeof data.hue === 'number') this.hue = data.hue
      if (typeof data.saturation === 'number') this.saturation = data.saturation
      if (typeof data.value === 'number') this.value = data.value
      if (typeof data.alpha === 'number') this.alpha = data.alpha
    }
    const { hue, saturation, value, alpha, format } = this

    if (this.enableAlpha) {
      switch (format) {
        case 'hsl': {
          const hsl = hsv2hsl(hue, saturation, value)
          this.color = `hsla(${hue}, ${hsl[1]}%, ${hsl[2]}%, ${alpha / 100})`
          break
        }
        case 'hsv': {
          this.color = `hsva(${hue}, ${Math.round(saturation)}%, ${Math.round(value)}%, ${alpha / 100})`
          break
        }
        default: {
          const [r, g, b] = hsv2rgb(hue, saturation, value)
          this.color = `rgba(${r}, ${g}, ${b}, ${alpha / 100})`
        }
      }
    } else {
      switch (format) {
        case 'hsl': {
          const hsl = hsv2hsl(hue, saturation, value)
          this.color = `hsl(${hue}, ${hsl[1]}%, ${hsl[2]}%)`
          break
        }
        case 'hsv': {
          this.color = `hsv(${hue}, ${Math.round(saturation)}%, ${Math.round(value)}%)`
          break
        }
        case 'rgb': {
          const [r, g, b] = hsv2rgb(hue, saturation, value)
          this.color = `rgb(${r}, ${g}, ${b})`
          break
        }
        default: {
          this.color = '#' + rgb2hex(...hsv2rgb(hue, saturation, value)).join('')
        }
      }
    }

    return this.color
  }
}
