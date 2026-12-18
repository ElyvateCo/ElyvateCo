'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Opening curtain for the platform landing page.
//
// A small jelly blob pops up in the middle, looks around, then swells until
// its colour fills the whole screen. The curtain then lifts upward and the
// page is there. It uses only CSS shapes and transforms (no WebGL, no
// images), so it never waits on anything heavy.
//
// Shown once per visit session. The inline script in app/welcome/page.tsx
// adds the `ji-on` class on <html> before first paint on the first visit, so
// there is no flash of the page before the curtain. Reduced-motion visitors
// never get the class, so they skip it entirely.

export const JELLY_INTRO_CLASS = 'ji-on'
export const JELLY_INTRO_KEY = 'elyvate_jelly_intro'

type Phase = 'bloom' | 'fill' | 'lift' | 'done'

const T_FILL = 900
const T_LIFT = T_FILL + 700
const T_END = T_LIFT + 660

export default function JellyIntro() {
  const [phase, setPhase] = useState<Phase>('bloom')
  const doneRef = useRef(false)
  const timers = useRef<number[]>([])

  const finish = useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
    document.documentElement.classList.remove(JELLY_INTRO_CLASS)
    try {
      sessionStorage.setItem(JELLY_INTRO_KEY, '1')
    } catch {
      /* private mode — the curtain will simply show again next time */
    }
    setPhase('done')
  }, [])

  useEffect(() => {
    const html = document.documentElement
    if (!html.classList.contains(JELLY_INTRO_CLASS)) {
      setPhase('done')
      return
    }
    timers.current = [
      window.setTimeout(() => setPhase('fill'), T_FILL),
      window.setTimeout(() => setPhase('lift'), T_LIFT),
      window.setTimeout(finish, T_END),
    ]
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') finish()
    }
    window.addEventListener('keydown', onKey, { passive: true })
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
      window.removeEventListener('keydown', onKey)
    }
  }, [finish])

  if (phase === 'done') return null

  return (
    <div
      className="jelly-intro"
      data-phase={phase}
      role="presentation"
      onPointerDown={finish}
    >
      <div className="jelly-intro__bg" aria-hidden="true" />
      <div className="jelly-intro__blob" aria-hidden="true">
        <span className="jelly-intro__shine" />
        <span className="jelly-intro__eye jelly-intro__eye--l" />
        <span className="jelly-intro__eye jelly-intro__eye--r" />
      </div>
      <button type="button" className="jelly-intro__skip" onClick={finish}>
        Skip
      </button>
    </div>
  )
}
