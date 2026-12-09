'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { X, Monitor, Smartphone, ChevronLeft, ChevronRight, Check, Lock, Loader2 } from 'lucide-react'
import type { ThemeDef } from '@/lib/themes/types'

// Full-size live preview of a theme on THIS store's real products, hero and
// name. It is the real storefront in an iframe (same address, ?__theme=…), so
// what the merchant sees is exactly what shoppers will get — and the Desktop /
// Phone switch gives the iframe a real viewport of that size, so responsive
// layouts behave truthfully.
//
// Built on the native <dialog> element: it traps focus, closes on Esc, and
// makes the page behind it inert — no library needed.

type Device = 'desktop' | 'phone'
const SIZES: Record<Device, { w: number; h: number }> = {
  desktop: { w: 1280, h: 820 },
  phone:   { w: 390,  h: 800 },
}

export type AccentChoice = 'theme' | 'keep'

type Props = {
  theme: ThemeDef | null
  themes: ThemeDef[]
  activeKey: string
  locked: boolean
  lockedPlanName: string
  /** The merchant's own color, if they have one they could keep (hex for the dot). */
  ownColor: { hex: string } | null
  accent: AccentChoice
  /** The accent mode that is saved right now */
  currentAccent: AccentChoice
  onAccent: (a: AccentChoice) => void
  applying: boolean
  onClose: () => void
  onSelect: (t: ThemeDef) => void
  onApply: (t: ThemeDef) => void
}

export default function ThemePreviewDialog({
  theme, themes, activeKey, locked, lockedPlanName, ownColor, accent, currentAccent, onAccent, applying, onClose, onSelect, onApply,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [device, setDevice] = useState<Device>('desktop')
  const [stage, setStage] = useState({ w: 0, h: 0 })
  const [loaded, setLoaded] = useState(false)

  // Open / close the native dialog
  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (theme && !d.open) d.showModal()
    if (!theme && d.open) d.close()
  }, [theme])

  // A new theme (or color choice) means a new page load → show the spinner again
  const src = theme ? `/?__theme=${theme.key}&__accent=${accent}` : ''
  useEffect(() => { setLoaded(false) }, [src, device])

  // Fit the fixed-size viewport into the space available
  useEffect(() => {
    const el = stageRef.current
    if (!el || !theme) return
    const measure = () => setStage({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [theme])

  const index = theme ? themes.findIndex(t => t.key === theme.key) : -1
  const step = useCallback((dir: 1 | -1) => {
    if (index < 0) return
    onSelect(themes[(index + dir + themes.length) % themes.length])
  }, [index, themes, onSelect])

  // ← / → switch themes (not while typing in a field)
  function onKeyDown(e: React.KeyboardEvent) {
    const tag = (e.target as HTMLElement).tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1) }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); step(-1) }
  }

  const size = SIZES[device]
  const scale = stage.w > 0 ? Math.min(1, stage.w / size.w, stage.h / size.h) : 0.5
  const isActive = theme?.key === activeKey
  const unchanged = isActive && accent === currentAccent

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onKeyDown={onKeyDown}
      aria-labelledby="theme-preview-title"
      className="theme-dialog m-0 p-0 w-screen h-screen max-w-none max-h-none bg-transparent text-ink-primary"
    >
      {theme && (
        <div className="theme-fade w-full h-full flex flex-col bg-surface-100">
          {/* Top bar */}
          <div className="bg-surface-0 border-b border-surface-200 px-3 sm:px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-1 min-w-0">
              <button onClick={() => step(-1)} aria-label="Previous theme" className="press p-2 rounded-xl hover:bg-surface-100"><ChevronLeft size={18} /></button>
              <button onClick={() => step(1)} aria-label="Next theme" className="press p-2 rounded-xl hover:bg-surface-100"><ChevronRight size={18} /></button>
              <div className="ml-2 min-w-0">
                <h2 id="theme-preview-title" className="font-display text-lg font-semibold leading-tight truncate">{theme.name}</h2>
                <p className="text-xs text-ink-muted truncate">{theme.tagline}</p>
              </div>
            </div>

            <div className="flex-1" />

            {/* Device */}
            <div role="group" aria-label="Preview size" className="flex bg-surface-100 rounded-xl p-1">
              {([['desktop', Monitor, 'Desktop'], ['phone', Smartphone, 'Phone']] as const).map(([d, Icon, label]) => (
                <button
                  key={d}
                  onClick={() => setDevice(d)}
                  aria-pressed={device === d}
                  className={`press flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${device === d ? 'bg-surface-0 shadow-sm text-ink-primary' : 'text-ink-muted hover:text-ink-primary'}`}
                >
                  <Icon size={15} /> <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Colors */}
            {theme.key !== 'classic' && ownColor && (
              <div role="group" aria-label="Colors" className="flex bg-surface-100 rounded-xl p-1">
                <button
                  onClick={() => onAccent('theme')}
                  aria-pressed={accent === 'theme'}
                  className={`press flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${accent === 'theme' ? 'bg-surface-0 shadow-sm' : 'text-ink-muted hover:text-ink-primary'}`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ background: theme.light.brand }} /> Theme colors
                </button>
                <button
                  onClick={() => onAccent('keep')}
                  aria-pressed={accent === 'keep'}
                  className={`press flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${accent === 'keep' ? 'bg-surface-0 shadow-sm' : 'text-ink-muted hover:text-ink-primary'}`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ background: ownColor.hex }} /> My color
                </button>
              </div>
            )}

            {/* Apply */}
            {locked ? (
              <div className="flex items-center gap-2 text-sm text-ink-secondary bg-amber-50 text-amber-800 rounded-xl px-3 py-2">
                <Lock size={14} /> Part of the {lockedPlanName} plan
              </div>
            ) : (
              <button
                onClick={() => onApply(theme)}
                disabled={applying || unchanged}
                className="btn-primary !py-2.5 !px-5 text-sm disabled:opacity-60"
              >
                {applying
                  ? <><Loader2 size={15} className="animate-spin" /> Applying…</>
                  : unchanged ? <><Check size={15} /> Your current theme</>
                  : isActive ? 'Update colors' : 'Use this theme'}
              </button>
            )}

            <button onClick={onClose} aria-label="Close preview" className="press p-2 rounded-xl hover:bg-surface-100"><X size={18} /></button>
          </div>

          {/* Stage */}
          <div ref={stageRef} className="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
            <div
              key={device}
              className="theme-fade relative bg-surface-0 overflow-hidden shadow-hover"
              style={{
                width: size.w * scale,
                height: size.h * scale,
                borderRadius: device === 'phone' ? 28 * scale + 6 : 10,
                outline: device === 'phone' ? '6px solid #1f1f23' : 'none',
              }}
            >
              <iframe
                key={src}
                src={src}
                title={`${theme.name} preview`}
                onLoad={() => setLoaded(true)}
                style={{ width: size.w, height: size.h, transform: `scale(${scale})`, transformOrigin: 'top left', border: 0, background: '#fff' }}
              />
              {!loaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-surface-0/80" role="status" aria-label="Loading preview">
                  <Loader2 size={22} className="animate-spin text-ink-muted" />
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-ink-muted pb-3 px-4">
            This is your real store with {theme.name} applied — nothing is saved until you press “Use this theme”. Use ← → to flip through themes.
          </p>
        </div>
      )}
    </dialog>
  )
}
