'use client'

import { useEffect, useState } from 'react'
import { HERO_ROLES, DEFAULT_HERO_ROLE } from '@/lib/heroRoles'

export default function HeroRoleSubtitle({ defaultSubtitle }: { defaultSubtitle: string }) {
  const [idx, setIdx] = useState(DEFAULT_HERO_ROLE)

  useEffect(() => {
    const wrap = document.querySelector('[data-water-reveal]')
    if (!wrap) return
    const sync = () => setIdx(Number(wrap.getAttribute('data-hero-role') ?? DEFAULT_HERO_ROLE))
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(wrap, { attributes: true, attributeFilter: ['data-hero-role'] })
    return () => observer.disconnect()
  }, [])

  const text =
    idx === DEFAULT_HERO_ROLE
      ? defaultSubtitle
      : (HERO_ROLES[idx]?.subtitle ?? defaultSubtitle)

  return (
    <p
      className="rise-in hero-role-subtitle mt-4 sm:mt-6 text-base md:text-lg text-ink-secondary max-w-2xl mx-auto"
      style={{ animationDelay: '180ms' }}
    >
      <span key={idx} className="hero-role-subtitle__text">
        {text}
      </span>
    </p>
  )
}