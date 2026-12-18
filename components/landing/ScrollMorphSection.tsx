'use client'

import { useEffect, useRef, useState } from 'react'
import Reveal from './Reveal'

const STEPS = [
  { shape: 0, title: 'Shopkeeper', text: 'Add products, set prices, and run your store from one simple panel.' },
  { shape: 1, title: 'Rider', text: 'Track deliveries and keep customers updated on every order.' },
  { shape: 2, title: 'Cashier', text: 'Take payments with bKash, Nagad, cards, and cash on delivery.' },
  { shape: 3, title: 'Marketer', text: 'Share your store link and grow your reach with built-in tools.' },
]

export default function ScrollMorphSection() {
  const [active, setActive] = useState(0)
  const stepRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const i = Number((e.target as HTMLElement).dataset.index)
            if (!Number.isNaN(i)) setActive(i)
          }
        })
      },
      { threshold: 0.5, rootMargin: '-20% 0px -20% 0px' },
    )
    stepRefs.current.forEach((el) => { if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [])

  return (
    <section id="roles" className="section-pad py-16 md:py-24 bg-surface-50">
      <div className="container-xl">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl md:text-4xl font-semibold">One store, every role</h2>
          <p className="mt-3 text-ink-secondary">Scroll to see how Elyvate shapes itself around your work.</p>
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div
              key={s.title}
              ref={(el) => { stepRefs.current[i] = el }}
              data-index={i}
              className={`card p-6 transition duration-300 ${active === i ? 'ring-2 ring-brand-600 shadow-lift scale-[1.02]' : 'opacity-80'}`}
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600 ring-1 ring-brand-100">
                <span className="font-display text-lg font-semibold">{i + 1}</span>
              </div>
              <h3 className="font-semibold text-lg">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-secondary">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
