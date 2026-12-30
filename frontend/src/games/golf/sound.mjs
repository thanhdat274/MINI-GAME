// Lightweight Web Audio API sound synthesizer for Golf mini.

let ctx = null

function getCtx() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function tone(freq, duration, type = 'triangle', volume = 0.14, freqEnd = null) {
  const c = getCtx()
  if (!c) return
  const now = c.currentTime
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  if (freqEnd !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration)
  }
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  osc.connect(gain)
  gain.connect(c.destination)
  osc.start(now)
  osc.stop(now + duration)
}

export function playGolfSound(name, muted = false) {
  if (muted) return
  if (name === 'putt') tone(240, 0.08, 'triangle', 0.16, 110)
  else if (name === 'wall') tone(170, 0.06, 'sine', 0.11, 80)
  else if (name === 'bumper') tone(420, 0.11, 'triangle', 0.15, 760)
  else if (name === 'boost') tone(260, 0.22, 'sine', 0.12, 720)
  else if (name === 'portal') {
    tone(520, 0.12, 'sine', 0.13, 980)
    setTimeout(() => tone(780, 0.14, 'sine', 0.1, 440), 70)
  } else if (name === 'water') {
    tone(320, 0.18, 'sawtooth', 0.08, 120)
    setTimeout(() => tone(180, 0.22, 'sine', 0.1, 70), 90)
  } else if (name === 'hole') {
    tone(380, 0.08, 'triangle', 0.15, 220)
    setTimeout(() => tone(523.25, 0.12, 'triangle', 0.14), 80)
    setTimeout(() => tone(659.25, 0.18, 'triangle', 0.16), 160)
  } else if (name === 'hio' || name === 'win') {
    tone(523.25, 0.12, 'triangle', 0.14)
    setTimeout(() => tone(659.25, 0.12, 'triangle', 0.14), 95)
    setTimeout(() => tone(783.99, 0.12, 'triangle', 0.15), 190)
    setTimeout(() => tone(1046.5, 0.28, 'triangle', 0.18), 285)
  }
}
