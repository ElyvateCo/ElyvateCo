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

type Model = { src: string; name: string; note: string }

const MODELS: Model[] = [
  { src: '/models/Duck.glb', name: 'Duck', note: 'A friendly glTF sample — spin it, zoom in.' },
  { src: '/models/DamagedHelmet.glb', name: 'Damaged Helmet', note: 'PBR materials, scratches and all.' },
  { src: '/models/BrainStem.glb', name: 'BrainStem', note: 'Organic shapes, great for lighting tests.' },
  { src: '/models/Box.glb', name: 'Box', note: 'The simplest glTF primitive.' },
]

const Viewer = dynamic(
  async () => {
    await import('@google/model-viewer')
    return function Viewer({ src, autoRotate }: { src: string; autoRotate: boolean }) {
      return (
        <model-viewer
          src={src}
          alt="Interactive 3D model"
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

export default function ModelShowcase() {
  const [active, setActive] = useState(0)
  const [autoRotate, setAutoRotate] = useState(true)
  const m = MODELS[active]

  return (
    <section className="section-pad py-16 md:py-20 bg-surface-0">
      <div className="container-xl">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 mb-2">Interactive 3D</p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold">Spin, zoom and explore</h2>
          <p className="mt-3 text-ink-secondary">Drag to rotate, scroll to zoom, pinch on touch. Pick a model below.</p>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-center">
          <div className="card overflow-hidden bg-gradient-to-br from-surface-50 to-surface-100">
            <Viewer src={m.src} autoRotate={autoRotate} />
          </div>

          <div className="space-y-3">
            {MODELS.map((model, i) => (
              <button
                key={model.name}
                onClick={() => setActive(i)}
                className={`w-full text-left rounded-2xl border p-4 transition-all ${i === active ? 'border-brand-600 bg-brand-50 shadow-xs' : 'border-surface-200 bg-white hover:border-brand-300'}`}
              >
                <p className="font-semibold text-sm">{model.name}</p>
                <p className="text-xs text-ink-secondary mt-0.5">{model.note}</p>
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
              <span className="text-xs text-ink-muted">{m.name}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
