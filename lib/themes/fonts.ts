// Fonts used by the theme library, loaded with next/font (self-hosted at build
// time — nothing is fetched from Google at runtime, which also keeps the CSP happy).
//
// `preload: false` matters: all these @font-face rules are declared, but the
// browser only downloads a font file when text on the page actually uses it —
// so a Classic store never downloads Fraunces, and a Mono store never downloads Syne.
//
// DM Sans (Classic) is loaded in app/layout.tsx under the name --font-body.
import { Fraunces, Manrope, Space_Grotesk, Inter, Plus_Jakarta_Sans, Cormorant_Garamond, Syne, Outfit } from 'next/font/google'

const common = { subsets: ['latin' as const], display: 'swap' as const, preload: false }

const fraunces     = Fraunces({ ...common, variable: '--tf-fraunces', weight: ['400', '500', '600', '700'] })
const manrope      = Manrope({ ...common, variable: '--tf-manrope', weight: ['400', '500', '600', '700', '800'] })
const spaceGrotesk = Space_Grotesk({ ...common, variable: '--tf-space-grotesk', weight: ['400', '500', '600', '700'] })
const inter        = Inter({ ...common, variable: '--tf-inter', weight: ['400', '500', '600', '700'] })
const jakarta      = Plus_Jakarta_Sans({ ...common, variable: '--tf-jakarta', weight: ['400', '500', '600', '700', '800'] })
const cormorant    = Cormorant_Garamond({ ...common, variable: '--tf-cormorant', weight: ['500', '600', '700'] })
const syne         = Syne({ ...common, variable: '--tf-syne', weight: ['500', '600', '700', '800'] })
const outfit       = Outfit({ ...common, variable: '--tf-outfit', weight: ['400', '500', '600', '700'] })

/** Put this on the storefront wrapper so every --tf-* variable is defined inside it. */
export const THEME_FONT_CLASSES = [
  fraunces, manrope, spaceGrotesk, inter, jakarta, cormorant, syne, outfit,
].map(f => f.variable).join(' ')
