// Lightweight Web Audio API sound synthesizer for 8-ball pool.
// No external audio files required.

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

export function playPoolSound(name, muted = false) {
  if (muted) return
  if (name === 'cue') tone(190, 0.09, 'triangle', 0.18, 90)
  else if (name === 'hit') tone(920, 0.045, 'sine', 0.1, 420)
  else if (name === 'rail') tone(150, 0.07, 'sine', 0.11, 70)
  else if (name === 'pocket') {
    tone(260, 0.12, 'triangle', 0.16, 120)
    setTimeout(() => tone(180, 0.16, 'sine', 0.12, 65), 55)
  } else if (name === 'foul') {
    tone(210, 0.18, 'sawtooth', 0.09, 140)
  } else if (name === 'win') {
    tone(523.25, 0.14, 'triangle', 0.14)
    setTimeout(() => tone(659.25, 0.14, 'triangle', 0.14), 100)
    setTimeout(() => tone(783.99, 0.28, 'triangle', 0.16), 200)
  }
}
