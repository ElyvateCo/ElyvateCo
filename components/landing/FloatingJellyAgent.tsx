'use client'

import { useEffect, useRef, useState } from 'react'
import JellyHero from './JellyHero'

// Maps a section id to the jelly shape and label shown by the agent.
const INFO_BY_ID: Record<string, { shape: number; label: string }> = {
  features: { shape: 0, label: 'Shopkeeper' },
  how: { shape: 1, label: 'Rider' },
  pricing: { shape: 2, label: 'Cashier' },
  faq: { shape: 3, label: 'Marketer' },
  demo: { shape: 4, label: 'Live store' },
  roles: { shape: 0, label: 'Roles' },
}
const DEFAULT_INFO = { shape: 4, label: 'Elyvate' }

type SectionInfo = { el: HTMLElement; shape: number; label: string; id: string }

export default function FloatingJellyAgent() {
  const [active, setActive] = useState(-1) // -1 = top of page
  const [sections, setSections] = useState<SectionInfo[]>([])
  const [progress, setProgress] = useState(0)
  const [show, setShow] = useState(false)
  const [p, setP] = useState(0) // 0 = hero/top (large, centered), 1 = side guide
  const [pos, setPos] = useState(() => {
    if (typeof window === 'undefined') return { x: 0, y: 0 }
    return { x: window.innerWidth / 2, y: window.innerHeight * 0.42 }
  })
  const [size, setSize] = useState(210)
  const ratiosRef = useRef<Map<HTMLElement, number>>(new Map())

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMobile = window.innerWidth < 768

    // Show after the intro curtain finishes (or immediately if already seen).
    let seen = false
    try { seen = !!sessionStorage.getItem('elyvate_jelly_intro') } catch { /* ignore */ }
    const showTimer = window.setTimeout(() => setShow(true), 0)

    // Collect the page sections in document order.
    const els = Array.from(document.querySelectorAll('section')) as HTMLElement[]
    const infos: SectionInfo[] = els.map((el, i) => {
      const info = (el.id && INFO_BY_ID[el.id]) || DEFAULT_INFO
      return { el, shape: info.shape, label: info.label, id: el.id || `s${i}` }
    })
    setSections(infos)

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          ratiosRef.current.set(e.target as HTMLElement, e.intersectionRatio)
        })
        let best: HTMLElement | null = null
        let bestRatio = 0.12
        ratiosRef.current.forEach((r, el) => {
          if (r > bestRatio) { bestRatio = r; best = el }
        })
        if (best) {
          const idx = infos.findIndex((s) => s.el === best)
          if (idx >= 0) setActive(idx)
        } else {
          setActive(-1)
        }
      },
      { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1], rootMargin: '-12% 0px -12% 0px' },
    )
    els.forEach((el) => obs.observe(el))

    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight
      setProgress(h > 0 ? window.scrollY / h : 0)

      // Scroll progress from "hero/top" (0) to "scrolled/side" (1).
      const heroThreshold = Math.max(1, window.innerHeight * 0.55)
      const raw = window.scrollY / heroThreshold
      const clamped = Math.max(0, Math.min(1, raw))
      // ease in-out
      const eased = clamped < 0.5
        ? 2 * clamped * clamped
        : 1 - Math.pow(-2 * clamped + 2, 2) / 2
      setP(eased)

      const vw = window.innerWidth
      const vh = window.innerHeight
      const mobile = vw < 768
      // hero anchor: centered, slightly above vertical middle
      const heroX = vw / 2
      const heroY = vh * 0.42
      // side anchor: right side, vertical middle
      const sideX = vw - (mobile ? 44 : 72)
      const sideY = vh / 2
      setPos({
        x: heroX + (sideX - heroX) * eased,
        y: heroY + (sideY - heroY) * eased,
      })

      const heroSize = mobile ? 150 : 210
      const sideSize = mobile ? 64 : 96
      setSize(Math.round(heroSize + (sideSize - heroSize) * eased))
    }

    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()

    return () => {
      window.clearTimeout(showTimer)
      obs.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const current = active >= 0 ? sections[active] : null
  const shape = current?.shape ?? 4
  const label = current?.label ?? 'Elyvate'

  const scrollToSection = (i: number) => {
    if (i < 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const s = sections[i]
    if (!s) return
    s.el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const scrollToNext = () => {
    const next = active < 0 ? 0 : Math.min(active + 1, sections.length - 1)
    scrollToSection(next)
  }

  if (!show) return null

  const sideMode = p > 0.35
  if (!sideMode) return null

  return (
    <div
      className="fixed z-40 flex flex-col items-center gap-2 pointer-events-auto"
      aria-label="Jelly guide"
      style={{
        left: pos.x,
        top: pos.y,
        width: size,
        transform: 'translate(-50%, -50%)',
        opacity: show ? 1 : 0,
        transition: 'opacity 600ms ease',
      }}
    >
      {/* section dots (desktop, side mode) */}
      {sideMode && sections.length > 1 && (
        <div className="hidden md:flex flex-col items-center gap-2 mb-1">
          {sections.map((s, i) => (
            <button
              key={s.id}
              onClick={() => scrollToSection(i)}
              aria-label={`Go to ${s.label}`}
              title={s.label}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i === active ? 'bg-brand-600 scale-150' : 'bg-surface-300 hover:bg-surface-400'
              }`}
            />
          ))}
        </div>
      )}

      {/* agent */}
      <div
        className="relative group rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        role="button"
        tabIndex={0}
        aria-label={`Current section: ${label}. Tap the jelly to go to the next section.`}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scrollToNext() } }}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full blur-2xl opacity-30 group-hover:opacity-50 transition-opacity pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgb(var(--color-brand-500)) 0%, transparent 70%)' }}
        />
        <span className="relative block drop-shadow-md">
          {sideMode && <JellyHero size={size} formIndex={shape} onTap={scrollToNext} compact alwaysOn />}
        </span>
      </div>

      {/* label bubble */}
      {sideMode && (
        <div className="text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-surface-0/90 backdrop-blur border border-surface-200 shadow-xs text-xs font-medium text-ink-primary">
            {label}
          </span>
        </div>
      )}

      {/* progress bar (mobile) */}
      <div className="md:hidden w-1 h-12 bg-surface-200 rounded-full overflow-hidden">
        <div className="w-full bg-brand-600 transition-all" style={{ height: `${progress * 100}%` }} />
      </div>
    </div>
  )
}
