import { outputFor } from '../../feedback.mjs'
// Tiếng lồng cầu, đánh dấu và hô Kinh, tạo trực tiếp bằng Web Audio.
export function createSound() {
  let ctx
  function tone(type, from, to, time, volume, delay = 0) {
    ctx ||= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay
    o.type = type
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time)
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + time)
    o.connect(g).connect(outputFor(ctx)); o.start(t); o.stop(t + time)
  }
  const sounds = {
    call: () => { [0, 0.06, 0.13].forEach((d, i) => tone('triangle', 900 + i * 130, 500, 0.05, 0.07, d)); tone('sine', 784, 784, 0.3, 0.13, 0.2) },
    mark: () => tone('sine', 340, 180, 0.1, 0.18), unmark: () => tone('sine', 200, 150, 0.08, 0.1),
    near: () => { tone('triangle', 660, 660, 0.12, 0.13); tone('triangle', 880, 880, 0.18, 0.13, 0.12) },
    wrong: () => tone('sawtooth', 220, 90, 0.35, 0.08),
    kinh: () => [659, 659, 880].forEach((f, i) => tone('square', f, f, 0.16, 0.06, i * 0.13)),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.28, 0.13, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone('triangle', f, f, 0.28, 0.12, i * 0.16))
  }
  return { play(name) { try { sounds[name]?.() } catch { /* Trình duyệt chặn âm thanh. */ } }, close() { ctx?.close().catch(() => {}) } }
}
