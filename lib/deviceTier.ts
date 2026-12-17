// One place that decides how much visual work this device can do smoothly.
//
// - 'low'  : weak or data-saving phones, or the user asked for less motion.
//            Heavy effects should not start at all (use the static look).
// - 'mid'  : normal phones and tablets. Light effects only.
// - 'high' : desktop and strong devices. Full effect.
//
// The values are cached per page so components can read them without layout
// work. Every check is guarded so it is safe during server rendering.

export type DeviceTier = 'low' | 'mid' | 'high'

type NetworkInfo = { saveData?: boolean }
type NavigatorWithMemory = Navigator & { deviceMemory?: number; connection?: NetworkInfo }

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function prefersReducedTransparency(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-transparency: reduce)').matches
}

let cachedTier: DeviceTier | null = null

export function getDeviceTier(): DeviceTier {
  if (cachedTier) return cachedTier
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'low'

  const nav = navigator as NavigatorWithMemory
  const cores = nav.hardwareConcurrency || 0
  const memory = nav.deviceMemory || 0 // GB, Chromium only
  const saveData = !!nav.connection?.saveData
  const phone = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
  const smallScreen = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches

  let tier: DeviceTier = 'high'
  if (prefersReducedMotion() || saveData) tier = 'low'
  else if ((memory && memory <= 2) || (cores && cores <= 2)) tier = 'low'
  // Any phone or small screen is capped at 'mid' — they get the light effect,
  // never the full one, so scrolling and taps stay smooth.
  else if (phone || smallScreen || (memory && memory <= 4) || (cores && cores <= 4)) tier = 'mid'

  cachedTier = tier
  return tier
}

// True when an SVG-filter backdrop (the "bend the light" glass) is safe to use.
// Only Chromium browsers can draw it, so the rest get the simple frosted look.
export function supportsRefraction(): boolean {
  if (typeof window === 'undefined' || typeof CSS === 'undefined' || !CSS.supports) return false
  try {
    return CSS.supports('backdrop-filter', 'url(#x)') || CSS.supports('-webkit-backdrop-filter', 'url(#x)')
  } catch {
    return false
  }
}
