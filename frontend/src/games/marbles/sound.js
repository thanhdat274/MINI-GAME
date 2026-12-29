import {outputFor} from '../../feedback.mjs'
// Âm thanh tổng hợp bằng Web Audio API: tiếng bi thủy tinh chạm "cách!", tiếng búng bi, ăn bi và thắng cuộc.
import { useCallback, useState } from 'react'
import { read, save } from '../../storage'
import { feel } from '../../feel'

let ctx = null
function audioCtx() {
  if (!window.AudioContext) return null
  ctx ||= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function tone(c, freq, start, dur, vol, type = 'sine', endFreq = freq) {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(vol, start + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain)
  gain.connect(outputFor(c))
  osc.start(start)
  osc.stop(start + dur + 0.01)
}

export default function useMarbleSounds() {
  const [enabled, setEnabled] = useState(() => read('sound-marbles') !== 'off')

  const play = useCallback((name, intensity = 1) => {
    if (name === 'victory' || name === 'loss' || name === 'draw') feel(name, 0, 'marbles')
    else if (name === 'capture') feel('match', 0, 'marbles')
    else if (name === 'clack' && intensity > 0.5) feel('move', 0, 'marbles')

    if (!enabled) return
    const c = audioCtx()
    if (!c) return
    const t = c.currentTime
    const gain = Math.min(1, Math.max(0.15, intensity))

    if (name === 'clack') {
      // Tiếng va chạm bi thủy tinh giòn: 3 tần số cộng hưởng cao, tắt cực nhanh.
      const jitter = 0.94 + Math.random() * 0.12
      tone(c, 2450 * jitter, t, 0.032, 0.18 * gain, 'sine', 2100 * jitter)
      tone(c, 4820 * jitter, t, 0.022, 0.12 * gain, 'triangle', 4300 * jitter)
      tone(c, 7100 * jitter, t, 0.014, 0.06 * gain, 'sine')
    } else if (name === 'shoot') {
      tone(c, 220 + gain * 120, t, 0.07, 0.16 * gain, 'triangle', 95)
    } else if (name === 'wall') {
      tone(c, 190, t, 0.045, 0.12 * gain, 'sine', 110)
    } else if (name === 'capture') {
      const base = 587.33 * Math.pow(1.12, Math.min(5, intensity - 1))
      tone(c, base, t, 0.11, 0.15, 'triangle')
      tone(c, base * 1.25, t + 0.06, 0.16, 0.16, 'sine')
    } else if (name === 'foul') {
      tone(c, 320, t, 0.12, 0.14, 'sawtooth', 210)
      tone(c, 210, t + 0.11, 0.18, 0.12, 'sawtooth', 140)
    } else if (name === 'victory') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, f, t + i * 0.09, 0.24, 0.16, 'triangle'))
    } else if (name === 'loss') {
      [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(c, f, t + i * 0.11, 0.22, 0.12, 'sine'))
    } else if (name === 'draw') {
      [440, 523.25, 440].forEach((f, i) => tone(c, f, t + i * 0.1, 0.18, 0.12, 'triangle'))
    }
  }, [enabled])

  const toggle = useCallback(() => {
    setEnabled(prev => {
      const next = !prev
      save('sound-marbles', next ? 'on' : 'off')
      if (next) audioCtx()
      return next
    })
  }, [])

  return { enabled, toggle, play }
}
