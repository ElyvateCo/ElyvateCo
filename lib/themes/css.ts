// Turns a ThemeDef into the CSS that re-skins the storefront.
//
// Everything is scoped to  [data-store-theme="<key>"]  — an attribute that only
// exists on the storefront wrapper (app/(store)/layout.tsx). The admin panel,
// the platform pages and the login screens never get these variables, so a
// merchant's theme can never leak into (or break) the admin.
import type { ThemeDef, ModePalette } from './types'
import { lightScale, darkScale, rgbTriple, hexToRgb, type Scale } from './color'

export type BuildOptions = {
  /** true  = use the theme's own accent palette.
   *  false = the merchant picked their own accent color; leave brand-* alone. */
  accentFromTheme: boolean
  /** true = the merchant uploaded a custom font; it wins over the theme fonts. */
  customFont: boolean
}

export const THEME_FONT_VAR: Record<string, string> = {
  dmSans: '--font-body',          // DM Sans is loaded in app/layout.tsx under this name
  fraunces: '--tf-fraunces',
  manrope: '--tf-manrope',
  spaceGrotesk: '--tf-space-grotesk',
  inter: '--tf-inter',
  jakarta: '--tf-jakarta',
  cormorant: '--tf-cormorant',
  syne: '--tf-syne',
  outfit: '--tf-outfit',
}

const SERIF = new Set(['fraunces', 'cormorant'])

function fontStack(key: string): string {
  const v = THEME_FONT_VAR[key] ?? '--font-body'
  return `var(${v}), ${SERIF.has(key) ? 'Georgia, "Times New Roman", serif' : 'ui-sans-serif, system-ui, sans-serif'}`
}

function neutralVars(p: ModePalette): string {
  return [
    `--color-surface-0:${rgbTriple(p.s0)}`, `--color-surface-50:${rgbTriple(p.s50)}`,
    `--color-surface-100:${rgbTriple(p.s100)}`, `--color-surface-200:${rgbTriple(p.s200)}`,
    `--color-surface-300:${rgbTriple(p.s300)}`,
    `--color-ink-primary:${rgbTriple(p.ink)}`, `--color-ink-secondary:${rgbTriple(p.ink2)}`,
    `--color-ink-muted:${rgbTriple(p.inkMuted)}`,
    `--footer-bg:${p.footerBg ?? p.s50}`, `--footer-fg:${p.footerFg ?? p.ink}`,
  ].join(';')
}

function brandVars(scale: Scale, hex: string): string {
  const [r, g, b] = hexToRgb(hex)
  return Object.entries(scale).map(([w, v]) => `--color-brand-${w}:${v}`).join(';') +
    `;--color-brand-glow:rgba(${r}, ${g}, ${b}, 0.25)`
}

/** Text color on top of brand-filled things (buttons, badges) — only emitted when it isn't white. */
function onBrandRules(scope: string, hex: string): string {
  return `${scope} :is(.bg-brand-600,.btn-primary){color:${hex}}` +
         `${scope} :is(.bg-brand-600,.btn-primary) .text-white{color:${hex}}` +
         `${scope} .bg-brand-600.text-white{color:${hex}}`
}

export function buildThemeCss(theme: ThemeDef, opts: BuildOptions): string {
  if (theme.identity) return ''          // Classic: the stylesheet already IS Classic

  const scope = `[data-store-theme="${theme.key}"]`
  const light = theme.light
  const dark = theme.alwaysDark ? theme.light : theme.dark

  const shared = [
    `--r-lg:${theme.radius.lg}`, `--r-xl:${theme.radius.xl}`,
    `--r-2xl:${theme.radius['2xl']}`, `--r-3xl:${theme.radius['3xl']}`,
    `--shadow-card:${theme.shadow.card}`, `--shadow-hover:${theme.shadow.hover}`,
    `--card-border:${theme.cardBorder ?? '0 solid transparent'}`,
  ]
  if (!opts.customFont) {
    shared.push(`--font-display:${fontStack(theme.fonts.display)}`, `--font-body:${fontStack(theme.fonts.body)}`)
  }

  const lightBrand = opts.accentFromTheme ? ';' + brandVars(lightScale(light.brand), light.brand) : ''
  const darkBrand  = opts.accentFromTheme ? ';' + brandVars(darkScale(dark.brand, dark.s0), dark.brand) : ''

  const out: string[] = []
  out.push(`${scope}{${shared.join(';')};${neutralVars(light)}${lightBrand};` +
           (opts.customFont ? '' : `font-family:var(--font-body)`) + `}`)
  out.push(`.dark ${scope}{${neutralVars(dark)}${darkBrand}}`)

  // Headings
  out.push(`${scope} :is(h1,h2,h3,.font-display){font-weight:${theme.headingWeight};letter-spacing:${theme.headingTracking}}`)

  // The product page's "Add to cart" buttons are hard-coded near-black. On a dark
  // page they would melt into the background, so give them a visible surface.
  out.push(`.dark ${scope} .bg-\\[\\#111111\\]{background:rgb(var(--color-surface-200))}`)

  // Text on accent-colored fills
  if (opts.accentFromTheme) {
    if (light.onBrand && light.onBrand.toLowerCase() !== '#ffffff') out.push(onBrandRules(scope, light.onBrand))
    if (dark.onBrand && dark.onBrand.toLowerCase() !== '#ffffff') out.push(onBrandRules(`.dark ${scope}`, dark.onBrand))
  }

  if (theme.css) out.push(theme.css.replace(/\{s\}/g, scope).replace(/\s*\n\s*/g, ''))
  return out.join('\n')
}
