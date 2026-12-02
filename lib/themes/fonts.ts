// Fonts used by the theme library.
//
// These used to be loaded with next/font/google, which downloads every family
// during `next build`. That loader crashes intermittently:
//
//   TypeError: Cannot read properties of null (reading '1')
//     at @next/font/dist/google/loader.js:112
//
// Line 112 is `/\\.(woff|woff2|eot|ttf|otf)$/.exec(url)[1]`. Google sometimes
// answers a font request with a `/l/font?kit=…` URL that has no file
// extension, so the regex returns null and the whole build fails. It hits a
// different family on each run, so retrying a Vercel deploy is a coin flip.
//
// The families are now loaded by a single stylesheet <link> in app/layout.tsx
// (see GOOGLE_FONTS_HREF) and mapped to the same --tf-* CSS variables in
// app/globals.css. lib/themes/css.ts reads those variables, so nothing else
// changed: same fonts, same weights, same fallback stacks, same variable names.
//
// CSP already allows this: middleware.ts sets
//   style-src 'self' 'unsafe-inline' https://fonts.googleapis.com
//   font-src  'self' data: https:
export const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2' +
  '?family=Cormorant+Garamond:wght@500;600;700' +
  '&family=DM+Sans:wght@400;500;600;700' +
  '&family=Fraunces:wght@400;500;600;700' +
  '&family=Inter:wght@400;500;600;700' +
  '&family=Manrope:wght@400;500;600;700;800' +
  '&family=Outfit:wght@400;500;600;700' +
  '&family=Plus+Jakarta+Sans:wght@400;500;600;700;800' +
  '&family=Space+Grotesk:wght@400;500;600;700' +
  '&family=Syne:wght@500;600;700;800' +
  '&display=swap'

// The --tf-* variables are declared in app/globals.css now, so the storefront
// wrapper no longer needs generated font class names. Kept exported so
// app/(store)/layout.tsx does not have to change.
export const THEME_FONT_CLASSES = ''
