import type { ThemeDef, ModePalette, CardVariant } from '@/lib/themes/types'
import { THEME_FONT_VAR } from '@/lib/themes/css'

// A miniature storefront drawn from a theme's own tokens, used as the thumbnail
// in the Theme Library. It is plain divs with inline colors (no Tailwind theme
// variables), so it looks right anywhere — and it is cheap: the library shows
// 8 of these at once, where 8 live iframes would be slow.

function miniRadius(v: string): string {
  const px = v.endsWith('rem') ? parseFloat(v) * 16 : parseFloat(v)
  return `${Math.min(14, Math.round((Number.isFinite(px) ? px : 0) * 0.42))}px`
}

function Line({ w, h = 3, color, o = 1, r = 2 }: { w: string; h?: number; color: string; o?: number; r?: number | string }) {
  return <div style={{ width: w, height: h, background: color, opacity: o, borderRadius: r }} />
}

function Tile({ v, p, theme }: { v: CardVariant; p: ModePalette; theme: ThemeDef }) {
  const rad = miniRadius(theme.radius['3xl'])
  const sm = miniRadius(theme.radius.xl)
  const img = (extra: React.CSSProperties = {}) => <div style={{ background: p.s100, flex: 1, ...extra }} />

  if (v === 'portrait') return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
      {img()}
      <Line w="80%" color={p.ink} o={0.8} /><Line w="40%" color={p.ink2} o={0.6} />
    </div>
  )
  if (v === 'flat') return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
      {img()}
      <div style={{ borderTop: `1px solid ${p.s200}`, paddingTop: 3, display: 'flex', justifyContent: 'space-between' }}>
        <Line w="45%" color={p.ink} o={0.8} /><Line w="22%" color={p.ink2} o={0.6} />
      </div>
    </div>
  )
  const box: React.CSSProperties = { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: p.s0, borderRadius: rad }
  if (v === 'spec') return (
    <div style={{ ...box, border: `1px solid ${p.s200}` }}>
      {img()}
      <div style={{ padding: 4, display: 'flex', flexDirection: 'column', gap: 3, borderTop: `1px solid ${p.s200}` }}>
        <Line w="75%" color={p.ink} o={0.8} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Line w="30%" color={p.ink} o={0.9} h={4} />
          <div style={{ width: 14, height: 7, border: `1px solid ${p.ink}`, borderRadius: sm }} />
        </div>
      </div>
    </div>
  )
  if (v === 'market') return (
    <div style={{ ...box, border: `1px solid ${p.s200}` }}>
      {img()}
      <div style={{ padding: 4, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Line w="70%" color={p.ink} o={0.8} />
        <Line w="35%" color={p.brand} h={4} />
        <div style={{ height: 7, background: p.brand, borderRadius: sm }} />
      </div>
    </div>
  )
  if (v === 'pop') return (
    <div style={{ ...box, border: `1.5px solid ${p.s300}`, boxShadow: `2px 2px 0 ${p.s300}` }}>
      {img({ background: p.s50, borderBottom: `1.5px solid ${p.s300}` })}
      <div style={{ padding: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Line w="40%" color={p.ink} h={4} />
        <div style={{ width: 9, height: 9, background: p.brand, border: `1px solid ${p.s300}`, borderRadius: sm }} />
      </div>
    </div>
  )
  // soft
  return (
    <div style={{ ...box, boxShadow: '0 1px 5px rgba(0,0,0,0.16)' }}>
      {img()}
      <div style={{ padding: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: '60%' }}>
          <Line w="100%" color={p.ink} o={0.8} /><Line w="55%" color={p.ink2} o={0.6} />
        </div>
        <div style={{ width: 9, height: 9, background: p.brand, borderRadius: sm }} />
      </div>
    </div>
  )
}

export default function ThemeSwatch({ theme, mode = 'light' }: { theme: ThemeDef; mode?: 'light' | 'dark' }) {
  const p = mode === 'dark' ? theme.dark : theme.light
  const L = theme.layout
  const rad = miniRadius(theme.radius['3xl'])
  const pill = theme.key === 'bloom' ? 99 : miniRadius(theme.radius['2xl'])
  const heroDark = `linear-gradient(155deg, ${p.brand}, ${p.s50 === p.s0 ? p.ink : p.ink})`
  const frame: React.CSSProperties = theme.cardBorder
    ? { border: `1.5px solid ${theme.key === 'pop' ? p.s300 : p.s200}`, boxShadow: theme.key === 'pop' ? `2px 2px 0 ${p.s300}` : 'none' }
    : {}

  const cta = (bg = p.brand) => <div style={{ width: 22, height: 7, background: bg, borderRadius: pill }} />

  // ── navbar ──
  const logo = <Line w="14%" h={5} color={L.nav === 'floating' && L.hero === 'immersive' ? '#fff' : p.ink} />
  const dots = <div style={{ display: 'flex', gap: 3 }}>{[0, 1, 2].map(i => <div key={i} style={{ width: 5, height: 5, borderRadius: 9, background: L.nav === 'floating' && L.hero === 'immersive' ? '#fff' : p.ink2, opacity: 0.7 }} />)}</div>
  const navLinks = <div style={{ display: 'flex', gap: 4 }}>{[0, 1, 2].map(i => <Line key={i} w="14px" color={p.ink2} o={0.5} />)}</div>
  const solidNav = L.nav !== 'floating'
  const nav = (
    <div style={{
      height: '11%', minHeight: 14, padding: '0 6%', display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', position: solidNav ? 'relative' : 'absolute', top: 0, left: 0, right: 0, zIndex: 2,
      background: solidNav ? p.s0 : 'transparent',
      borderBottom: solidNav ? `${theme.key === 'pop' ? 1.5 : 1}px solid ${theme.key === 'pop' ? p.s300 : p.s200}` : 'none',
    }}>
      {L.nav === 'centered'
        ? <><div style={{ width: '30%' }}>{navLinks}</div>{logo}<div style={{ width: '30%', display: 'flex', justifyContent: 'flex-end' }}>{dots}</div></>
        : L.nav === 'bar'
        ? <><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{logo}{navLinks}</div>{dots}</>
        : <>{logo}{navLinks}{dots}</>}
    </div>
  )

  // ── hero ──
  let hero: React.ReactNode
  if (L.hero === 'immersive') {
    hero = (
      <div style={{ height: '50%', background: heroDark, borderRadius: `0 0 ${rad} ${rad}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, paddingTop: 8 }}>
        <Line w="46%" h={5} color="#fff" /><Line w="30%" color="#fff" o={0.6} />
        <div style={{ width: 24, height: 7, background: '#fff', borderRadius: 9, marginTop: 3 }} />
      </div>
    )
  } else if (L.hero === 'split') {
    hero = (
      <div style={{ height: '50%', padding: '5% 6%', display: 'flex', gap: '6%', alignItems: 'center', background: p.s50 }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Line w="90%" h={5} color={p.ink} /><Line w="60%" h={5} color={p.ink} /><Line w="75%" color={p.ink2} o={0.6} />{cta()}
        </div>
        <div style={{ flex: 0.9, alignSelf: 'stretch', background: `linear-gradient(150deg, ${p.brand}, ${p.s200})`, borderRadius: rad, ...frame }} />
      </div>
    )
  } else if (L.hero === 'editorial') {
    hero = (
      <div style={{ height: '50%', display: 'flex' }}>
        <div style={{ flex: 5, padding: '0 6%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
          <div style={{ width: 10, height: 1, background: p.ink }} />
          <Line w="95%" h={5} color={p.ink} /><Line w="55%" h={5} color={p.ink} /><Line w="40%" color={p.ink} o={0.7} h={2} />
        </div>
        <div style={{ flex: 7, background: `linear-gradient(160deg, ${p.s200}, ${p.brand})` }} />
      </div>
    )
  } else if (L.hero === 'minimal') {
    hero = (
      <div style={{ height: '50%', padding: '7% 6% 0', display: 'flex', flexDirection: 'column', gap: 5 }}>
        <Line w="70%" h={7} color={p.ink} /><Line w="48%" h={7} color={p.ink} />
        <div style={{ borderTop: `1px solid ${p.s200}`, marginTop: 4, paddingTop: 4, display: 'flex', justifyContent: 'space-between' }}>
          <Line w="30%" color={p.ink2} o={0.6} />{cta(p.brand)}
        </div>
      </div>
    )
  } else {
    hero = (
      <div style={{ height: '50%', padding: '4% 6% 0' }}>
        <div style={{ height: '100%', background: `linear-gradient(100deg, ${p.brand}, ${p.ink})`, borderRadius: rad, padding: '0 8%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
          <Line w="42%" h={5} color="#fff" /><Line w="30%" color="#fff" o={0.6} />
          <div style={{ width: 22, height: 7, background: '#fff', borderRadius: pill }} />
        </div>
      </div>
    )
  }

  return (
    <div style={{ position: 'relative', isolation: 'isolate', width: '100%', height: '100%', background: p.s0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }} aria-hidden="true">
      {nav}
      {hero}
      <div style={{ flex: 1, display: 'flex', gap: '4%', padding: '4% 6% 5%', minHeight: 0 }}>
        {[0, 1, 2].map(i => <Tile key={i} v={L.card} p={p} theme={theme} />)}
      </div>
    </div>
  )
}

/** "Aa" in the theme's real display font — the fastest way to see a typeface. */
export function FontSpecimen({ theme, className = '' }: { theme: ThemeDef; className?: string }) {
  const v = THEME_FONT_VAR[theme.fonts.display] ?? '--font-body'
  const serif = theme.fonts.display === 'fraunces' || theme.fonts.display === 'cormorant'
  return (
    <span
      className={className}
      style={{ fontFamily: `var(${v}), ${serif ? 'Georgia, serif' : 'ui-sans-serif, system-ui, sans-serif'}`, fontWeight: theme.headingWeight, letterSpacing: theme.headingTracking }}
      aria-hidden="true"
    >
      Aa
    </span>
  )
}
