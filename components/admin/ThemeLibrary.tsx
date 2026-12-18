'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Palette, Lock, Check, Eye, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import { THEME_LIST, THEMES, CATEGORY_LABELS, getTheme } from '@/lib/themes/registry'
import type { ThemeCategory, ThemeDef } from '@/lib/themes/types'
import { THEME_PRESETS, isValidHex } from '@/lib/themePresets'
import ThemeSwatch, { FontSpecimen } from './ThemeSwatch'
import ThemePreviewDialog, { type AccentChoice } from './ThemePreviewDialog'

type State = {
  current: string
  accent: AccentChoice
  ownColorAvailable: boolean
  ownColorHex: string | null
  ownColorPreset: string
  premiumUnlocked: boolean
  premiumMinPlan: 'free' | 'pro' | 'business'
  migrated: boolean
}

const PLAN_NAME = { free: 'Free', pro: 'Pro', business: 'Business' } as const

function ownHex(s: State): string | null {
  if (!s.ownColorAvailable) return null
  if (s.ownColorPreset === 'custom') {
    const h = s.ownColorHex ?? ''
    return isValidHex(h) ? (h.startsWith('#') ? h : `#${h}`) : null
  }
  return (THEME_PRESETS as Record<string, { hex: string }>)[s.ownColorPreset]?.hex ?? null
}

export default function ThemeLibrary() {
  const [state, setState] = useState<State | null>(null)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState<'all' | ThemeCategory>('all')
  const [previewKey, setPreviewKey] = useState<string | null>(null)
  const [accent, setAccent] = useState<AccentChoice>('theme')
  const [applying, setApplying] = useState<string | null>(null)

  useEffect(() => {
    // A leftover preview cookie must never outlive the preview.
    document.cookie = 'elyvate_theme_preview=; path=/; max-age=0'
    fetch('/api/admin/themes')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then((d: State) => { setState(d); setAccent(d.accent) })
      .catch(() => setFailed(true))
  }, [])

  const categories = useMemo(() => {
    const seen = new Set<ThemeCategory>()
    THEME_LIST.forEach(t => t.categories.forEach(c => seen.add(c)))
    return Array.from(seen)
  }, [])

  const shown = useMemo(
    () => THEME_LIST.filter(t => filter === 'all' || t.categories.includes(filter)),
    [filter],
  )

  const isLocked = useCallback(
    (t: ThemeDef) => t.tier === 'premium' && !!state && !state.premiumUnlocked,
    [state],
  )

  async function apply(t: ThemeDef, how: AccentChoice) {
    if (!state || applying) return
    setApplying(t.key)
    try {
      const res = await fetch('/api/admin/themes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeStyle: t.key, accent: how }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(data.error || 'Could not change the theme'); return }
      setState(s => s && { ...s, current: data.current, accent: data.accent })
      setAccent(data.accent)
      setPreviewKey(null)
      toast.success(`${t.name} is now live on your store`)
    } catch {
      toast.error('Network problem — please try again')
    } finally {
      setApplying(null)
    }
  }

  function openPreview(t: ThemeDef) {
    if (state) setAccent(t.key === 'classic' ? state.accent : (state.ownColorAvailable && state.accent === 'keep' ? 'keep' : 'theme'))
    setPreviewKey(t.key)
  }

  if (failed) {
    return <p className="text-sm text-red-600">Could not load your themes. Refresh the page to try again.</p>
  }

  const active = state ? getTheme(state.current) : null
  const previewTheme = previewKey ? THEMES[previewKey as keyof typeof THEMES] ?? null : null
  const color = state ? ownHex(state) : null

  return (
    <div className="max-w-6xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-ink-primary flex items-center gap-2"><Palette size={22} /> Themes</h1>
        <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
          Choose how your store looks. Each theme changes the layout, fonts, shapes and colors together.
          Preview any of them on your own products before you switch — your products and settings are never touched.
        </p>
      </div>

      {state && !state.migrated && (
        <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4">
          Themes need a one-time database update. Run <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">supabase-migration-themes.sql</code> in Supabase, then refresh this page.
        </div>
      )}

      {/* Current theme */}
      {state && active && (
        <div className="bg-surface-0 rounded-2xl shadow-card p-4 sm:p-5 mb-8 flex flex-col sm:flex-row gap-4 sm:items-center">
          <div className="w-full sm:w-44 aspect-[16/11] rounded-xl overflow-hidden border border-surface-200 shrink-0">
            <ThemeSwatch theme={active} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-ink-muted">Your store uses</p>
            <h2 className="font-display text-xl font-semibold text-ink-primary">{active.name}</h2>
            <p className="text-sm text-ink-secondary">{active.description}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => openPreview(active)} className="btn-outline !py-2.5 !px-4 text-sm"><Eye size={15} /> Preview</button>
            <a href="/" target="_blank" rel="noopener noreferrer" className="btn-outline !py-2.5 !px-4 text-sm"><ExternalLink size={15} /> View store</a>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter themes">
        {(['all', ...categories] as const).map(c => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            aria-pressed={filter === c}
            className={`press px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === c ? 'bg-ink-primary text-white' : 'bg-surface-0 text-ink-secondary hover:text-ink-primary shadow-card'
            }`}
          >
            {c === 'all' ? `All themes (${THEME_LIST.length})` : CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      {/* Library */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {shown.map((t, i) => {
          const locked = isLocked(t)
          const isActive = state?.current === t.key
          return (
            <article
              key={t.key}
              className="theme-rise bg-surface-0 rounded-2xl shadow-card hover:shadow-hover transition-shadow overflow-hidden flex flex-col"
              style={{ '--i': i } as React.CSSProperties}
            >
              <button
                onClick={() => openPreview(t)}
                aria-label={`Preview ${t.name}`}
                className="group relative block w-full aspect-[16/11] bg-surface-100 border-b border-surface-200 overflow-hidden text-left"
              >
                <ThemeSwatch theme={t} />
                <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 group-hover:bg-black/25 transition-colors">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-surface-0 text-ink-primary text-sm font-semibold rounded-full px-4 py-2 shadow-hover flex items-center gap-2">
                    <Eye size={15} /> Live preview
                  </span>
                </span>
                {isActive && (
                  <span className="theme-pop absolute z-20 top-3 left-3 bg-brand-600 text-white text-xs font-semibold rounded-full pl-2 pr-3 py-1 flex items-center gap-1 shadow-card">
                    <Check size={13} strokeWidth={3} /> In use
                  </span>
                )}
                {t.tier === 'premium' && (
                  <span className="absolute z-20 top-3 right-3 bg-ink-primary text-white text-xs font-semibold rounded-full px-2.5 py-1 flex items-center gap-1">
                    {locked && <Lock size={11} />} Pro
                  </span>
                )}
              </button>

              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-ink-primary leading-tight">{t.name}</h3>
                    <p className="text-sm text-ink-secondary mt-0.5">{t.tagline}</p>
                  </div>
                  <FontSpecimen theme={t} className="text-3xl leading-none text-ink-primary shrink-0" />
                </div>

                <div className="flex items-center gap-1.5 mt-3" aria-label="Theme colors">
                  {[t.light.brand, t.light.ink, t.light.s100, t.dark.s0].map((c, k) => (
                    <span key={k} className="w-4 h-4 rounded-full border border-black/10" style={{ background: c }} />
                  ))}
                  <span className="text-xs text-ink-muted ml-1.5 truncate">Best for {t.bestFor.join(', ').toLowerCase()}</span>
                </div>

                <div className="mt-4 pt-4 border-t border-surface-100 flex gap-2 mt-auto">
                  <button onClick={() => openPreview(t)} className="btn-outline !py-2.5 !px-4 text-sm flex-1">Preview</button>
                  {isActive ? (
                    <span className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-700 bg-brand-50 rounded-2xl">
                      <Check size={15} strokeWidth={3} /> In use
                    </span>
                  ) : locked ? (
                    <span className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-amber-800 bg-amber-50 rounded-2xl" title={`Part of the ${PLAN_NAME[state!.premiumMinPlan]} plan`}>
                      <Lock size={14} /> {PLAN_NAME[state!.premiumMinPlan]} plan
                    </span>
                  ) : (
                    <button
                      onClick={() => apply(t, state?.ownColorAvailable && state.accent === 'keep' ? 'keep' : 'theme')}
                      disabled={!state || !!applying}
                      className="btn-primary !py-2.5 !px-4 text-sm flex-1 disabled:opacity-60"
                    >
                      {applying === t.key ? 'Applying…' : 'Use theme'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {shown.length === 0 && <p className="text-sm text-ink-muted py-10 text-center">No themes in this group yet.</p>}

      <ThemePreviewDialog
        theme={previewTheme}
        themes={shown.length > 0 ? shown : THEME_LIST}
        activeKey={state?.current ?? 'classic'}
        locked={!!previewTheme && isLocked(previewTheme)}
        lockedPlanName={PLAN_NAME[state?.premiumMinPlan ?? 'pro']}
        ownColor={color ? { hex: color } : null}
        accent={accent}
        currentAccent={state?.accent ?? 'theme'}
        onAccent={setAccent}
        applying={!!applying}
        onClose={() => {
          setPreviewKey(null)
          document.cookie = 'elyvate_theme_preview=; path=/; max-age=0'
        }}
        onSelect={t => setPreviewKey(t.key)}
        onApply={t => apply(t, accent)}
      />
    </div>
  )
}
