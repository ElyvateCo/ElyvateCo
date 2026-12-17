'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { getDeviceTier, type DeviceTier } from '@/lib/deviceTier'
import { cn } from '@/lib/utils'

// The 3D cubes background is heavy, so three.js is loaded only in the browser
// and only after the page has painted. The wrapper picks the quality level:
//
//   low  (weak phones, data saver, reduced motion) → static CSS grid, no WebGL
//   mid  (normal phones and tablets)               → fewer cubes, no shadows,
//                                                      1x pixels, reacts to taps
//   high (desktop)                                 → fuller grid + soft idle waves
//
// The animation itself pauses when the tab is hidden or the grid is off screen
// (see background-cubes-grid.tsx).
//
// Colors follow the site theme: white cubes in light mode, black cubes in dark
// mode. The wrapper listens to the same events the dark mode toggle fires.

const BackgroundCubesGrid = dynamic(
  () => import('./background-cubes-grid').then(m => m.BackgroundCubesGrid),
  { ssr: false, loading: () => null },
)

// Light mode: white cubes on a white page, soft violet wave crests.
const LIGHT_PALETTE = {
  backgroundColor: '#FFFFFF',
  baseColor: '#FFFFFF',
  waveColor: '#D6CFF7',
  glowColor: '#8B6CFF',
  lineColor: '#E6E2F5',
}

// Dark mode: black cubes on a black page, violet wave crests.
const DARK_PALETTE = {
  backgroundColor: '#000000',
  baseColor: '#1E1E24',
  waveColor: '#7C5CFF',
  glowColor: '#5B33F5',
  lineColor: '#24242C',
}

type Props = {
  className?: string
  backgroundColor?: string
  baseColor?: string
  waveColor?: string
  glowColor?: string
}

export default function CubesBackdrop({
  className,
  backgroundColor,
  baseColor,
  waveColor,
  glowColor,
}: Props) {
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

  const palette = dark ? DARK_PALETTE : LIGHT_PALETTE
  const bg = backgroundColor ?? palette.backgroundColor
  const base = baseColor ?? palette.baseColor
  const wave = waveColor ?? palette.waveColor
  const glow = glowColor ?? palette.glowColor

  const quality =
    tier === 'high'
      ? { gridSize: 36, antialias: true, maxPixelRatio: 1.5, shadows: true, idleRipples: true }
      : { gridSize: 26, antialias: false, maxPixelRatio: 1, shadows: false, idleRipples: false }

  return (
    <div
      aria-hidden
      data-cubes-tier={tier ?? 'static'}
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ backgroundColor: bg }}
    >
      {/* Static look: covers the first paint and is the whole background on weak phones. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: bg,
          backgroundImage: `radial-gradient(ellipse at 50% 30%, ${glow}33 0%, transparent 62%), linear-gradient(${palette.lineColor} 1px, transparent 1px), linear-gradient(90deg, ${palette.lineColor} 1px, transparent 1px)`,
          backgroundSize: 'auto, 48px 48px, 48px 48px',
        }}
      />
      {tier && tier !== 'low' && (
        <BackgroundCubesGrid
          variant="perspective"
          {...quality}
          baseColor={base}
          waveColor={wave}
          backgroundColor={bg}
          glow={0.9}
          amplitude={0.5}
          tilt={0.7}
          className="absolute inset-0"
        />
      )}
    </div>
  )
}
