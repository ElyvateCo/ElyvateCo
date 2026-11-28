// Sanity checks for the theme library. Run with:  npm run themes:check
// Fails (exit 1) if a theme is unreadable, malformed, or would break the storefront.
import { THEME_LIST, THEMES, isThemeKey, getTheme } from '../lib/themes/registry'
import { buildThemeCss, THEME_FONT_VAR } from '../lib/themes/css'
import { contrast } from '../lib/themes/color'

let failures = 0
const fail = (m: string) => { failures++; console.error('  ✗ ' + m) }
const hex = /^#[0-9a-fA-F]{6}$/

console.log(`Checking ${THEME_LIST.length} themes…\n`)
const keys = new Set<string>()

for (const t of THEME_LIST) {
  console.log(t.name)
  if (keys.has(t.key)) fail('duplicate key ' + t.key)
  keys.add(t.key)
  if (!isThemeKey(t.key) || THEMES[t.key] !== t) fail('registry lookup broken')

  for (const mode of ['light', 'dark'] as const) {
    const p = t[mode]
    for (const [k, v] of Object.entries(p)) if (typeof v === 'string' && !hex.test(v)) fail(`${mode}.${k} is not #RRGGBB: ${v}`)
    const checks: [string, number, number][] = [
      ['ink on page',         contrast(p.ink, p.s0),        7],
      ['ink on card (s100)',  contrast(p.ink, p.s100),      7],
      ['secondary on page',   contrast(p.ink2, p.s0),       4.5],
      ['muted on page',       contrast(p.inkMuted, p.s0),   3],
      ['text on accent',      contrast(p.onBrand ?? '#FFFFFF', p.brand), 4.5],
      ['accent as text/page', contrast(p.brand, p.s0),      3],
      ['footer text',         contrast(p.footerFg ?? p.ink, p.footerBg ?? p.s50), 4.5],
    ]
    for (const [name, got, need] of checks) {
      if (got < need) {
        const msg = `${mode}: ${name} contrast ${got.toFixed(2)} < ${need}`
        // Classic must stay exactly as it always was, so its pre-existing values only warn.
        if (t.identity) console.warn('  ! (kept as-is) ' + msg)
        else fail(msg)
      }
    }
  }

  for (const f of [t.fonts.display, t.fonts.body]) {
    if (!(f in THEME_FONT_VAR)) fail('unknown font ' + f)
    if (!t.identity && f === 'dmSans') fail('only the identity theme may use dmSans (its variable would reference itself)')
  }
  if (t.layout.homeOrder.length === 0) fail('homeOrder is empty')
  if (new Set(t.layout.homeOrder).size !== t.layout.homeOrder.length) fail('homeOrder has duplicates')

  const css = buildThemeCss(t, { accentFromTheme: true, customFont: false })
  if (t.identity && css !== '') fail('identity theme must emit no CSS')
  if (!t.identity) {
    if (!css.includes(`[data-store-theme="${t.key}"]`)) fail('CSS is not scoped to the theme')
    // every rule must be scoped (start with the scope or ".dark <scope>")
    for (const line of css.split('\n')) {
      if (line && !line.startsWith(`[data-store-theme="${t.key}"]`) && !line.startsWith(`.dark [data-store-theme="${t.key}"]`) && !line.startsWith('.dark [data-store-theme')) {
        fail('unscoped CSS line: ' + line.slice(0, 60))
      }
    }
    if (/[<>]|@import|url\(|expression\(/i.test(css)) fail('CSS contains something unsafe')
    const keep = buildThemeCss(t, { accentFromTheme: false, customFont: false })
    if (/--color-brand-/.test(keep)) fail('"keep my color" must not set brand colors')
    const own = buildThemeCss(t, { accentFromTheme: true, customFont: true })
    if (/--font-body/.test(own)) fail('a merchant custom font must win over theme fonts')
  }
}

if (getTheme('nope').key !== 'classic') fail('unknown key must fall back to classic')
if (getTheme(undefined).key !== 'classic') fail('missing key must fall back to classic')
if (getTheme('__proto__').key !== 'classic') fail('prototype keys must fall back to classic')

console.log(failures ? `\n${failures} problem(s) found.` : '\nAll theme checks passed.')
process.exit(failures ? 1 : 0)
