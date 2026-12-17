'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { getDeviceTier, type DeviceTier } from '@/lib/deviceTier'
import { cn } from '@/lib/utils'

// Cloud shader sky for the landing hero (behind the headline, above the
// existing hero art). Same quality tiers as the cubes background:
//
//   low  (weak phones, data saver, reduced motion) → static CSS sky + clouds
//   mid  (normal phones and tablets)               → 2 clouds at 0.55x pixels
//   high (desktop)                                 → 6 clouds at 1x pixels
//
// Clouds are soft, so shading fewer pixels on a phone is not visible, but it
// cuts the per-frame shader work by about 4x. The shader itself pauses when
// the hero is off screen or the tab is hidden.

const CloudShader = dynamic(
  () => import('@/components/ui/cloud-shader').then(m => m.CloudShader),
  { ssr: false, loading: () => null },
)

type Palette = { skyTop: string; skyBottom: string; cloud: string; puff: [string, string, string] }

// Light mode: a deeper blue sky and soft blue-white clouds. White clouds on a
// near-white sky disappear, so the sky is more saturated and the clouds carry a
// cool tint that the shader's shadow pass can darken.
const LIGHT: Palette = {
  skyTop: '#9ABBFF',
  skyBottom: '#EAF1FF',
  cloud: '#D2DEFA',
  puff: ['85', '76', '60'],
}

const DARK: Palette = {
  skyTop: '#1A1938',
  skyBottom: '#0B0B14',
  cloud: '#7E80CC',
  puff: ['59', '4d', '33'],
}

const QUALITY = {
  // Clouds are soft, so shading slightly fewer pixels looks the same and
  // keeps the frame time low while scrolling.
  high: { count: 6, speed: 1, maxPixelRatio: 0.85 },
  mid: { count: 2, speed: 0.8, maxPixelRatio: 0.5 },
}

export default function HeroClouds({ className }: { className?: string }) {
  const [tier, setTier] = useState<DeviceTier | null>(null)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    setTier(getDeviceTier())

    const sync = () => setDark(document.documentElement.classList.contains('dark'))
    sync()
    window.addEventListener('storage', sync)
    window.addEventListener('elyvate-theme-change', sync)
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('elyvate-theme-change', sync)
      observer.disconnect()
    }
  }, [])

  const p = dark ? DARK : LIGHT
  const showShader = tier === 'mid' || tier === 'high'

  return (
    <div
      aria-hidden
      data-clouds-tier={tier ?? 'static'}
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ backgroundColor: p.skyBottom }}
    >
      {/* Static sky and soft cloud puffs. This is the whole background on weak
          phones, and it shows until the WebGL canvas paints. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: p.skyBottom,
          backgroundImage: [
            `radial-gradient(44% 30% at 16% 84%, ${p.cloud}${p.puff[0]} 0%, transparent 70%)`,
            `radial-gradient(52% 34% at 80% 88%, ${p.cloud}${p.puff[1]} 0%, transparent 72%)`,
            `radial-gradient(30% 22% at 46% 72%, ${p.cloud}${p.puff[2]} 0%, transparent 74%)`,
            `linear-gradient(to bottom, ${p.skyTop}, ${p.skyBottom})`,
          ].join(', '),
        }}
      />
      {showShader && (
        <CloudShader
          {...QUALITY[tier]}
          skyTopColor={p.skyTop}
          skyBottomColor={p.skyBottom}
          cloudColor={p.cloud}
          className="absolute inset-0 h-full w-full"
        />
      )}
      {/* Blend the sky into the next section at the bottom edge. */}
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-surface-0" />
    </div>
  )
}
