'use client'

import { useRef, useState } from 'react'

// Top-bar links with a soft highlight pill that springs between them as you
// move the pointer or tab through them. The pill stretches with a bouncy
// easing, which is the "jelly" feel of the reference site.

const LINKS: [string, string][] = [
  ['#features', 'Features'],
  ['#how', 'How it works'],
  ['#pricing', 'Pricing'],
]

type Bead = { left: number; width: number; on: boolean }

export default function JellyNavLinks({ className = '' }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [bead, setBead] = useState<Bead>({ left: 0, width: 0, on: false })

  const show = (el: HTMLElement | null) => {
    if (!el) return
    setBead({ left: el.offsetLeft, width: el.offsetWidth, on: true })
  }
  const hide = () => setBead((b) => (b.on ? { ...b, on: false } : b))

  return (
    <div
      ref={rootRef}
      className={`jelly-nav relative items-center ${className}`}
      onPointerLeave={hide}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hide()
      }}
    >
      <span
        className="jelly-bead"
        data-on={bead.on ? '1' : '0'}
        aria-hidden="true"
        style={{ left: bead.left, width: bead.width }}
      />
      {LINKS.map(([href, label]) => (
        <a
          key={href}
          href={href}
          className="jelly-nav__link jelly-press relative z-10 rounded-full px-4 py-1.5 text-sm text-ink-secondary hover:text-ink-primary focus-visible:text-ink-primary"
          onPointerEnter={(e) => show(e.currentTarget)}
          onFocus={(e) => show(e.currentTarget)}
        >
          {label}
        </a>
      ))}
    </div>
  )
}
