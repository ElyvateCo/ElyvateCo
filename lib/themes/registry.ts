// The theme library. One object per theme — add yours at the bottom of THEME_LIST.
// Colors are plain hex here; lib/themes/css.ts turns them into CSS variables.
import type { ThemeDef, ThemeKey, ThemeCategory } from './types'

export const DEFAULT_THEME_KEY: ThemeKey = 'classic'

const classic: ThemeDef = {
  key: 'classic',
  name: 'Classic',
  tagline: 'Soft, friendly, works for everything',
  description: 'The original Elyvate look: a full-screen hero, rounded cards and gentle shadows. A safe choice for any product.',
  bestFor: ['Any store', 'Gadgets', 'Home'],
  categories: ['all-round'],
  tier: 'free',
  identity: true,                      // renders exactly what stores had before themes existed
  fonts: { display: 'dmSans', body: 'dmSans' },
  headingWeight: 700,
  headingTracking: '-0.02em',
  light: { s0: '#FFFFFF', s50: '#FAFAFA', s100: '#F5F5F5', s200: '#EBEBEB', s300: '#D6D6D6', ink: '#111111', ink2: '#555555', inkMuted: '#999999', brand: '#4A4DDE', footerBg: '#111111', footerFg: '#FFFFFF' },
  dark:  { s0: '#18181B', s50: '#0F0F11', s100: '#27272A', s200: '#3F3F46', s300: '#52525B', ink: '#F5F5F5', ink2: '#A1A1AA', inkMuted: '#71717A', brand: '#4A4DDE', footerBg: '#111111', footerFg: '#FFFFFF' },
  radius: { lg: '0.5rem', xl: '0.75rem', '2xl': '1rem', '3xl': '1.5rem' },
  shadow: { card: '0 2px 12px 0 rgba(0,0,0,0.07)', hover: '0 8px 30px 0 rgba(0,0,0,0.12)' },
  cardBorder: null,
  layout: { nav: 'floating', hero: 'immersive', card: 'soft', tiles: 'rounded', footer: 'dark', homeOrder: ['popular', 'features', 'categories', 'arrivals'] },
}

const atelier: ThemeDef = {
  key: 'atelier',
  name: 'Atelier',
  tagline: 'Quiet, editorial, built around the photo',
  description: 'Sharp corners, a serif headline beside a full-height photo, and tall portrait product cards with no boxes around them.',
  bestFor: ['Clothing', 'Bags & shoes', 'Home décor'],
  categories: ['fashion'],
  tier: 'premium',
  fonts: { display: 'fraunces', body: 'manrope' },
  headingWeight: 500,
  headingTracking: '-0.025em',
  light: { s0: '#FBFBF9', s50: '#F4F4F1', s100: '#ECECE7', s200: '#DEDDD6', s300: '#C3C2B9', ink: '#141414', ink2: '#4B4B46', inkMuted: '#7F7E77', brand: '#1F4D43', footerBg: '#F4F4F1', footerFg: '#141414' },
  dark:  { s0: '#121413', s50: '#0B0C0B', s100: '#1C1F1D', s200: '#2A2E2B', s300: '#3E433F', ink: '#F2F2EE', ink2: '#B4B7B1', inkMuted: '#80847E', brand: '#6BBFA9', onBrand: '#0B1512', footerBg: '#0B0C0B', footerFg: '#F2F2EE' },
  radius: { lg: '0px', xl: '0px', '2xl': '0px', '3xl': '0px' },
  shadow: { card: 'none', hover: 'none' },
  cardBorder: null,
  layout: { nav: 'centered', hero: 'editorial', card: 'portrait', tiles: 'square', footer: 'light', homeOrder: ['popular', 'categories', 'arrivals', 'features'] },
}

const volt: ThemeDef = {
  key: 'volt',
  name: 'Volt',
  tagline: 'Sharp, technical, spec-sheet clarity',
  description: 'Tight corners, hairline borders, a signal-orange accent and a compact banner. Product cards read like a spec sheet.',
  bestFor: ['Phones & gadgets', 'Computers', 'Tools'],
  categories: ['tech'],
  tier: 'premium',
  fonts: { display: 'spaceGrotesk', body: 'inter' },
  headingWeight: 700,
  headingTracking: '-0.035em',
  light: { s0: '#FFFFFF', s50: '#F4F5F7', s100: '#ECEEF1', s200: '#DADDE3', s300: '#B9BEC8', ink: '#0F1218', ink2: '#454B58', inkMuted: '#757C8B', brand: '#CC3D0B', footerBg: '#0F1218', footerFg: '#F3F4F6' },
  dark:  { s0: '#14171C', s50: '#0C0E11', s100: '#1E2229', s200: '#2C323B', s300: '#434B58', ink: '#F3F4F6', ink2: '#A9B0BC', inkMuted: '#7C8594', brand: '#FF6B3D', onBrand: '#1A0A04', footerBg: '#0C0E11', footerFg: '#F3F4F6' },
  radius: { lg: '3px', xl: '4px', '2xl': '6px', '3xl': '8px' },
  shadow: { card: 'none', hover: '0 10px 28px -10px rgba(15,18,24,0.28)' },
  cardBorder: '1px solid rgb(var(--color-surface-200))',
  layout: { nav: 'bar', hero: 'band', card: 'spec', tiles: 'rounded', footer: 'dark', homeOrder: ['popular', 'categories', 'arrivals', 'features'] },
}

const bloom: ThemeDef = {
  key: 'bloom',
  name: 'Bloom',
  tagline: 'Warm, rounded, made for beauty',
  description: 'Blush surfaces, pill-shaped buttons, big soft corners and a split hero with a framed photo.',
  bestFor: ['Skincare', 'Makeup', 'Gifts'],
  categories: ['beauty'],
  tier: 'free',
  fonts: { display: 'jakarta', body: 'jakarta' },
  headingWeight: 700,
  headingTracking: '-0.03em',
  light: { s0: '#FFFFFF', s50: '#FFF6F8', s100: '#FDEDF1', s200: '#F5DAE1', s300: '#E4B9C5', ink: '#2B1A20', ink2: '#664651', inkMuted: '#94727E', brand: '#B5386B', footerBg: '#FFF6F8', footerFg: '#2B1A20' },
  dark:  { s0: '#1E1418', s50: '#150E11', s100: '#2A1C22', s200: '#3A2830', s300: '#573B46', ink: '#FBEFF2', ink2: '#CDAEB8', inkMuted: '#9A7C87', brand: '#E56A98', onBrand: '#2A0A16', footerBg: '#150E11', footerFg: '#FBEFF2' },
  radius: { lg: '0.875rem', xl: '1.125rem', '2xl': '1.5rem', '3xl': '2rem' },
  shadow: { card: '0 6px 24px -6px rgba(181,56,107,0.16)', hover: '0 14px 36px -10px rgba(181,56,107,0.30)' },
  cardBorder: null,
  layout: { nav: 'floating', hero: 'split', card: 'soft', tiles: 'circle', footer: 'light', homeOrder: ['popular', 'features', 'categories', 'arrivals'] },
  css: `
{s} :is(.btn-primary,.btn-secondary,.btn-outline){border-radius:9999px}
`,
}

const harvest: ThemeDef = {
  key: 'harvest',
  name: 'Harvest',
  tagline: 'Fresh, clear, easy to shop fast',
  description: 'Leaf-green accent, categories first, and compact cards with the price and the add button front and center.',
  bestFor: ['Grocery', 'Food & snacks', 'Daily needs'],
  categories: ['food'],
  tier: 'free',
  fonts: { display: 'manrope', body: 'manrope' },
  headingWeight: 800,
  headingTracking: '-0.025em',
  light: { s0: '#FFFFFF', s50: '#F7F8F2', s100: '#EEF1E6', s200: '#DFE4D2', s300: '#C3CBB0', ink: '#16200F', ink2: '#465239', inkMuted: '#738065', brand: '#2F7D35', footerBg: '#F7F8F2', footerFg: '#16200F' },
  dark:  { s0: '#161B12', s50: '#0F130C', s100: '#212A1B', s200: '#303B28', s300: '#47553C', ink: '#F1F5EA', ink2: '#B5C0A6', inkMuted: '#86937A', brand: '#6CC174', onBrand: '#0B1A0D', footerBg: '#0F130C', footerFg: '#F1F5EA' },
  radius: { lg: '0.375rem', xl: '0.625rem', '2xl': '0.875rem', '3xl': '1.25rem' },
  shadow: { card: '0 1px 2px rgba(22,32,15,0.06)', hover: '0 10px 22px -10px rgba(22,32,15,0.24)' },
  cardBorder: '1px solid rgb(var(--color-surface-200))',
  layout: { nav: 'bar', hero: 'band', card: 'market', tiles: 'rounded', footer: 'light', homeOrder: ['categories', 'popular', 'arrivals', 'features'] },
}

const mono: ThemeDef = {
  key: 'mono',
  name: 'Mono',
  tagline: 'Nothing but the products',
  description: 'Black, white and thin lines. A text-only opening, borderless product cards and a one-row footer.',
  bestFor: ['Minimal brands', 'Stationery', 'Single-product stores'],
  categories: ['minimal'],
  tier: 'free',
  fonts: { display: 'inter', body: 'inter' },
  headingWeight: 600,
  headingTracking: '-0.04em',
  light: { s0: '#FFFFFF', s50: '#FAFAFA', s100: '#F4F4F5', s200: '#E4E4E7', s300: '#C9C9CF', ink: '#09090B', ink2: '#52525B', inkMuted: '#85858E', brand: '#111111', footerBg: '#FFFFFF', footerFg: '#09090B' },
  dark:  { s0: '#0A0A0B', s50: '#050506', s100: '#161618', s200: '#26262A', s300: '#3F3F46', ink: '#FAFAFA', ink2: '#A1A1AA', inkMuted: '#71717A', brand: '#F4F4F5', onBrand: '#09090B', footerBg: '#0A0A0B', footerFg: '#FAFAFA' },
  radius: { lg: '0px', xl: '2px', '2xl': '2px', '3xl': '4px' },
  shadow: { card: 'none', hover: 'none' },
  cardBorder: null,
  layout: { nav: 'centered', hero: 'minimal', card: 'flat', tiles: 'square', footer: 'minimal', homeOrder: ['arrivals', 'categories'] },
}

const noir: ThemeDef = {
  key: 'noir',
  name: 'Noir',
  tagline: 'Dark, gilded, unhurried',
  description: 'Always dark, with a champagne-gold accent, a refined serif and square portrait cards. Made for pieces that deserve a spotlight.',
  bestFor: ['Jewellery', 'Watches', 'Perfume'],
  categories: ['luxury'],
  tier: 'premium',
  alwaysDark: true,
  fonts: { display: 'cormorant', body: 'inter' },
  headingWeight: 600,
  headingTracking: '0.005em',
  light: { s0: '#0E0E10', s50: '#08080A', s100: '#17171A', s200: '#26262B', s300: '#3B3B42', ink: '#F4EFE6', ink2: '#BDB7AA', inkMuted: '#8A857A', brand: '#C8A15A', onBrand: '#14110A', footerBg: '#08080A', footerFg: '#F4EFE6' },
  dark:  { s0: '#0E0E10', s50: '#08080A', s100: '#17171A', s200: '#26262B', s300: '#3B3B42', ink: '#F4EFE6', ink2: '#BDB7AA', inkMuted: '#8A857A', brand: '#C8A15A', onBrand: '#14110A', footerBg: '#08080A', footerFg: '#F4EFE6' },
  radius: { lg: '0px', xl: '0px', '2xl': '2px', '3xl': '2px' },
  shadow: { card: 'none', hover: '0 18px 40px -18px rgba(0,0,0,0.8)' },
  cardBorder: null,
  layout: { nav: 'centered', hero: 'immersive', card: 'portrait', tiles: 'square', footer: 'dark', homeOrder: ['popular', 'categories', 'arrivals', 'features'] },
  css: `
{s}{--hero-r:0px;--hero-r-sm:0px;--hero-overlap:0px;--hero-overlap-sm:0px}
{s} :is(h1,h2,h3){font-size-adjust:0.46}
`,
}

const pop: ThemeDef = {
  key: 'pop',
  name: 'Pop',
  tagline: 'Loud, playful, impossible to miss',
  description: 'Violet on butter yellow, thick outlines and hard offset shadows that press down when tapped. Fun for kids, gifts and youth brands.',
  bestFor: ['Toys', 'Gifts', 'Youth fashion'],
  categories: ['kids'],
  tier: 'free',
  fonts: { display: 'syne', body: 'outfit' },
  headingWeight: 800,
  headingTracking: '-0.02em',
  light: { s0: '#FFF8DC', s50: '#FFF0B8', s100: '#FFE98F', s200: '#E8D98F', s300: '#1D1740', ink: '#1D1740', ink2: '#463F6E', inkMuted: '#6E679A', brand: '#6B3FE8', footerBg: '#1D1740', footerFg: '#FFF8DC' },
  dark:  { s0: '#181230', s50: '#110C25', s100: '#241B47', s200: '#33295F', s300: '#8E80E0', ink: '#FFF3C2', ink2: '#CBC3EE', inkMuted: '#A399D6', brand: '#A58BFF', onBrand: '#120B2E', footerBg: '#110C25', footerFg: '#FFF3C2' },
  radius: { lg: '0.625rem', xl: '0.875rem', '2xl': '1.125rem', '3xl': '1.5rem' },
  shadow: { card: '4px 4px 0 0 rgb(var(--color-surface-300))', hover: '6px 6px 0 0 rgb(var(--color-surface-300))' },
  cardBorder: '2px solid rgb(var(--color-surface-300))',
  layout: { nav: 'bar', hero: 'split', card: 'pop', tiles: 'rounded', footer: 'dark', homeOrder: ['popular', 'features', 'categories', 'arrivals'] },
  css: `
{s} .card{background:#FFFFFF}
.dark {s} .card{background:rgb(var(--color-surface-100))}
{s} :is(.btn-primary,.btn-secondary,.btn-outline){border:2px solid rgb(var(--color-surface-300));box-shadow:3px 3px 0 0 rgb(var(--color-surface-300));font-weight:700}
{s} :is(.btn-primary,.btn-secondary,.btn-outline):hover{box-shadow:5px 5px 0 0 rgb(var(--color-surface-300));transform:translate(-1px,-1px)}
{s} :is(.btn-primary,.btn-secondary,.btn-outline):active{box-shadow:0 0 0 0 transparent;transform:translate(3px,3px)}
{s} .store-nav{border-bottom:2px solid rgb(var(--color-surface-300))}
`,
}

export const THEME_LIST: ThemeDef[] = [classic, bloom, harvest, mono, pop, atelier, volt, noir]

export const THEMES: Record<ThemeKey, ThemeDef> =
  Object.fromEntries(THEME_LIST.map(t => [t.key, t])) as Record<ThemeKey, ThemeDef>

export function isThemeKey(v: unknown): v is ThemeKey {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(THEMES, v)
}

/** Unknown / missing key → Classic, so a bad database value can never break a storefront. */
export function getTheme(key: unknown): ThemeDef {
  return isThemeKey(key) ? THEMES[key] : THEMES[DEFAULT_THEME_KEY]
}

export const CATEGORY_LABELS: Record<ThemeCategory, string> = {
  'all-round': 'All-round',
  fashion: 'Fashion',
  tech: 'Tech',
  beauty: 'Beauty',
  food: 'Food & grocery',
  minimal: 'Minimal',
  luxury: 'Luxury',
  kids: 'Kids & gifts',
}
