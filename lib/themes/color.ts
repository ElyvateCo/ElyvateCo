// Small color helpers for the theme system (pure functions, no dependencies).
export type RGB = [number, number, number]

export function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export function rgbTriple(hex: string): string {
  const [r, g, b] = hexToRgb(hex)
  return `${r} ${g} ${b}`
}

export function rgbToHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('')
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t) as RGB
}

const WHITE: RGB = [255, 255, 255]
const BLACK: RGB = [0, 0, 0]

export type Weight = '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'
export type Scale = Record<Weight, string>

/** Light mode: tints mix toward white, shades toward black (same recipe as lib/themePresets.ts). */
export function lightScale(hex: string): Scale {
  const base = hexToRgb(hex)
  const t = (to: RGB, r: number) => rgbTriple(rgbToHex(mix(base, to, r)))
  return {
    '50': t(WHITE, 0.94), '100': t(WHITE, 0.88), '200': t(WHITE, 0.74), '300': t(WHITE, 0.58),
    '400': t(WHITE, 0.30), '500': t(WHITE, 0.14), '600': rgbTriple(hex),
    '700': t(BLACK, 0.16), '800': t(BLACK, 0.32), '900': t(BLACK, 0.46),
  }
}

/** Dark mode: the low shades become dark tints of the accent blended into the page color. */
export function darkScale(hex: string, pageHex: string): Scale {
  const base = hexToRgb(hex)
  const bg = hexToRgb(pageHex)
  const t = (from: RGB, to: RGB, r: number) => rgbTriple(rgbToHex(mix(from, to, r)))
  return {
    '50': t(bg, base, 0.12), '100': t(bg, base, 0.2), '200': t(bg, base, 0.34), '300': t(base, WHITE, 0.45),
    '400': t(base, WHITE, 0.28), '500': t(base, WHITE, 0.12), '600': rgbTriple(hex),
    '700': t(base, BLACK, 0.16), '800': t(base, BLACK, 0.32), '900': t(base, BLACK, 0.46),
  }
}

function lin(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** WCAG contrast ratio, 1–21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
