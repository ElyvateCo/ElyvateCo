// Single source for the jelly role names, hero subtitles and role colour themes.
//
// Each role carries a full brand palette (50–900 + glow), light/dark surface
// tints and hero colours. JellyHero writes these to the landing page root, so
// the whole page follows the jelly's current role and fades between roles.
export type HeroRole = {
  name: string
  subtitle: string
  brand: {
    '50': string
    '100': string
    '200': string
    '300': string
    '400': string
    '500': string
    '600': string
    '700': string
    '800': string
    '900': string
    glow: string
  }
  // [surface-0, surface-50] as "R G B" triples.
  surface: {
    light: [string, string]
    dark: [string, string]
  }
  hero: {
    light: { bg: string; fg: string }
    dark: { bg: string; fg: string }
  }
}

export const HERO_ROLES: HeroRole[] = [
  {
    // Shopkeeper — warm amber.
    name: 'Shopkeeper',
    subtitle: 'Add your products, set prices and manage orders from one simple dashboard — no coding, no headaches.',
    brand: {
      '50': '255 247 235',
      '100': '255 238 207',
      '200': '255 217 153',
      '300': '255 189 92',
      '400': '253 158 38',
      '500': '240 125 16',
      '600': '204 92 10',
      '700': '164 68 12',
      '800': '132 55 16',
      '900': '110 47 18',
      glow: 'rgb(240 125 16 / 0.28)',
    },
    surface: {
      light: ['255 251 246', '254 244 231'],
      dark: ['27 22 16', '20 16 11'],
    },
    hero: {
      light: { bg: 'rgb(255 226 180)', fg: 'rgb(104 45 12)' },
      dark: { bg: 'rgb(64 40 15)', fg: 'rgb(255 230 190)' },
    },
  },
  {
    // Rider — fresh green.
    name: 'Rider',
    subtitle: 'Riders get clear delivery tasks, customers track their orders, and you stay in control of every shipment from one dashboard.',
    brand: {
      '50': '238 252 243',
      '100': '216 247 227',
      '200': '178 238 201',
      '300': '122 222 164',
      '400': '61 197 122',
      '500': '26 168 92',
      '600': '16 138 73',
      '700': '15 110 62',
      '800': '17 89 53',
      '900': '18 74 46',
      glow: 'rgb(26 168 92 / 0.28)',
    },
    surface: {
      light: ['248 254 250', '238 251 243'],
      dark: ['17 26 21', '12 20 16'],
    },
    hero: {
      light: { bg: 'rgb(190 240 210)', fg: 'rgb(13 74 40)' },
      dark: { bg: 'rgb(18 56 38)', fg: 'rgb(208 248 224)' },
    },
  },
  {
    // Cashier — royal violet.
    name: 'Cashier',
    subtitle: 'Take payments the local way — Cash on Delivery, bKash and Nagad — and see every transaction in one place.',
    brand: {
      '50': '246 242 255',
      '100': '236 228 255',
      '200': '216 200 255',
      '300': '184 156 255',
      '400': '148 106 252',
      '500': '118 72 240',
      '600': '95 46 210',
      '700': '78 35 170',
      '800': '66 31 137',
      '900': '56 29 112',
      glow: 'rgb(118 72 240 / 0.28)',
    },
    surface: {
      light: ['251 249 255', '243 238 255'],
      dark: ['22 19 30', '16 13 23'],
    },
    hero: {
      light: { bg: 'rgb(222 207 255)', fg: 'rgb(48 22 100)' },
      dark: { bg: 'rgb(44 30 82)', fg: 'rgb(232 220 255)' },
    },
  },
  {
    // Marketer — bold red.
    name: 'Marketer',
    subtitle: 'Share your store link, run offers and bring customers from Facebook into a real checkout — all from one dashboard.',
    brand: {
      '50': '255 241 240',
      '100': '255 226 224',
      '200': '255 198 194',
      '300': '255 153 146',
      '400': '255 102 92',
      '500': '239 68 61',
      '600': '214 42 42',
      '700': '176 32 38',
      '800': '143 30 41',
      '900': '117 30 42',
      glow: 'rgb(239 68 61 / 0.28)',
    },
    surface: {
      light: ['255 249 248', '254 240 238'],
      dark: ['27 19 19', '20 13 13'],
    },
    hero: {
      light: { bg: 'rgb(255 214 210)', fg: 'rgb(112 22 26)' },
      dark: { bg: 'rgb(74 24 26)', fg: 'rgb(255 220 216)' },
    },
  },
  {
    // Just Jelly — calm blue (default, "normal" state).
    name: 'Just Jelly',
    subtitle: 'Turn your Facebook page into a real online store. Add your products, take orders and manage everything from one simple dashboard — no coding, no headaches.',
    brand: {
      '50': '238 244 255',
      '100': '218 231 255',
      '200': '184 208 255',
      '300': '137 178 255',
      '400': '89 144 255',
      '500': '49 114 245',
      '600': '30 88 216',
      '700': '25 69 171',
      '800': '24 56 137',
      '900': '26 48 111',
      glow: 'rgb(49 114 245 / 0.28)',
    },
    surface: {
      light: ['248 250 255', '238 243 254'],
      dark: ['17 21 30', '12 15 22'],
    },
    hero: {
      light: { bg: 'rgb(213 227 255)', fg: 'rgb(20 44 102)' },
      dark: { bg: 'rgb(22 38 74)', fg: 'rgb(214 228 255)' },
    },
  },
]

export const DEFAULT_HERO_ROLE = 4

// One brand stop of a role as 0–1 RGB channels (for canvas / WebGL colours).
export function heroRoleRgb(
  role: HeroRole,
  stop: '300' | '500' | '600',
): [number, number, number] {
  const raw = role.brand[stop].trim().split(/\s+/).map(Number)
  if (raw.length === 3 && raw.every((n) => Number.isFinite(n))) {
    return [raw[0] / 255, raw[1] / 255, raw[2] / 255]
  }
  return [0, 0, 0]
}

// CSS custom properties that theme the landing page for one role.
export function heroRoleVars(role: HeroRole): Record<string, string> {
  return {
    '--color-brand-50': role.brand['50'],
    '--color-brand-100': role.brand['100'],
    '--color-brand-200': role.brand['200'],
    '--color-brand-300': role.brand['300'],
    '--color-brand-400': role.brand['400'],
    '--color-brand-500': role.brand['500'],
    '--color-brand-600': role.brand['600'],
    '--color-brand-700': role.brand['700'],
    '--color-brand-800': role.brand['800'],
    '--color-brand-900': role.brand['900'],
    '--color-brand-glow': role.brand.glow,
    '--hero-surface-0-light': role.surface.light[0],
    '--hero-surface-50-light': role.surface.light[1],
    '--hero-surface-0-dark': role.surface.dark[0],
    '--hero-surface-50-dark': role.surface.dark[1],
    '--hero-role-bg-light': role.hero.light.bg,
    '--hero-role-fg-light': role.hero.light.fg,
    '--hero-role-bg-dark': role.hero.dark.bg,
    '--hero-role-fg-dark': role.hero.dark.fg,
  }
}

export const DEFAULT_HERO_ROLE_VARS = heroRoleVars(HERO_ROLES[DEFAULT_HERO_ROLE])
