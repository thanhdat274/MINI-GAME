import {outputFor} from '../../feedback.mjs'
// Âm thanh và nhạc nền tạo trực tiếp bằng Web Audio, không cần tệp. Giai điệu soạn riêng cho game này.
const N = [0, 2, 3, 5, 7, 9, 10] // Điệu thứ Dorian cho cảm giác trôi trong không gian.
const pitch = (step, base) => base * 2 ** ((Math.floor(step / 7) * 12 + N[(step % 7 + 7) % 7]) / 12)
// Mỗi số là một bậc của điệu, null là nghỉ. Một dòng là 16 móc kép, ROOTS là nốt nền của dòng đó.
const TUNE = [
  [7, null, null, 11, null, null, 9, null, 8, null, null, null, 4, null, 6, null],
  [9, null, null, 8, null, 6, null, null, 5, null, 6, null, null, null, null, null],
  [11, null, null, 13, null, null, 12, null, 11, null, 9, null, 8, null, null, 9],
  [6, null, 8, null, null, 5, null, null, 4, null, null, null, null, null, null, null]
], ROOTS = [0, 3, 5, 4]
const BOSS_TUNE = [
  [0, null, null, 2, null, null, 1, null, 0, null, 4, null, 3, null, 2, null],
  [5, null, null, 4, null, null, 2, null, 3, null, 1, null, 0, null, null, 1]
], BOSS_ROOTS = [0, 1]

export function createSound() {
  let ctx, out, noise, timer, bar = 0, next = 0, boss = false
  const start = () => {
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createDynamicsCompressor()
      out.connect(outputFor(ctx))
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  }
  function tone(type, from, to, time, volume, delay = 0, at) {
    const c = start(), o = c.createOscillator(), g = c.createGain(), t = at ?? c.currentTime + delay
    o.type = type
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time)
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + time)
    o.connect(g).connect(out); o.start(t); o.stop(t + time)
  }
  function hiss(time, volume, freq, at) {
    const c = start(), t = at ?? c.currentTime
    if (!noise) {
      noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const src = c.createBufferSource(), low = c.createBiquadFilter(), g = c.createGain()
    src.buffer = noise; low.type = 'bandpass'; low.frequency.value = freq
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + time)
    src.connect(low).connect(g).connect(out); src.start(t); src.stop(t + time)
  }
  const boom = size => { hiss(.5 * size, .5, 300); tone('sine', 130, 34, .5 * size, .32) }
  const sounds = {
    ion: () => tone('sawtooth', 1500, 420, .07, .016), fan: () => tone('square', 980, 360, .08, .016), beam: () => { tone('sawtooth', 420, 1900, .16, .02); tone('sine', 210, 950, .16, .04) },
    foe: () => { hiss(.08, .14, 1900); tone('triangle', 740, 1120, .06, .08); tone('triangle', 980, 380, .13, .07, .06) },
    rock: () => hiss(.18, .26, 420), hit: () => tone('triangle', 340, 210, .04, .03), pop: () => { hiss(.06, .18, 2600); tone('sine', 520, 180, .09, .08) }, splat: () => hiss(.07, .07, 800),
    boss: () => { boom(1.6); [7, 9, 11, 14].forEach((n, i) => tone('triangle', pitch(n, 262), pitch(n, 262), .32, .13, .3 + i * .12)) },
    leg: () => tone('sine', 620, 930, .08, .07), ready: () => [7, 11, 14].forEach((n, i) => tone('triangle', pitch(n, 392), pitch(n, 392), .16, .1, i * .07)),
    gift: () => { tone('sine', 440, 880, .14, .13); tone('triangle', 1320, 1320, .16, .06, .12) }, back: () => sounds.ready(),
    rocket: () => { tone('sawtooth', 110, 620, .4, .06); hiss(.4, .2, 900) }, blast: () => { boom(1.7); tone('sine', 90, 28, .9, .35) }, dead: () => { boom(.9); tone('sawtooth', 560, 60, .55, .08) },
    dive: () => tone('sine', 1250, 330, .42, .06), wave: () => [4, 7].forEach((n, i) => tone('triangle', pitch(n, 392), pitch(n, 392), .18, .09, i * .13)),
    warn: () => [0, .34, .68].forEach(at => tone('sawtooth', 160, 320, .26, .05, at)),
    won: () => [0, 4, 7, 9, 11, 14].forEach((n, i) => tone('triangle', pitch(n, 392), pitch(n, 392), .34, .13, i * .13)), over: () => [7, 5, 3, 0].forEach((n, i) => tone('triangle', pitch(n, 220), pitch(n, 220), .36, .12, i * .2))
  }
  const last = {}
  // Nhạc nền: tiếng dẫn có vọng, rải nốt lấp lánh, nền trầm kéo dài và nhịp nhẹ.
  function compose() {
    const c = start()
    if (next < c.currentTime) next = c.currentTime + .05
    while (next < c.currentTime + .6) {
      const tune = boss ? BOSS_TUNE : TUNE, line = tune[bar % tune.length], root = (boss ? BOSS_ROOTS : ROOTS)[bar % tune.length], beat = boss ? .108 : .135
      for (const n of [0, 4]) tone('sine', pitch(root + n, 110), pitch(root + n, 110), beat * 18, .05, 0, next)
      line.forEach((step, i) => {
        const at = next + i * beat, spark = pitch(root + [0, 2, 4, 7][i % 4], 440)
        if (step !== null) { const f = pitch(step, boss ? 220 : 294); tone('triangle', f, f, beat * 3, .05, 0, at); tone('sine', f, f, beat * 2.5, .018, 0, at + beat * 3) }
        if (!boss || i % 2) tone('sine', spark, spark, beat * .9, .014, 0, at)
        if (i % (boss ? 2 : 4) === 0) tone(boss ? 'sawtooth' : 'triangle', pitch(root, 55), pitch(root, 55), beat * 1.6, boss ? .035 : .07, 0, at)
        if (i % 8 === 0) tone('sine', 120, 42, .13, .13, 0, at)
        if (i % 8 === 4) hiss(.07, .05, 1700, at)
        if (i % 4 === 2) hiss(.025, .03, 6000, at)
      })
      bar++
      next += line.length * beat
    }
  }
  return {
    play(name) {
      const now = performance.now()
      if (!sounds[name] || now - (last[name] || -99) < 35) return // Nhiều con nổ cùng lúc chỉ kêu một tiếng.
      last[name] = now
      try { sounds[name]() } catch { /* Trình duyệt chặn âm thanh. */ }
    },
    music(on, hard = false) {
      if (boss !== hard) { boss = hard; bar = 0 }
      if (on === Boolean(timer)) return
      if (on) try { compose(); timer = setInterval(() => { try { compose() } catch { /* Bỏ qua. */ } }, 200) } catch { /* Trình duyệt chặn âm thanh. */ }
      else { clearInterval(timer); timer = null }
    },
    close() { clearInterval(timer); ctx?.close().catch(() => {}) }
  }
}
