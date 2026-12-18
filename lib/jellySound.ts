// Tiny synthesized sounds for the landing-page jelly. No audio files.
// The AudioContext is created only on the first press, so browsers never
// block it as autoplay. Sounds are soft and short.

let ctx: AudioContext | null = null
let master: GainNode | null = null

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  }
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.gain.value = 0.55
    const soft = ctx.createBiquadFilter()
    soft.type = 'lowpass'
    soft.frequency.value = 3800
    master.connect(soft)
    soft.connect(ctx.destination)
    return ctx
  } catch {
    ctx = null
    master = null
    return null
  }
}

function tone(
  ac: AudioContext,
  type: OscillatorType,
  f0: number,
  f1: number,
  dur: number,
  peak: number,
  at = 0,
) {
  const t = ac.currentTime + 0.004 + at
  const osc = ac.createOscillator()
  const g = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(f0, t)
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * 0.8)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(peak, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g)
  if (master) g.connect(master)
  osc.start(t)
  osc.stop(t + dur + 0.03)
}

export type JellySound = 'poke' | 'boing' | 'pop' | 'gulp'

export function playJelly(kind: JellySound) {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const ac = ensure()
  if (!ac) return
  if (kind === 'poke') {
    tone(ac, 'sine', 215, 92, 0.14, 0.3)
    tone(ac, 'sine', 122, 96, 0.1, 0.1, 0.04)
  } else if (kind === 'boing') {
    tone(ac, 'triangle', 250, 112, 0.3, 0.26)
    tone(ac, 'sine', 168, 84, 0.24, 0.13, 0.02)
  } else if (kind === 'pop') {
    tone(ac, 'sine', 290, 760, 0.075, 0.26)
  } else {
    tone(ac, 'sine', 430, 130, 0.13, 0.28)
    tone(ac, 'sine', 120, 215, 0.12, 0.18, 0.11)
  }
}
