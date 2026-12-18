'use client'

import { useEffect, useState } from 'react'

const ROLE_SUBTITLES = [
  'Turn your Facebook page into a real online store. Add your products, take orders and manage everything from one simple dashboard — no coding, no headaches.',
  'Riders get clear delivery tasks, customers track their orders, and you stay in control of every shipment from one dashboard.',
  'Take payments the local way — Cash on Delivery, bKash and Nagad — and see every transaction in one place.',
  'Share your store link, run offers and bring customers from Facebook into a real checkout — all from one dashboard.',
  'One simple platform for your store, orders, payments and customers — no coding, no headaches.',
]

export default function HeroRoleSubtitle({ defaultSubtitle }: { defaultSubtitle: string }) {
  const [idx, setIdx] = useState(4)

  useEffect(() => {
    const wrap = document.querySelector('[data-water-reveal]')
    if (!wrap) return
    const sync = () => setIdx(Number(wrap.getAttribute('data-hero-role') ?? 4))
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(wrap, { attributes: true, attributeFilter: ['data-hero-role'] })
    return () => observer.disconnect()
  }, [])

  const text = ROLE_SUBTITLES[idx] ?? defaultSubtitle

  return (
    <p
      className="rise-in mt-4 sm:mt-6 text-base md:text-lg text-ink-secondary max-w-2xl mx-auto"
      style={{ animationDelay: '180ms', transition: 'opacity 400ms ease' }}
    >
      {text}
    </p>
  )
}