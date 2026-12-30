import { TPS, LAG, compare, matchOf, replay, rider, runBot, statsOf, step, think, botSkill } from './rules.mjs'
// Chạy ván trên trình duyệt. Xe của mình chạy ngay theo phím, máy chủ chạy lại cùng chuỗi phím để xác nhận.
const CATCH = 240 // Số nhịp tối đa mỗi xe được đuổi trong một khung hình.
export function createRun({ config, names, bikes, up, me = 0, level = .5, humans = [me], begin }) {
  const match = matchOf(config)
  const riders = names.map((name, i) => {
    const s = rider(match)
    return { s, name, bike: bikes[i], stats: statsOf(bikes[i], i === me ? up : []), human: humans.includes(i), skill: botSkill(match.seed, i, level),
      last: { x: s.x, y: s.y, a: s.a }, pose: { x: s.x, y: s.y, a: s.a }, off: { x: 0, y: 0, a: 0 } }
  })
  const run = { match, me, riders, begin, tick: 0, level, log: [], trail: new Map(), rejected: 0 }
  const mine = riders[me]
  const mark = r => { r.last = { x: r.s.x, y: r.s.y, a: r.s.a } }
  function drive(mask) {
    const { s } = mine
    if (mask !== (run.log.at(-1)?.[1] ?? s.m)) run.log.push([s.t, mask])
    step(match, mine.stats, s, mask)
    run.trail.set(s.t, s.x)
    run.trail.delete(s.t - 1200)
  }
  run.frame = (now, mask) => {
    const real = Math.max(0, (now - begin()) * TPS / 1000)
    run.tick = Math.floor(real)
    riders.forEach((r, i) => {
      let left = i === me ? Infinity : CATCH
      // Vừa mở lại trang: đoạn đã lỡ chạy không giữ phím, giống cách máy chủ xử lý.
      while (r.s.t < run.tick && !r.s.done && left--) {
        mark(r)
        if (i === me) drive(run.tick - r.s.t > LAG ? 0 : mask)
        else step(match, r.stats, r.s, r.human ? r.s.m : think(match, r.stats, r.s, i, r.skill))
      }
      const part = r.s.done ? 1 : Math.min(1, real - run.tick), { last, off, s } = r
      for (const k of ['x', 'y', 'a']) { off[k] *= .9; r.pose[k] = last[k] + (s[k] - last[k]) * part + off[k] }
    })
  }
  // Gói tin gửi máy chủ: chỉ các phím chưa được xác nhận.
  run.packet = () => {
    const log = run.log.slice(0, 90)
    return { log, to: run.log.length > 90 ? log.at(-1)[0] : mine.s.t }
  }
  run.accept = list => list.forEach((s, i) => {
    const r = riders[i]
    if (!s || !r?.human) return
    if (i !== me) {
      const seen = { ...r.pose }
      r.s = structuredClone(s)
      while (r.s.t < run.tick && !r.s.done && r.s.t < s.t + 200) step(match, r.stats, r.s, s.m)
      mark(r)
      // Kéo dần về chỗ đúng để xe của bạn bè không giật.
      for (const k of ['x', 'y', 'a']) r.off[k] = Math.abs(seen[k] - r.s[k]) < 8 ? seen[k] - r.s[k] : 0
      return
    }
    const known = run.trail.get(s.t)
    if (s.t > r.s.t || s.done && !r.s.done || known !== undefined && known !== s.x) {
      const to = r.s.t
      run.rejected++
      r.s = structuredClone(s)
      replay(match, r.stats, r.s, run.log.filter(e => e[0] >= s.t), to)
      for (const t of run.trail.keys()) if (t > s.t) run.trail.delete(t)
      mark(r)
    }
    // Giữ lại phím cuối trước mốc đã xác nhận để biết đang giữ phím gì.
    const keep = run.log.findLastIndex(e => e[0] <= s.t)
    if (keep > 0) run.log.splice(0, keep)
  })
  run.order = () => riders.map((_, i) => i).sort((a, b) => compare(match.mode, riders[a].s, riders[b].s) || a - b)
  // Chơi một mình: mình xong thì cho máy chạy nốt để xếp hạng.
  run.settle = () => { riders.forEach((r, i) => { if (i !== me) runBot(match, i, level, r.s) }); return riders.map(r => r.s) }
  return run
}
