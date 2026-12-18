'use client'

import { useEffect, useRef, useState } from 'react'
import JellyMorphAgent from './JellyMorphAgent'

// Maps a section id to the jelly shape and label shown by the floating agent.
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
  const [size, setSize] = useState(96)
  const [show, setShow] = useState(false)
  const [fadedIn, setFadedIn] = useState(false)
  const ratiosRef = useRef<Map<HTMLElement, number>>(new Map())

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setSize(window.innerWidth < 768 ? 64 : 96)

    // Show after the intro curtain finishes (or immediately if already seen).
    let seen = false
    try { seen = !!sessionStorage.getItem('elyvate_jelly_intro') } catch { /* ignore */ }
    const delay = seen ? 0 : 4900
    const showTimer = window.setTimeout(() => setShow(true), delay)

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

    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight
      setProgress(h > 0 ? window.scrollY / h : 0)
      // Fade the side agent in only once the hero is flooded by the waterfall.
      const wrap = document.querySelector('[data-water-reveal]') as HTMLElement | null
      let flooded = true
      if (wrap) {
        const d = wrap.offsetHeight - window.innerHeight
        if (d >= 200) {
          const p = Math.min(1, Math.max(0, -wrap.getBoundingClientRect().top / d))
          flooded = p >= 0.88
        }
      }
      setFadedIn(flooded)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    // Re-check after the waterfall mounts and paints.
    const t = window.setTimeout(onScroll, 200)

    const onResize = () => setSize(window.innerWidth < 768 ? 64 : 96)
    window.addEventListener('resize', onResize)

    return () => {
      window.clearTimeout(showTimer)
      window.clearTimeout(t)
      obs.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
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

  return (
    <div
      className="fixed z-40 flex flex-col items-center gap-2 left-3 bottom-24 md:left-auto md:right-6 md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:gap-3"
      aria-label="Jelly guide"
      style={{ opacity: show && fadedIn ? 1 : 0, transition: 'opacity 600ms ease', pointerEvents: fadedIn ? 'auto' : 'none' }}
    >
      {/* section dots (desktop) */}
      {sections.length > 1 && (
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
      <button
        onClick={scrollToNext}
        className="relative group rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        aria-label={`Current section: ${label}. Click to go to the next section.`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full blur-2xl opacity-30 group-hover:opacity-50 transition-opacity pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgb(var(--color-brand-500)) 0%, transparent 70%)' }}
        />
        <span className="relative block drop-shadow-md">
          <JellyMorphAgent active={shape} size={size} />
        </span>
      </button>

      {/* label bubble (desktop) */}
      <div className="hidden md:block text-center">
        <span className="inline-block px-3 py-1 rounded-full bg-surface-0/90 backdrop-blur border border-surface-200 shadow-xs text-xs font-medium text-ink-primary">
          {label}
        </span>
      </div>

      {/* progress bar (mobile) */}
      <div className="md:hidden w-1 h-12 bg-surface-200 rounded-full overflow-hidden">
        <div className="w-full bg-brand-600 transition-all" style={{ height: `${progress * 100}%` }} />
      </div>
    </div>
  )
}
