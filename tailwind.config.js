/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          // Values come from CSS variables (defined in globals.css, and
          // overridable per-site in app/layout.tsx) rather than fixed hex —
          // this is what lets the whole site's accent color be changed from
          // the admin panel without touching any component. The
          // rgb(var(...) / <alpha-value>) wrapper (Tailwind's documented
          // pattern for this) is required so opacity modifiers like
          // bg-brand-600/40 keep working — a plain var(--x) hex string
          // would silently break those.
          50:  'rgb(var(--color-brand-50) / <alpha-value>)',
          100: 'rgb(var(--color-brand-100) / <alpha-value>)',
          200: 'rgb(var(--color-brand-200) / <alpha-value>)',
          300: 'rgb(var(--color-brand-300) / <alpha-value>)',
          400: 'rgb(var(--color-brand-400) / <alpha-value>)',
          500: 'rgb(var(--color-brand-500) / <alpha-value>)',
          600: 'rgb(var(--color-brand-600) / <alpha-value>)',
          700: 'rgb(var(--color-brand-700) / <alpha-value>)',
          800: 'rgb(var(--color-brand-800) / <alpha-value>)',
          900: 'rgb(var(--color-brand-900) / <alpha-value>)',
        },
        // Same CSS-variable pattern extended to the neutral palette — this
        // is what makes dark mode possible without editing every component:
        // surface-0 is the "card/page background" (previously plain white),
        // 50–300 go from near-white to light-gray in light mode and invert
        // to near-black/dark-gray in dark mode (see .dark block in globals.css).
        surface: {
          0:   'rgb(var(--color-surface-0) / <alpha-value>)',
          50:  'rgb(var(--color-surface-50) / <alpha-value>)',
          100: 'rgb(var(--color-surface-100) / <alpha-value>)',
          200: 'rgb(var(--color-surface-200) / <alpha-value>)',
          300: 'rgb(var(--color-surface-300) / <alpha-value>)',
        },
        ink: {
          primary:   'rgb(var(--color-ink-primary) / <alpha-value>)',
          secondary: 'rgb(var(--color-ink-secondary) / <alpha-value>)',
          muted:     'rgb(var(--color-ink-muted) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        body:    ['var(--font-body)', 'sans-serif'],
      },
      // "Semibold" becomes a true bold across the whole platform
      fontWeight: { semibold: '700' },
      // Tight, even tracking on large type is most of what makes a headline
      // look designed rather than default-sized.
      letterSpacing: {
        display: '-0.03em',
        tight:   '-0.02em',
        snug:    '-0.011em',
      },
      // Corner radius and shadows are theme tokens too (lib/themes). Each one
      // falls back to a platform default tuned for a tighter, more precise
      // feel than the old 16/24px scale — 14px controls, 18px cards — so
      // anywhere a theme is NOT active (admin panel, login, platform site)
      // picks up the new geometry while themed storefronts keep their own.
      borderRadius: {
        lg:   'var(--r-lg, 0.625rem)',
        xl:   'var(--r-xl, 0.75rem)',
        '2xl': 'var(--r-2xl, 0.875rem)',
        '3xl': 'var(--r-3xl, 1.125rem)',
        '4xl': '2rem',
      },
      boxShadow: {
        // Legacy names kept so existing `shadow-card` / `shadow-hover` usages
        // stay valid; they now resolve to the shared soft/lift tokens.
        card:  'var(--shadow-card, var(--shadow-soft))',
        hover: 'var(--shadow-hover, var(--shadow-lift))',
        xs:    'var(--shadow-xs)',
        soft:  'var(--shadow-soft)',
        lift:  'var(--shadow-lift)',
        glow:  '0 0 40px 0 var(--color-brand-glow)',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      // Slow bob for the mascot on loading and 404 screens.
      keyframes: {
        floaty: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        floaty: 'floaty 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
