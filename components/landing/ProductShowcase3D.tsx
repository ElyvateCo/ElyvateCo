'use client'

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': any
    }
  }
}

import { useState } from 'react'
import dynamic from 'next/dynamic'

type Product = { src: string; name: string; category: string; note: string }

const PRODUCTS: Product[] = [
  { src: '/models/MaterialsVariantsShoe.glb', name: 'Running shoe', category: 'Fashion', note: 'Colour & material variants, like a real product page.' },
  { src: '/models/GlamVelvetSofa.glb', name: 'Velvet sofa', category: 'Home', note: 'Soft fabrics and lighting that sell the feel.' },
  { src: '/models/SheenChair.glb', name: 'Designer chair', category: 'Furniture', note: 'High-gloss and sheen materials, true to life.' },
  { src: '/models/ToyCar.glb', name: 'Toy car', category: 'Kids', note: 'Great for stores with detailed product photos.' },
]

const Viewer = dynamic(
  async () => {
    await import('@google/model-viewer')
    return function Viewer({ src, autoRotate }: { src: string; autoRotate: boolean }) {
      return (
        <model-viewer
          src={src}
          alt="Interactive 3D product"
          camera-controls
          auto-rotate={autoRotate}
          auto-rotate-delay="0"
          rotation-per-second="30deg"
          shadow-intensity="1"
          environment-image="neutral"
          exposure="1"
          interaction-prompt="auto"
          style={{ width: '100%', height: '100%', minHeight: 420, background: 'transparent' }}
        />
      )
    }
  },
  { ssr: false, loading: () => <div className="w-full h-[420px] flex items-center justify-center text-ink-muted text-sm">Loading 3D…</div> }
)

export default function ProductShowcase3D() {
  const [active, setActive] = useState(0)
  const [autoRotate, setAutoRotate] = useState(true)
  const p = PRODUCTS[active]

  return (
    <section className="section-pad py-16 md:py-20 bg-surface-50">
      <div className="container-xl">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 mb-2">3D product views</p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold">Let buyers spin your products</h2>
          <p className="mt-3 text-ink-secondary">
            Turn product photos into interactive 3D. Customers rotate, zoom and explore before they buy —
            fewer returns, more confidence.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-center">
          <div className="card overflow-hidden bg-gradient-to-br from-surface-0 to-surface-100">
            <Viewer src={p.src} autoRotate={autoRotate} />
          </div>

          <div className="space-y-3">
            {PRODUCTS.map((product, i) => (
              <button
                key={product.name}
                onClick={() => setActive(i)}
                className={`w-full text-left rounded-2xl border p-4 transition-all ${i === active ? 'border-brand-600 bg-brand-50 shadow-xs' : 'border-surface-200 bg-white hover:border-brand-300'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">{product.name}</p>
                  <span className="text-[10px] font-medium uppercase tracking-wide text-ink-muted">{product.category}</span>
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">{product.note}</p>
              </button>
            ))}

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-sm text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRotate}
                  onChange={e => setAutoRotate(e.target.checked)}
                  className="accent-brand-600"
                />
                Auto-rotate
              </label>
              <span className="text-xs text-ink-muted">{p.name}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}