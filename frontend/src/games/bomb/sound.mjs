import {outputFor} from '../../feedback.mjs'
// Âm thanh tạo trực tiếp bằng Web Audio, không cần tệp.
export function createSound() {
  let ctx
  const start = () => {
    ctx ||= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  }
  function tone(type, from, to, time, volume, delay = 0) {
    const c = start(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay
    o.type = type
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time)
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + time)
    o.connect(g).connect(outputFor(c)); o.start(t); o.stop(t + time)
  }
  let noise
  function boom() {
    const c = start(), t = c.currentTime
    if (!noise) {
      noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
    }
    const src = c.createBufferSource(), low = c.createBiquadFilter(), g = c.createGain()
    src.buffer = noise; low.type = 'lowpass'; low.frequency.setValueAtTime(1400, t); low.frequency.exponentialRampToValueAtTime(90, t + 0.45)
    g.gain.value = 0.35
    src.connect(low).connect(g).connect(outputFor(c)); src.start(t)
    tone('sine', 120, 35, 0.4, 0.3)
  }
  const sounds = {
    boom, place: () => tone('sine', 260, 130, 0.12, 0.15), kick: () => tone('square', 180, 420, 0.1, 0.05),
    item: () => { tone('triangle', 660, 680, 0.09, 0.14); tone('triangle', 990, 1000, 0.14, 0.14, 0.08) },
    shield: () => tone('triangle', 900, 300, 0.3, 0.15), die: () => tone('sawtooth', 500, 70, 0.5, 0.09),
    warp: () => tone('sine', 300, 1200, 0.18, 0.1), lava: () => tone('sawtooth', 140, 60, 0.3, 0.06), mob: () => tone('square', 420, 90, 0.2, 0.06),
    flow: () => tone('sine', 220, 700, 0.35, 0.07), haunt: () => tone('sine', 700, 240, 0.4, 0.06),
    wall: () => tone('square', 90, 50, 0.09, 0.05), tick: () => tone('triangle', 520, 520, 0.12, 0.12),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.25, 0.13, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone('triangle', f, f, 0.28, 0.12, i * 0.16))
  }
  return { play(name) { try { sounds[name]?.() } catch { /* Trình duyệt chặn âm thanh. */ } }, close() { ctx?.close().catch(() => {}) } }
}
