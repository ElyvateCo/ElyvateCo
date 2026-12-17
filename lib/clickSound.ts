// One shared, light click sound made with the Web Audio API — no audio file to
// download. It is a short soft "tick": a quiet triangle tone plus a tiny
// filtered noise tick. Kept low so repeated clicking never feels heavy.

let ctx: AudioContext | null = null
let noiseBuffer: AudioBuffer | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return null
    try {
      ctx = new AudioCtor()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function getNoise(ac: AudioContext): AudioBuffer | null {
  if (noiseBuffer) return noiseBuffer
  try {
    const length = Math.floor(ac.sampleRate * 0.04)
    const buffer = ac.createBuffer(1, length, ac.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      // Fades in quickly and out smoothly, so the tick never pops.
      const fade = Math.min(1, i / 20) * (1 - i / length)
      data[i] = (Math.random() * 2 - 1) * fade
    }
    noiseBuffer = buffer
    return buffer
  } catch {
    return null
  }
}

export function playClickSound() {
  const ac = getContext()
  if (!ac) return
  const t = ac.currentTime

  // Light body tone: drops from ~860 Hz to ~430 Hz in 45 ms, at low gain.
  const osc = ac.createOscillator()
  const oscGain = ac.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(860, t)
  osc.frequency.exponentialRampToValueAtTime(430, t + 0.045)
  oscGain.gain.setValueAtTime(0.0001, t)
  oscGain.gain.exponentialRampToValueAtTime(0.045, t + 0.004)
  oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065)
  osc.connect(oscGain)
  oscGain.connect(ac.destination)
  osc.start(t)
  osc.stop(t + 0.07)

  // Small high tick so the press reads as a click, not a beep.
  const noise = getNoise(ac)
  if (!noise) return
  const src = ac.createBufferSource()
  src.buffer = noise
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(2400, t)
  filter.Q.setValueAtTime(1.1, t)
  const tickGain = ac.createGain()
  tickGain.gain.setValueAtTime(0.03, t)
  tickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025)
  src.connect(filter)
  filter.connect(tickGain)
  tickGain.connect(ac.destination)
  src.start(t)
  src.stop(t + 0.04)
}
