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

const BackgroundCubesGrid = dynamic(
  () => import('./background-cubes-grid').then(m => m.BackgroundCubesGrid),
  { ssr: false, loading: () => null },
)

type Props = {
  className?: string
  backgroundColor?: string
  baseColor?: string
  waveColor?: string
  glowColor?: string
}

export default function CubesBackdrop({
  className,
  backgroundColor = '#0B0920',
  baseColor = '#2A2452',
  waveColor = '#7C5CFF',
  glowColor = '#5B33F5',
}: Props) {
  const [tier, setTier] = useState<DeviceTier | null>(null)

  useEffect(() => {
    setTier(getDeviceTier())
  }, [])

  const quality =
    tier === 'high'
      ? { gridSize: 36, antialias: true, maxPixelRatio: 1.5, shadows: true, idleRipples: true }
      : { gridSize: 26, antialias: false, maxPixelRatio: 1, shadows: false, idleRipples: false }

  return (
    <div
      aria-hidden
      data-cubes-tier={tier ?? 'static'}
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ backgroundColor }}
    >
      {/* Static look: covers the first paint and is the whole background on weak phones. */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor,
          backgroundImage: `radial-gradient(ellipse at 50% 30%, ${glowColor}33 0%, transparent 62%), linear-gradient(${baseColor}cc 1px, transparent 1px), linear-gradient(90deg, ${baseColor}cc 1px, transparent 1px)`,
          backgroundSize: 'auto, 48px 48px, 48px 48px',
        }}
      />
      {tier && tier !== 'low' && (
        <BackgroundCubesGrid
          variant="perspective"
          {...quality}
          baseColor={baseColor}
          waveColor={waveColor}
          backgroundColor={backgroundColor}
          glow={0.9}
          amplitude={0.5}
          tilt={0.7}
          className="absolute inset-0"
        />
      )}
    </div>
  )
}
