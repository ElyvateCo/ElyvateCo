import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/lib/authContext'
import { getStoreAppearance } from '@/lib/storeTheme'
import { THEME_PRESETS, DEFAULT_THEME_PRESET, isThemePresetKey, isValidHex, generateColorScale } from '@/lib/themePresets'
import { DARK_MODE_INIT_SCRIPT } from '@/lib/useDarkMode'
import { GOOGLE_FONTS_HREF } from '@/lib/themes/fonts'
import { PLATFORM_URL } from '@/lib/platformHost'
import GlobalErrorListener from '@/components/GlobalErrorListener'
import AnalyticsBeacon from '@/components/AnalyticsBeacon'
import ClickSoundListener from '@/components/ClickSoundListener'

// One clean sans font for everything (headings and body), plus the eight
// fonts the theme library offers — all fetched as one Google Fonts stylesheet
// instead of through next/font. next/font/google downloads every family at
// build time and its loader crashes when Google returns an extension-less
// font URL, which failed Vercel builds intermittently. The families and
// weights are unchanged, and app/globals.css maps them to the --font-body and
// --tf-* variables that the rest of the app already reads.
// Bangla letters use the phone's / computer's own Bangla font automatically.

// metadataBase makes every relative URL in a page's metadata absolute, which
// Open Graph and Twitter need. The favicon and the 1200×630 share card come
// from the app/icon.png, app/apple-icon.png and app/opengraph-image.png files,
// so nothing here has to point at them.
export const metadata: Metadata = {
  metadataBase: new URL(PLATFORM_URL),
  title: 'Elyvate — Build your online store in minutes',
  description: 'Open your online store in minutes. Sell with Cash on Delivery, bKash and Nagad. Built for sellers in Bangladesh.',
  applicationName: 'Elyvate',
  openGraph: {
    type: 'website',
    siteName: 'Elyvate',
    title: 'Elyvate — Build your online store in minutes',
    description: 'Open your online store in minutes. Sell with Cash on Delivery, bKash and Nagad. Built for sellers in Bangladesh.',
    url: PLATFORM_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Elyvate — Build your online store in minutes',
    description: 'Open your online store in minutes. Sell with Cash on Delivery, bKash and Nagad.',
  },
}

// CRITICAL: without this, mobile browsers default to a ~980px desktop
// viewport and scale the entire page down to fit — which is what was
// causing every card and bar to look "cut off" on the right edge.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

// Without this, Next.js can cache the custom-font/theme lookup indefinitely
// since this layout wraps every route in the app — meaning a change in the
// admin panel might never show up on the live site without a full redeploy.
export const dynamic = 'force-dynamic'

// Figures out the right @font-face `format()` hint from the file extension.
// Browsers don't strictly require this to be correct to load the font, but
// getting it right avoids client-specific quirks.
function fontFormat(url: string): string {
  const ext = url.split('.').pop()?.toLowerCase().split('?')[0]
  switch (ext) {
    case 'woff2': return 'woff2'
    case 'woff':  return 'woff'
    case 'otf':   return 'opentype'
    case 'ttf':   return 'truetype'
    default:      return 'woff2'
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Resolved once per request and shared with app/(store)/layout.tsx.
  // The theme's own colors/fonts/shapes are applied on the storefront wrapper
  // there; this layout only handles what applies to every page: the merchant's
  // own accent color (when they chose one) and their custom font.
  const { customFontUrl, themePreset, customThemeHex } = await getStoreAppearance()

  // Build the CSS variable overrides for <html>. Inline style has higher
  // specificity than any class-based rule, so this reliably wins over the
  // :root defaults in globals.css (font) and the Tailwind font classes,
  // without needing to touch any component that uses bg-brand-*/font-body/etc.
  const htmlStyle: Record<string, string> = {}
  if (customFontUrl) {
    htmlStyle['--font-body']    = "'ElyvateCustomFont'"
    htmlStyle['--font-display'] = "'ElyvateCustomFont'"
  }

  // Either a built-in preset, or a fully custom color the admin picked —
  // the custom scale is generated on the fly from that one hex value.
  // themePreset === 'theme' means "use the theme's own palette" — nothing to
  // set here, the storefront wrapper supplies it.
  const colorVars =
    themePreset === 'custom' && isValidHex(customThemeHex)
      ? generateColorScale(customThemeHex)
      : isThemePresetKey(themePreset) && themePreset !== DEFAULT_THEME_PRESET
        ? THEME_PRESETS[themePreset].vars
        : null

  if (colorVars) {
    for (const [weight, value] of Object.entries(colorVars)) {
      htmlStyle[`--color-brand-${weight}`] = value
    }
  }

  return (
    <html
      lang="en"
      suppressHydrationWarning
      style={Object.keys(htmlStyle).length ? (htmlStyle as React.CSSProperties) : undefined}
    >
      <body className="font-body text-ink-primary antialiased">
        {/* Fonts. Deliberately NOT in a manual <head>: Next.js already
            generates one from the metadata export and silently drops a second,
            which would leave the stylesheet unloaded. App Router hoists these
            link tags; even unhoisted, browsers apply a stylesheet link wherever
            it appears in the document. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
        <GlobalErrorListener />
        {/* Soft click sound on every button press across the site. */}
        <ClickSoundListener />
        {/* One anonymous page view per page change — counts pages in
            /rafiixr → Analytics. No cookies. */}
        <AnalyticsBeacon />
        {/* Runs before React hydrates, so the correct theme (light/dark)
            applies on the very first paint — without this, the page would
            flash light-then-dark (or vice versa) as soon as JS loads. */}
        <script dangerouslySetInnerHTML={{ __html: DARK_MODE_INIT_SCRIPT }} />
        {customFontUrl && (
          // NOTE: intentionally NOT wrapped in a manual <head> tag — Next.js
          // App Router already generates its own <head> from the metadata
          // export above, and a second manually-rendered <head> conflicts
          // with it and gets silently dropped. A <style> tag works fine
          // placed in <body> instead; CSS rules apply regardless of where
          // in the document the <style> tag physically sits.
          <style dangerouslySetInnerHTML={{ __html: `
            @font-face {
              font-family: 'ElyvateCustomFont';
              src: url('${customFontUrl}') format('${fontFormat(customFontUrl)}');
              font-display: swap;
            }
          ` }} />
        )}
        <AuthProvider>
          <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
