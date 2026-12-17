'use client'

import { useEffect, useRef } from 'react'

// Thin progress line pinned to the very top of the landing page.
// Width is driven by transform (never width) so it stays on the compositor,
// and the scroll handler is throttled to one update per animation frame.
export default function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    let raf = 0
    // Page height is measured on load and resize only, so scrolling never
    // forces a layout read. The bar is then moved with a compositor transform.
    const measure = () => {
      const doc = document.documentElement
      max = Math.max(0, doc.scrollHeight - window.innerHeight)
    }
    let max = 0
    let last = ''
    const update = () => {
      raf = 0
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      const key = p.toFixed(4)
      if (key === last) return
      last = key
      bar.style.transform = `scaleX(${p})`
      bar.style.opacity = p > 0.01 ? '1' : '0'
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const onResize = () => { measure(); onScroll() }
    measure()
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]" aria-hidden>
      <div
        ref={barRef}
        className="h-full origin-left bg-[linear-gradient(90deg,rgb(var(--color-brand-500)),rgb(var(--color-brand-400))_55%,rgb(var(--color-brand-300)))] opacity-0 transition-opacity duration-300"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  )
}
