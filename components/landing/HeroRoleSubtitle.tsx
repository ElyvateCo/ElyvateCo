'use client'

import { useEffect, useState } from 'react'
import { HERO_ROLES, DEFAULT_HERO_ROLE } from '@/lib/heroRoles'

export default function HeroRoleSubtitle({ defaultSubtitle }: { defaultSubtitle: string }) {
  const [idx, setIdx] = useState(DEFAULT_HERO_ROLE)

  useEffect(() => {
    const page = document.querySelector('[data-hero-page]')
    if (!page) return
    const sync = () => setIdx(Number(page.getAttribute('data-hero-role') ?? DEFAULT_HERO_ROLE))
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(page, { attributes: true, attributeFilter: ['data-hero-role'] })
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