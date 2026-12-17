// One shared, medium-weight click sound made with the Web Audio API — no audio
// file to download. It is a short soft "tock": a little triangle tone plus a
// tiny filtered noise tick. Kept quiet enough for repeated clicking and warm
// enough to hear on a phone speaker.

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
    const length = Math.floor(ac.sampleRate * 0.05)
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

  // Soft body tone: drops from ~680 Hz to ~260 Hz in 60 ms.
  const osc = ac.createOscillator()
  const oscGain = ac.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(680, t)
  osc.frequency.exponentialRampToValueAtTime(260, t + 0.06)
  oscGain.gain.setValueAtTime(0.0001, t)
  oscGain.gain.exponentialRampToValueAtTime(0.11, t + 0.004)
  oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
  osc.connect(oscGain)
  oscGain.connect(ac.destination)
  osc.start(t)
  osc.stop(t + 0.1)

  // Crisp tick layer so the press reads as a click, not a beep.
  const noise = getNoise(ac)
  if (!noise) return
  const src = ac.createBufferSource()
  src.buffer = noise
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1700, t)
  filter.Q.setValueAtTime(0.9, t)
  const tickGain = ac.createGain()
  tickGain.gain.setValueAtTime(0.08, t)
  tickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
  src.connect(filter)
  filter.connect(tickGain)
  tickGain.connect(ac.destination)
  src.start(t)
  src.stop(t + 0.05)
}
