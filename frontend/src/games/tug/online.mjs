// Phần luật của phòng online, dùng chung cho máy chủ và trình duyệt.
// Mỗi người gửi một chuỗi, mỗi ký tự là kết quả một nhịp. Có đủ các chuỗi thì máy nào cũng tính ra cùng một ván.
import { GOOD, SETTLE, beatAt, beatTime, fresh, gap, judge, levels, resolve, roll } from './rules.mjs'

export const WAIT = 3000      // Chờ kết quả một nhịp tối đa bấy lâu, quá thì tính là lỡ.
export const TEAM = 4          // Mỗi đội nhiều nhất bấy nhiêu người.
export const ROUNDS = 5       // Hòa mãi thì dừng ở hiệp này.
const EARLY = 100             // Đồng hồ hai bên lệch chút ít.
const names = { p: 'perfect', g: 'good', s: 'slip', m: 'miss' }
export const hitName = letter => names[letter]

// Nhịp đã chốt mà không bấm thì ghi là lỡ.
export function fill(mine, time) {
  while (time >= beatTime(mine.length) + SETTLE) mine += 'm'
  return mine
}
// Bấm nút: trả về chuỗi mới, hoặc chuỗi cũ nếu nhịp này đã bấm hay chưa tới lúc.
export function tap(mine, time) {
  mine = fill(mine, time)
  const n = mine.length
  if (n ? time < beatTime(n - 1) + SETTLE : time < beatTime(0) - gap(0)) return mine
  return mine + judge(time - beatTime(n))[0]
}
export const streakOf = mine => mine.match(/[pg]*$/)[0].replaceAll('g', '').length

// Máy chủ nhận thêm nhịp mới: không sửa nhịp cũ, không nhận nhịp chưa tới, nhịp gửi quá trễ thành lỡ.
export function accept(old, sent, time) {
  let out = old
  for (let n = old.length; n < sent.length && time >= beatTime(n) - GOOD - EARLY; n++)
    out += time <= beatTime(n) + WAIT && names[sent[n]] ? sent[n] : 'm'
  return out
}

// Số ngẫu nhiên cố định theo ván, hiệp, nhịp và ghế, để máy nào cũng thấy đồng đội máy kéo như nhau.
function chance(...parts) {
  let h = 2166136261
  for (const c of parts.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ h >>> 16, 2246822507)
  h = Math.imul(h ^ h >>> 13, 3266489909)
  return ((h ^ h >>> 16) >>> 0) / 4294967296
}

// Tính lại hiệp từ đầu tới `time`. roster: [{ pid, team, gone }], pid null là máy, gone là nhịp mà máy vào kéo thay.
export function replay({ seed, round, size, level, ground, roster }, hits, time, wait = WAIT) {
  const skill = levels.find(l => l.id === level)
  const sides = [0, 1].map(team => roster.map((p, seat) => ({ ...p, seat })).filter(p => p.team === team))
  const blank = () => sides.map(list => list.map(() => null))
  let game = { ...fresh('online', level, 0, ground), size, round, hits: blank(), last: blank() }
  const bot = (p, n) => !p.pid || (p.gone !== null && n >= p.gone)
  for (let n = 0; game.status === 'play' && time >= beatTime(n) + SETTLE; n++) {
    if (time < beatTime(n) + wait && sides.flat().some(p => !bot(p, n) && !(hits[p.pid]?.length > n))) break
    game = resolve(game, sides.map(list => list.map(p => bot(p, n)
      ? roll(skill, () => chance(seed, round, n, p.seat), ground) : names[hits[p.pid]?.[n]] || 'miss')))
  }
  return game
}
export { beatAt }
