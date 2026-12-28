// Âm thanh và nhạc nền tạo trực tiếp bằng Web Audio, không cần tệp. Giai điệu soạn riêng cho game này.
const N = [0, 2, 4, 7, 9] // Ngũ cung.
const pitch = (step, base) => base * 2 ** ((Math.floor(step / 5) * 12 + N[(step % 5 + 5) % 5]) / 12)
// Mỗi số là một bậc ngũ cung, null là nghỉ. Một dòng là 16 móc kép.
const TUNE = [
  [5, null, 7, 8, null, 7, 5, null, 4, null, 5, 7, null, null, 5, null],
  [3, null, 5, 4, null, 2, 3, null, 0, null, 2, 3, 5, null, null, null],
  [8, null, 7, 8, 10, null, 8, 7, 5, null, 7, 5, 4, null, 2, null],
  [3, 4, 5, null, 7, null, 5, 4, 2, null, 3, null, 0, null, null, null]
]
const BOSS_TUNE = [
  [0, null, 0, 1, null, 0, 3, null, 0, null, 0, 1, 4, null, 3, 1],
  [5, null, 4, 3, null, 4, 1, null, 0, null, 1, 3, 1, null, 0, null]
]

export function createSound() {
  let ctx, out, noise, timer, bar = 0, next = 0, boss = false
  const start = () => {
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createDynamicsCompressor()
      out.connect(ctx.destination)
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
    rice: () => tone('triangle', 880, 520, .05, .028), note: () => tone('sine', 700, 1050, .11, .05), spark: () => tone('square', 260, 520, .09, .028),
    foe: () => { hiss(.09, .16, 1500); tone('square', 620, 240, .12, .05); tone('square', 820, 420, .08, .04, .06) },
    pomelo: () => hiss(.14, .22, 700), hit: () => tone('triangle', 300, 200, .04, .03), pop: () => hiss(.05, .2, 2400),
    boss: () => { boom(1.6); [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .3, .13, .3 + i * .12)) },
    star: () => tone('triangle', 1175, 1568, .07, .05), ready: () => [784, 988, 1318].forEach((f, i) => tone('triangle', f, f, .16, .1, i * .07)),
    gift: () => { tone('triangle', 660, 680, .09, .13); tone('triangle', 990, 1000, .15, .13, .08) }, back: () => sounds.ready(),
    drum: () => { boom(1.2); tone('sine', 180, 50, .35, .3, .16) }, dead: () => { boom(.8); tone('sawtooth', 480, 70, .5, .08) },
    dive: () => tone('sawtooth', 900, 300, .35, .04), wave: () => [523, 784].forEach((f, i) => tone('triangle', f, f, .16, .1, i * .12)),
    warn: () => [0, .3, .6].forEach(at => tone('square', 220, 165, .22, .06, at)),
    won: () => [523, 659, 784, 1047, 1318].forEach((f, i) => tone('triangle', f, f, .3, .14, i * .13)), over: () => [392, 330, 262].forEach((f, i) => tone('triangle', f, f, .32, .12, i * .18))
  }
  const last = {}
  // Nhạc nền: sáo dẫn, đàn bầu trầm, trống cơm giữ nhịp.
  function compose() {
    const c = start()
    if (next < c.currentTime) next = c.currentTime + .05
    while (next < c.currentTime + .6) {
      const tune = boss ? BOSS_TUNE : TUNE, line = tune[bar % tune.length], beat = boss ? .115 : .14
      line.forEach((step, i) => {
        const at = next + i * beat
        if (step !== null) { tone('triangle', pitch(step, boss ? 220 : 392), pitch(step, boss ? 220 : 392), beat * 1.9, .045, 0, at); if (!boss) tone('sine', pitch(step, 784), pitch(step, 784), beat, .012, 0, at) }
        if (i % 8 === 0) tone('sine', pitch(line[i] ?? 0, 98), pitch(line[i] ?? 0, 98), beat * 6, .08, 0, at)
        if (i % 4 === 0) tone('sine', 150, 60, .11, .11, 0, at)
        if (i % 4 === 2 || boss && i % 2) hiss(.03, .04, 3200, at)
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
