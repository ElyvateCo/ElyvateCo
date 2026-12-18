'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

// Scroll-driven waterfall for the /welcome hero.
//
// The hero is pinned for about one extra screen. While it is pinned a sheet of
// water climbs slowly from the bottom edge and floods the panel, the hero
// content sinks underneath it, and once the screen is full of water the pin
// ends so the flooded hero scrolls up and away to reveal the next section.
// Nothing is downloaded: the water is a gradient sheet plus two repeating SVG
// crests, so the whole effect costs a few hundred bytes and animates on the
// compositor (the sheet is moved with translate3d, never height, so scrolling
// never triggers layout).
//
// The hero pins on phones and on short laptop screens too. If the copy is a
// little too tall for one screen (the interactive jelly takes real room), the
// copy is scaled down evenly to fit — never below 72% — so the flood still
// plays. Only very long admin-edited copy or reduced motion turns the pin off
// and shows the still surface instead.

const WAVE_A =
  'M0,30 C75,12 150,48 300,30 C450,12 525,48 600,30 C675,12 750,48 900,30 C1050,12 1125,48 1200,30 L1200,60 L0,60 Z'
const WAVE_B =
  'M0,34 C100,20 200,48 300,34 C400,20 500,48 600,34 C700,20 800,48 900,34 C1000,20 1100,48 1200,34 L1200,60 L0,60 Z'

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

export default function WaterReveal({
  children,
  background,
}: {
  children: ReactNode
  // Decorative art painted behind the whole hero (never clipped to the copy).
  background?: ReactNode
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const waterRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const fitRef = useRef(1)
  const [pinned, setPinned] = useState(false)

  // Only pin when the hero copy can fit one screen. When it is a bit too tall
  // (short laptop, the jelly stage, long admin copy) it is scaled evenly in
  // the paint step below, so the water flood keeps working everywhere.
  useEffect(() => {
    const content = contentRef.current
    const wrap = wrapRef.current
    const panel = panelRef.current
    const probe = probeRef.current
    if (!content || !wrap || !panel || !probe) return

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)')

    const decide = () => {
      // 100svh minus the hero box's own vertical padding. Padding is read from
      // CSS and is the same in pinned and unpinned mode, so the decision can
      // never flip back and forth.
      const box = panel.firstElementChild as HTMLElement | null
      const cs = getComputedStyle(box || panel)
      const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
      const view = probe.offsetHeight || window.innerHeight
      const available = Math.max(200, view - pad)
      const need = content.scrollHeight
      const fit = Math.min(1, available / Math.max(1, need))
      fitRef.current = fit
      setPinned(!reduceMq.matches && fit >= 0.72)
    }

    decide()
    window.addEventListener('resize', decide)
    reduceMq.addEventListener('change', decide)
    // Web fonts and late layout changes can change the height after mount.
    const ro = new ResizeObserver(decide)
    ro.observe(content)
    if (document.fonts?.ready) document.fonts.ready.then(decide).catch(() => {})
    const t = window.setTimeout(decide, 500)
    return () => {
      window.clearTimeout(t)
      ro.disconnect()
      window.removeEventListener('resize', decide)
      reduceMq.removeEventListener('change', decide)
    }
  }, [])

  useEffect(() => {
    const wrap = wrapRef.current
    const water = waterRef.current
    const content = contentRef.current
    if (!wrap || !water || !content) return

    let raf = 0
    let target = 0
    let value = 0
    let drawn = -1

    const paint = (p: number) => {
      // The water climbs from a thin surface (12%) to a full flood (100%) over
      // almost the whole pin, so it never rushes; it never comes back down —
      // when the pin ends the flooded hero scrolls up off the screen instead.
      const rise = easeInOut(clamp01(p / 0.9))
      const level = 12 + 88 * rise
      water.style.transform = `translate3d(0, ${(100 - level).toFixed(2)}%, 0)`

      // The hero sinks under the rising water and stays under it.
      const sink = easeInOut(clamp01(p / 0.5))
      const opacity = 1 - sink
      content.style.opacity = opacity.toFixed(3)
      const fit = fitRef.current
      const fitCss = fit < 0.999 ? ` scale(${fit.toFixed(4)})` : ''
      content.style.transform = `translate3d(0, ${(44 * sink).toFixed(1)}px, 0)${fitCss}`
      content.style.visibility = opacity < 0.02 ? 'hidden' : ''
    }

    const tick = () => {
      raf = 0
      value += (target - value) * 0.09
      if (Math.abs(target - value) < 0.001) value = target
      if (Math.abs(value - drawn) > 0.0007) {
        paint(value)
        drawn = value
      }
      if (value !== target) raf = requestAnimationFrame(tick)
    }

    const dist = () => wrap.offsetHeight - window.innerHeight

    const onScroll = () => {
      const d = dist()
      if (d < 200) return // not enough room to pin: leave it alone
      target = clamp01(-wrap.getBoundingClientRect().top / d)
      if (!raf) raf = requestAnimationFrame(tick)
    }

    if (!pinned) {
      // Still surface: a thin band of water along the bottom edge.
      water.style.transform = 'translate3d(0, 88%, 0)'
      content.style.opacity = ''
      content.style.transform = ''
      content.style.visibility = ''
      return
    }

    value = 0
    target = 0
    drawn = -1
    paint(0)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [pinned])

  return (
    <div ref={wrapRef} data-water-reveal="" className={pinned ? 'relative h-[185svh] md:h-[200svh]' : 'relative'}>
      {/* Invisible ruler: gives the real 100svh height for the fit test. */}
      <div
        ref={probeRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute inset-x-0 top-0 h-[100svh]"
      />
      <div
        ref={panelRef}
        className={`relative overflow-hidden ${pinned ? 'sticky top-0 h-[100svh]' : ''}`}
      >
        <div
          className={`aura relative overflow-hidden section-pad pt-16 pb-16 md:pt-14 md:pb-16 ${
            pinned ? 'flex h-full items-start justify-center md:items-center' : ''
          }`}
        >
          {background}
          {/* Role-tinted backdrop that follows the jelly's current form. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[1] transition-colors duration-700"
            style={{ backgroundColor: 'var(--hero-role-bg, rgb(var(--color-surface-0)))', opacity: 0.75 }}
          />

          <div
            ref={contentRef}
            data-water-content=""
            className="relative z-10 w-full will-change-[opacity,transform]"
          >
            {children}
          </div>
        </div>

        {/* The waterfall. A full-height sheet slid down by its transform so
            only `level` percent shows above the bottom edge. */}
        <div
          ref={waterRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-full"
          style={{ transform: 'translate3d(0, 88%, 0)' }}
        >
          {/* body */}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(var(--color-brand-800))_0%,rgb(var(--color-brand-700))_30%,rgb(var(--color-brand-600))_72%,rgb(var(--color-brand-500))_100%)]" />
          {/* light coming through the water */}
          <div className="absolute inset-0 bg-[radial-gradient(65%_45%_at_22%_0%,rgba(255,255,255,0.45),transparent_70%)] opacity-70" />
          <div className="absolute inset-0 bg-[radial-gradient(55%_40%_at_78%_5%,rgba(255,255,255,0.30),transparent_72%)]" />
          {/* gloss along the surface */}
          <div className="absolute inset-x-0 top-0 h-28 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.45),rgba(255,255,255,0))]" />

          {/* crests — the top edge of the sheet, drawn above the surface line */}
          <style>{`
            @keyframes ed-water-x { from { transform: translate3d(0,0,0) } to { transform: translate3d(-50%,0,0) } }
            .ed-water-a { animation: ed-water-x 13s linear infinite }
            .ed-water-b { animation: ed-water-x 8.5s linear infinite reverse }
            @media (prefers-reduced-motion: reduce) { .ed-water-a, .ed-water-b { animation: none } }
          `}</style>
          <svg
            viewBox="0 0 1200 60"
            preserveAspectRatio="none"
            className="ed-water-a absolute -top-[42px] left-0 h-[44px] w-[200%]"
          >
            <path d={WAVE_B} fill="rgb(var(--color-brand-500))" opacity="0.55" />
          </svg>
          <svg
            viewBox="0 0 1200 60"
            preserveAspectRatio="none"
            className="ed-water-b absolute -top-[20px] left-0 h-[24px] w-[200%]"
          >
            <path d={WAVE_A} fill="rgb(var(--color-brand-600))" />
          </svg>
        </div>
      </div>
    </div>
  )
}
