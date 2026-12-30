import { outputFor } from '../../feedback.mjs'
// Tiếng máy và hiệu ứng tạo trực tiếp bằng Web Audio, không cần tệp.
export function createSound() {
  let ctx, out, motor, low, gain
  function start() {
    if (!ctx) { ctx = new AudioContext(); out = outputFor(ctx) }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  }
  function tone(type, from, to, time, volume, delay = 0) {
    const c = start(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay
    o.type = type
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time)
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + time)
    o.connect(g).connect(out); o.start(t); o.stop(t + time)
  }
  const sounds = {
    beep: () => tone('square', 440, 440, .14, .05), go: () => tone('square', 880, 880, .35, .06),
    coin: () => { tone('sine', 988, 988, .07, .07); tone('sine', 1319, 1319, .16, .07, .06) },
    trick: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, .16, .1, i * .07)),
    crash: () => { tone('sawtooth', 220, 40, .4, .14); tone('square', 90, 30, .3, .1) },
    finish: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .28, .12, i * .12)),
    over: () => [392, 330, 262].forEach((f, i) => tone('triangle', f, f, .3, .1, i * .17))
  }
  const safe = run => { try { run() } catch { /* Trình duyệt chặn âm thanh. */ } }
  return {
    play: name => safe(sounds[name]),
    engine(speed, gas, nitro) {
      safe(() => {
        const c = start()
        if (!motor) {
          motor = c.createOscillator(); low = c.createBiquadFilter(); gain = c.createGain()
          motor.type = 'sawtooth'; low.type = 'lowpass'; gain.gain.value = 0
          motor.connect(low).connect(gain).connect(out); motor.start()
        }
        const t = c.currentTime
        motor.frequency.setTargetAtTime(48 + Math.abs(speed) * 5 + (gas ? 22 : 0) + (nitro ? 40 : 0), t, .06)
        low.frequency.setTargetAtTime(gas ? 900 : 380, t, .08)
        gain.gain.setTargetAtTime(gas ? .045 : .022, t, .06)
      })
    },
    quiet() { if (gain) gain.gain.setTargetAtTime(0, ctx.currentTime, .05) },
    close() { ctx?.close().catch(() => {}); ctx = motor = null }
  }
}
