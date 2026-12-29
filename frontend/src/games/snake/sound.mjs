import {outputFor} from '../../feedback.mjs'
// Procedural Web Audio API sound effects for Rắn săn mồi online
// Zero audio files required; safe in SSR / Node environments.

function getAudioContextCtor() {
  if (typeof window === 'undefined') return null
  return window.AudioContext || window.webkitAudioContext || null
}

export function createSoundEngine({ muted: initialMuted = false } = {}) {
  let muted = Boolean(initialMuted)
  let ctx = null
  let humOsc = null
  let humGain = null
  let humActive = false

  function ensureContext() {
    if (muted) return null
    const Ctor = getAudioContextCtor()
    if (!Ctor) return null
    if (!ctx) {
      try {
        ctx = new Ctor()
      } catch {
        return null
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    return ctx
  }

  function playTone({
    type = 'sine',
    freq = 440,
    endFreq = null,
    duration = 0.12,
    gain = 0.12,
    delay = 0,
  }) {
    const c = ensureContext()
    if (!c) return
    const now = c.currentTime + delay
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration)
    }
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(gain, now + Math.min(0.015, duration * 0.25))
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(g)
    g.connect(outputFor(c))
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  function stopHum() {
    humActive = false
    if (humGain && ctx) {
      const now = ctx.currentTime
      try {
        humGain.gain.cancelScheduledValues(now)
        humGain.gain.setValueAtTime(Math.max(0.0001, humGain.gain.value), now)
        humGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
      } catch {
        // ignore audio scheduling errors
      }
    }
    if (humOsc) {
      const oldOsc = humOsc
      humOsc = null
      humGain = null
      setTimeout(() => {
        try { oldOsc.stop() } catch { /* noop */ }
        try { oldOsc.disconnect() } catch { /* noop */ }
      }, 95)
    }
  }

  return {
    isMuted() {
      return muted
    },

    setMuted(val) {
      muted = Boolean(val)
      if (muted) stopHum()
    },

    toggleMuted() {
      muted = !muted
      if (muted) stopHum()
      return muted
    },

    unlock() {
      ensureContext()
    },

    playEat() {
      const base = 520 + Math.random() * 140
      playTone({ type: 'sine', freq: base, endFreq: base * 1.45, duration: 0.075, gain: 0.08 })
    },

    playEatBig() {
      playTone({ type: 'triangle', freq: 440, endFreq: 660, duration: 0.11, gain: 0.11 })
      playTone({ type: 'sine', freq: 660, endFreq: 990, duration: 0.14, gain: 0.1, delay: 0.05 })
    },

    playPowerup(powerupType = 'magnet') {
      const notesByType = {
        magnet: [523, 659, 784, 1046],
        shield: [392, 523, 659, 784],
        double: [587, 740, 880, 1175],
        turbo: [440, 659, 880, 1318],
      }
      const notes = notesByType[powerupType] || notesByType.magnet
      notes.forEach((n, i) => {
        playTone({
          type: 'triangle',
          freq: n,
          endFreq: n * 1.04,
          duration: 0.11,
          gain: 0.11,
          delay: i * 0.055,
        })
      })
    },

    playBoostStart() {
      playTone({ type: 'sawtooth', freq: 140, endFreq: 320, duration: 0.14, gain: 0.05 })
    },

    setBoostHum(active) {
      const want = Boolean(active) && !muted
      if (want === humActive) return
      if (!want) {
        stopHum()
        return
      }
      const c = ensureContext()
      if (!c) return
      try {
        const osc = c.createOscillator()
        const g = c.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(92, c.currentTime)
        g.gain.setValueAtTime(0.0001, c.currentTime)
        g.gain.linearRampToValueAtTime(0.032, c.currentTime + 0.1)
        osc.connect(g)
        g.connect(outputFor(c))
        osc.start()
        humOsc = osc
        humGain = g
        humActive = true
      } catch {
        humActive = false
      }
    },

    playShieldBreak() {
      playTone({ type: 'sawtooth', freq: 680, endFreq: 220, duration: 0.18, gain: 0.1 })
      playTone({ type: 'triangle', freq: 920, endFreq: 340, duration: 0.15, gain: 0.08, delay: 0.03 })
    },

    playKill() {
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((n, i) => {
        playTone({
          type: 'triangle',
          freq: n,
          duration: i === 3 ? 0.24 : 0.1,
          gain: 0.13,
          delay: i * 0.06,
        })
      })
    },

    playMilestone(kind = 'king') {
      const patterns = {
        king: [523.25, 659.25, 783.99, 1046.5, 1318.5],
        king_slayer: [440, 554.37, 659.25, 880, 1174.66],
        rampage: [587.33, 739.99, 880, 1174.66, 1479.98],
        triple_kill: [523.25, 659.25, 880, 1046.5],
        double_kill: [523.25, 659.25, 783.99],
        top3: [440, 554.37, 659.25],
        personal_best: [587.33, 739.99, 880, 1174.66],
      }
      const notes = patterns[kind] || patterns.top3
      notes.forEach((n, i) => {
        playTone({
          type: 'triangle',
          freq: n,
          duration: i === notes.length - 1 ? 0.26 : 0.095,
          gain: 0.12,
          delay: i * 0.055,
        })
      })
    },

    playDeath() {
      stopHum()
      playTone({ type: 'sawtooth', freq: 260, endFreq: 55, duration: 0.42, gain: 0.14 })
      playTone({ type: 'square', freq: 180, endFreq: 42, duration: 0.32, gain: 0.08, delay: 0.06 })
    },

    playVictory() {
      stopHum()
      const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5]
      melody.forEach((n, i) => {
        playTone({
          type: 'triangle',
          freq: n,
          duration: i === melody.length - 1 ? 0.45 : 0.13,
          gain: 0.13,
          delay: i * 0.085,
        })
      })
    },

    playCountdown(final = false) {
      playTone({
        type: 'sine',
        freq: final ? 880 : 440,
        endFreq: final ? 1100 : 440,
        duration: final ? 0.22 : 0.1,
        gain: 0.11,
      })
    },

    dispose() {
      stopHum()
      if (ctx) {
        try { ctx.close() } catch { /* noop */ }
        ctx = null
      }
    },
  }
}

export const sound = createSoundEngine()
export default sound
