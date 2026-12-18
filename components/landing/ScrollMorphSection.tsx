'use client'

import { useEffect, useRef, useState } from 'react'
import JellyMorphAgent from './JellyMorphAgent'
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
    <section className="section-pad py-16 md:py-24 bg-surface-50">
      <div className="container-xl">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl md:text-4xl font-semibold">One store, every role</h2>
          <p className="mt-3 text-ink-secondary">Scroll to see how Elyvate shapes itself around your work.</p>
        </Reveal>
        <div className="grid gap-8 md:grid-cols-2 items-center">
          <div className="flex justify-center md:sticky md:top-24 md:self-start">
            <JellyMorphAgent active={active} size={260} />
          </div>
          <div className="space-y-6">
            {STEPS.map((s, i) => (
              <div
                key={s.title}
                ref={(el) => { stepRefs.current[i] = el }}
                data-index={i}
                className={`card p-6 transition duration-300 ${active === i ? 'ring-2 ring-brand-600 shadow-lift' : 'opacity-70'}`}
              >
                <h3 className="font-semibold text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-ink-secondary">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}