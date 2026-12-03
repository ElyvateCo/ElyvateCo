// Theme library — shared types.
//
// A THEME is a complete storefront look, not just a color. It is made of:
//   1. TOKENS   — colors (light + dark), fonts, corner radius, shadows, borders.
//                 These become CSS variables that the existing Tailwind classes
//                 (bg-surface-*, text-ink-*, bg-brand-*, rounded-2xl, shadow-card,
//                 font-display …) already read, so every page re-skins for free.
//   2. LAYOUT   — which variant of the navbar, hero, product card, category tile
//                 and footer to render, and which home sections show in what order.
//
// Adding a theme = adding one object to lib/themes/registry.ts. See THEMES.md.

export type ThemeKey =
  | 'classic' | 'atelier' | 'volt' | 'bloom'
  | 'harvest' | 'mono' | 'noir' | 'pop'
  | 'cobalt' | 'terra' | 'ember' | 'tide'
  | 'orchid' | 'saffron' | 'pearl' | 'blaze'
  | 'runway'

export type NavVariant    = 'floating' | 'bar' | 'centered'
export type HeroVariant   = 'immersive' | 'split' | 'editorial' | 'minimal' | 'band'
export type CardVariant   = 'soft' | 'portrait' | 'spec' | 'market' | 'flat' | 'pop'
export type TileVariant   = 'rounded' | 'square' | 'circle'
export type FooterVariant = 'dark' | 'light' | 'minimal'
export type HomeSection   = 'rail' | 'popular' | 'features' | 'categories' | 'arrivals'

export type ThemeFontKey =
  | 'dmSans' | 'fraunces' | 'manrope' | 'spaceGrotesk' | 'inter'
  | 'jakarta' | 'cormorant' | 'syne' | 'outfit'

export type ThemeCategory =
  | 'all-round' | 'fashion' | 'tech' | 'beauty' | 'food' | 'minimal' | 'luxury' | 'kids'

export type ThemeTier = 'free' | 'premium'

/** Hex colors (#RRGGBB) for one appearance (light or dark). */
export type ModePalette = {
  s0: string; s50: string; s100: string; s200: string; s300: string  // surfaces / borders
  ink: string; ink2: string; inkMuted: string                        // text
  brand: string                  // the accent (the "600" shade)
  onBrand?: string               // text on top of the accent (default white)
  footerBg?: string; footerFg?: string
}

export type ThemeDef = {
  key: ThemeKey
  name: string
  tagline: string
  description: string
  bestFor: string[]
  categories: ThemeCategory[]
  tier: ThemeTier
  /** Classic = today's design. It emits no CSS at all so existing stores look identical. */
  identity?: boolean
  /** Both light and dark use the dark palette (e.g. luxury). */
  alwaysDark?: boolean
  fonts: { display: ThemeFontKey; body: ThemeFontKey }
  headingWeight: number
  headingTracking: string
  light: ModePalette
  dark: ModePalette
  radius: { lg: string; xl: string; '2xl': string; '3xl': string }
  shadow: { card: string; hover: string }
  /** CSS border shorthand for .card, may use var(--color-*) tokens. null = no border. */
  cardBorder: string | null
  layout: {
    nav: NavVariant
    hero: HeroVariant
    card: CardVariant
    tiles: TileVariant
    footer: FooterVariant
    homeOrder: HomeSection[]
  }
  /** Extra rules. Write {s} where the scope selector goes. */
  css?: string
}
