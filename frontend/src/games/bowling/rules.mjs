// Luật Bowling và vật lý của bóng, ky. Máy chủ chạy lại đúng tệp này để chấm điểm.
// Phần mô phỏng chỉ dùng + - * / và Math.sqrt với bước thời gian cố định, nên máy nào cũng ra cùng kết quả.

// Đơn vị là mét. x: ngang đường băng, z: từ vạch ném tới giàn ky.
export const LANE = 0.525          // Nửa bề rộng đường băng.
export const HEAD = 18.29          // Từ vạch ném tới ky số 1.
export const GUTTER = LANE + 0.115 // Tâm rãnh.
export const BALL = 0.108, PIN = 0.06
const WALL = LANE + 0.23, PIT = HEAD + 1.5
const OIL = 10.5                   // Qua chỗ này đường băng hết dầu, bóng xoáy bắt đầu cong.
const GAP = 0.3048, ROW = 0.264
export const SPOTS = [
  [0, 0], [-0.5, 1], [0.5, 1], [-1, 2], [0, 2], [1, 2], [-1.5, 3], [-0.5, 3], [0.5, 3], [1.5, 3]
].map(([x, row]) => [x * GAP, HEAD + row * ROW])
export const ALL = 1023
export const MOVE = 0.42, AIM = 0.06, MIN_POWER = 0.2
export const SECONDS = 30          // Thời gian cho một lần ném.
export const SWEET = [0.72, 0.88]  // Vùng lực đẹp trên thanh lực.
export const LENGTHS = [[10, '10 lượt', 'Ván chuẩn'], [5, '5 lượt', 'Ván nhanh'], [3, '3 lượt', 'Chớp nhoáng']]
export const LEVELS = [{ id: 'easy', name: 'Dễ' }, { id: 'medium', name: 'Vừa' }, { id: 'hard', name: 'Khó' }]

export const countOf = mask => { let n = 0; for (let m = mask; m; m &= m - 1) n++; return n }
export const maskOf = pins => pins.reduce((m, p) => m | 1 << (p - 1), 0)
export const standingPins = mask => SPOTS.map((_, i) => i + 1).filter(p => mask & 1 << (p - 1))

const clamp = (v, m) => Math.max(-m, Math.min(m, v))
const round = v => Math.round(v * 10000) / 10000
// Cú ném: x chỗ đứng, a hướng (độ lệch ngang trên mỗi mét), p lực 0–1, s xoáy −1…1. Sai kiểu thì trả null.
export function cleanShot(shot) {
  if (!shot || ![shot.x, shot.a, shot.p, shot.s].every(v => typeof v === 'number' && Number.isFinite(v))) return null
  if (shot.p < MIN_POWER || shot.p > 1) return null
  return { x: round(clamp(shot.x, MOVE)) + 0, a: round(clamp(shot.a, AIM * 1.3)) + 0, p: round(shot.p), s: round(clamp(shot.s, 1)) + 0 }
}
export const speedOf = p => 5.2 + 4.2 * p

const DT = 1 / 240, KEEP = 4       // Giữ lại 60 hình mỗi giây để diễn.
const BALL_MASS = 6.4, PIN_MASS = 1.5

// Chạy một cú ném vào các ky đang đứng.
// Trả về { left, gutter, hitAt, frames, falls }. frames[i] = [bóng x, bóng z, rồi x, z của từng ky].
export function simulate(standing, shot, keep = false) {
  const ball = { x: shot.x, z: 0, vx: 0, vz: speedOf(shot.p), r: BALL, m: BALL_MASS, live: true }
  ball.vx = shot.a * ball.vz
  const pins = SPOTS.map(([x, z], i) => ({ x, z, vx: 0, vz: 0, r: PIN, m: PIN_MASS, live: Boolean(standing & 1 << i), fell: false }))
  const frames = [], falls = Array(10).fill(null)
  let gutter = false, hitAt = null, still = 0
  for (let step = 0; step < 240 * 9; step++) {
    if (keep && step % KEEP === 0) {
      const row = [ball.x, ball.z]
      for (const p of pins) row.push(p.x, p.z)
      frames.push(row)
    }
    if (ball.live) {
      if (!gutter && ball.z > OIL && ball.z < HEAD + 1) ball.vx += shot.s * 1.25 * DT
      ball.x += ball.vx * DT
      ball.z += ball.vz * DT
      if (!gutter && ball.z < HEAD + 0.95 && (ball.x > LANE || ball.x < -LANE)) { gutter = ball.z < HEAD - 0.2; ball.lost = true }
      if (ball.lost) { ball.x = ball.x > 0 ? GUTTER : -GUTTER; ball.vx = 0 }
      if (ball.z > PIT) ball.live = false
      if (ball.vz < 0.3) ball.vz = 0.3
    }
    if (ball.z < HEAD - 0.4) continue
    let moving = ball.live
    for (let i = 0; i < 10; i++) {
      const p = pins[i]
      if (!p.live || !p.fell) continue
      const v = Math.sqrt(p.vx * p.vx + p.vz * p.vz)
      if (v > 0.02) {
        const k = Math.max(0, 1 - 2.6 * DT / v)   // Ma sát khi ky trượt.
        p.vx *= k; p.vz *= k
        p.x += p.vx * DT; p.z += p.vz * DT
        moving = true
      }
      // Ky ngã nằm ngang nên với xa hơn ky đứng.
      if (p.r < 0.115) p.r += 0.35 * DT
      if (p.x > WALL || p.x < -WALL) { p.x = p.x > 0 ? WALL : -WALL; p.vx *= -0.55 }
      if (p.z > PIT) p.live = false
    }
    for (let i = 0; i < 10; i++) {
      const p = pins[i]
      if (!p.live) continue
      if (ball.live && !ball.lost && hit(ball, p, 0.62) && hitAt === null) hitAt = step * DT
      for (let j = i + 1; j < 10; j++) if (pins[j].live && (p.fell || pins[j].fell)) hit(p, pins[j], 0.68)
      if (!p.fell && p.vx * p.vx + p.vz * p.vz > 0) topple(p, i, step)
    }
    for (let i = 0; i < 10; i++) if (!pins[i].fell && pins[i].vx * pins[i].vx + pins[i].vz * pins[i].vz > 0) topple(pins[i], i, step)
    still = moving ? 0 : still + 1
    if (still > 60) break
  }
  function topple(p, i, step) {
    const v = Math.sqrt(p.vx * p.vx + p.vz * p.vz)
    if (v < 0.22) { p.vx = p.vz = 0; return }     // Chạm nhẹ: ky lắc rồi đứng yên.
    p.fell = true
    falls[i] = { t: step * DT, x: p.vx / v, z: p.vz / v }
  }
  let left = 0
  pins.forEach((p, i) => { if (standing & 1 << i && !p.fell) left |= 1 << i })
  return { left, gutter, hitAt, frames, falls, step: DT * KEEP }
}
function hit(a, b, bounce) {
  const dx = b.x - a.x, dz = b.z - a.z, reach = a.r + b.r, d2 = dx * dx + dz * dz
  if (d2 >= reach * reach || d2 === 0) return false
  const d = Math.sqrt(d2), nx = dx / d, nz = dz / d
  const speed = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
  if (speed <= 0) return false
  const push = (1 + bounce) * speed / (1 / a.m + 1 / b.m)
  a.vx -= push / a.m * nx; a.vz -= push / a.m * nz
  b.vx += push / b.m * nx; b.vz += push / b.m * nz
  return true
}
// Đường bóng lăn khi chưa chạm ky, để vẽ vạch ngắm.
export function pathOf(shot, until = 12, points = 24) {
  const v = speedOf(shot.p), list = []
  for (let i = 0; i <= points; i++) {
    const z = until * i / points, late = Math.max(0, z - OIL) / v
    list.push([shot.x + shot.a * z + shot.s * 0.625 * late * late, z])
  }
  return list
}

// ---- Tính điểm ----
const sum = list => list.reduce((a, b) => a + b, 0)
export const frameDone = (frame, last) => last ? frame.length === 3 || (frame.length === 2 && sum(frame) < 10) : frame[0] === 10 || frame.length === 2
// Điểm cộng dồn sau từng lượt. Lượt còn chờ điểm thưởng thì là null.
export function runningScores(sheet, frames) {
  const rolls = sheet.flat(), out = []
  let at = 0, total = 0
  for (let f = 0; f < sheet.length; f++) {
    const frame = sheet[f], last = f === frames - 1
    const need = last ? (frameDone(frame, true) ? frame.length : 99) : frame[0] === 10 ? 3 : frame.length === 2 ? (sum(frame) === 10 ? 3 : 2) : 99
    if (at + need > rolls.length) { out.push(null); at += frame.length; total = null; continue }
    if (total !== null) total += sum(rolls.slice(at, at + need))
    out.push(total)
    at += frame.length
  }
  return out
}
// Điểm hiện có, tính cả lượt chưa xong.
export function totalOf(sheet) {
  const rolls = sheet.flat()
  let at = 0, total = 0
  sheet.forEach(frame => {
    total += sum(frame)
    // Lượt cuối của ván không cộng thưởng; các lượt sau chưa có thì cũng không có gì để cộng.
    const next = rolls.slice(at + frame.length)
    if (frame.length === 1 && frame[0] === 10) total += sum(next.slice(0, 2))
    else if (frame.length === 2 && sum(frame) === 10 && frame[0] !== 10) total += sum(next.slice(0, 1))
    at += frame.length
  })
  return total
}
// Ký hiệu trên bảng điểm: X, /, –, số.
export function marksOf(frame) {
  return frame.map((n, i) => {
    const fresh = i === 0 || (i === 1 && frame[0] === 10) || (i === 2 && (frame[1] === 10 || frame[0] + frame[1] === 10) && !(frame[0] === 10 && frame[1] < 10))
    if (n === 10 && fresh) return 'X'
    if (!fresh && n + frame[i - 1] === 10) return '/'
    return n ? String(n) : '–'
  })
}
export const strikesOf = sheet => sheet.flatMap(marksOf).filter(m => m === 'X').length
export const sparesOf = sheet => sheet.flatMap(marksOf).filter(m => m === '/').length

export const newMatch = ({ players = 1, frames = 10, first = 0 } = {}) => ({
  players, frames, first, sheet: Array.from({ length: players }, () => []), out: Array(players).fill(false),
  turn: first, standing: ALL, n: 0, done: false, winners: []
})
export const finished = (match, p) => { const s = match.sheet[p]; return s.length === match.frames && frameDone(s.at(-1), true) }
// Lượt đang ném của một người, đếm từ 0.
export function frameAt(match, p = match.turn) {
  const s = match.sheet[p]
  return s.length && !frameDone(s.at(-1), s.length === match.frames) ? s.length - 1 : Math.min(s.length, match.frames - 1)
}
// Lần ném này có đủ 10 ky mới dựng hay không.
export const freshRack = match => match.standing === ALL

function pass(match) {
  for (let i = 1; i <= match.players; i++) {
    const p = (match.turn + i) % match.players
    if (!match.out[p] && !finished(match, p)) return { ...match, turn: p, standing: ALL }
  }
  return close(match)
}
function close(match) {
  const points = match.sheet.map((s, p) => match.out[p] ? -1 : totalOf(s)), best = Math.max(...points)
  return { ...match, done: true, winners: points.flatMap((n, p) => n === best && n >= 0 ? [p] : []) }
}
// Một người rời ván.
export function dropOut(match, p) {
  if (match.done || match.out[p]) return match
  const next = { ...match, out: match.out.map((o, i) => o || i === p) }
  return next.out.filter(o => !o).length < 2 ? close(next) : next.turn === p ? pass(next) : next
}
const near = (a, b) => { const x = SPOTS[a][0] - SPOTS[b][0], z = SPOTS[a][1] - SPOTS[b][1]; return x * x + z * z < 0.32 * 0.32 }
// Ky còn lại bị tách rời, ky số 1 đã ngã.
export function isSplit(mask) {
  const pins = standingPins(mask).map(p => p - 1)
  if (pins.length < 2 || mask & 1) return false
  const seen = [pins[0]]
  for (const at of seen) for (const p of pins) if (!seen.includes(p) && near(at, p)) seen.push(p)
  return seen.length < pins.length
}
// Ném một bóng. shot là null khi hết giờ. Trả về null nếu cú ném không hợp lệ.
export function bowl(match, shot, keep = false) {
  if (match.done) return null
  const clean = shot === null ? null : cleanShot(shot)
  if (shot !== null && !clean) return null
  const by = match.turn, before = match.standing
  const sim = clean && simulate(before, clean, keep), left = sim ? sim.left : before
  const f = frameAt(match), last = f === match.frames - 1
  // Bóng trước trượt cả 10 ky thì ky vẫn đủ nhưng đây là bóng thứ hai: đổ hết là spare, không phải strike.
  const down = countOf(before) - countOf(left), fresh = before === ALL && match.sheet[by][f]?.at(-1) !== 0
  const sheet = match.sheet.map((s, p) => p !== by ? s : s.length > f ? s.map((frame, i) => i === f ? [...frame, down] : frame) : [...s, [down]])
  const frame = sheet[by][f]
  let next = { ...match, sheet, n: match.n + 1, standing: left || ALL }
  if (frameDone(frame, last)) next = pass(next)
  return { match: next, by, sim, shot: clean, before, left, down,
    kind: !left ? (fresh ? 'strike' : 'spare') : !clean ? 'late' : !down ? (sim.gutter ? 'gutter' : 'zero') : fresh && isSplit(left) ? 'split' : 'open' }
}
export const KINDS = { strike: 'STRIKE!', spare: 'SPARE!', split: 'Ky tách đôi!', gutter: 'Rơi rãnh', zero: 'Trượt ky', late: 'Hết giờ' }
export const labelOf = res => KINDS[res.kind] || res.down + ' ky'

// ---- Máy ném ----
const NOISE = { easy: [0.019, 0.16], medium: [0.0085, 0.09], hard: [0.0026, 0.035] }
const bell = random => (random() + random() + random() + random() - 2) * 1.7
// Máy thử nhiều đường ném trong đầu, chọn đường đổ nhiều ky nhất rồi ném lệch đi tùy trình độ.
export function botShot(standing, level, random = Math.random) {
  const [spread, power] = NOISE[level]
  const targets = standing === ALL ? [0.06] : standingPins(standing).flatMap(p => [-0.09, 0, 0.09].map(d => SPOTS[p - 1][0] + d))
  let best = null
  for (const target of targets) for (const s of standing === ALL ? [-0.5, -0.4] : [0, -0.35]) for (const x of [0.25, 0]) for (const nudge of [-0.03, 0, 0.03]) {
    const p = 0.8, late = (HEAD - OIL) / speedOf(p)
    const shot = cleanShot({ x, a: (target + nudge - x - s * 0.625 * late * late) / HEAD, p, s })
    const down = countOf(standing) - countOf(simulate(standing, shot).left)
    if (!best || down > best.down) best = { shot, down }
  }
  const { shot } = best
  return cleanShot({ ...shot, a: shot.a + bell(random) * spread, p: Math.max(0.35, Math.min(1, shot.p + bell(random) * power)) })
}

// ---- Thử thách dọn ky ----
export const TRIES = 3
export const STAGES = [
  { id: 'one', name: 'Ky đầu', pins: [1], hint: 'Đứng giữa, ngắm thẳng.' },
  { id: 'seven', name: 'Góc trái', pins: [7], hint: 'Đứng lệch phải, ngắm chéo sang trái.' },
  { id: 'ten', name: 'Góc phải', pins: [10], hint: 'Đứng lệch trái, ngắm chéo sang phải.' },
  { id: 'pair', name: 'Hàng dọc', pins: [2, 8], hint: 'Ném thật thẳng để bóng đi xuyên hai ky.' },
  { id: 'baby', name: 'Tách nhỏ', pins: [3, 10], hint: 'Chạm mép phải ky 3, bóng đi tiếp tới ky 10.' },
  { id: 'baby2', name: 'Tách nhỏ trái', pins: [2, 7], hint: 'Chạm mép trái ky 2, bóng đi tiếp tới ky 7.' },
  { id: 'bucket', name: 'Cái xô', pins: [2, 4, 5, 8], hint: 'Chạm ky 2 hơi lệch phải.' },
  { id: 'fence', name: 'Hàng rào', pins: [1, 2, 4, 7], hint: 'Chạm mép trái ky 1 để các ky đẩy nhau.' },
  { id: 'side', name: 'Cạnh nhau', pins: [5, 6], hint: 'Cho bóng lọt vào giữa hai ky.' },
  { id: 'tail', name: 'Ba góc', pins: [3, 6, 7, 10], hint: 'Cần một cú rất mạnh và chính xác.' },
  { id: 'wide', name: 'Tách rộng', pins: [5, 7], hint: 'Chạm mép phải ky 5 để nó văng sang trái.' },
  { id: 'big', name: 'Tách lớn', pins: [4, 7, 10], hint: 'Chạm mép ky 4 để nó bay ngang sang ky 10.' }
]
export const stageStars = tries => Math.max(1, TRIES + 1 - tries)

// ---- Dọn ky lẻ: thế ky ngẫu nhiên, mỗi thế ném một lần, trượt ba lần thì dừng ----
export const LIVES = 3
const RACKS = [
  [[1], [5], [3], [2], [7], [10], [8], [9]],
  [[2, 8], [3, 9], [1, 3], [1, 2], [4, 7], [6, 10], [3, 6], [2, 4]],
  [[2, 4, 5], [3, 5, 6], [6, 9, 10], [4, 7, 8], [1, 2, 4], [1, 3, 6], [3, 10], [2, 7], [2, 4, 5, 8], [3, 5, 6, 9]],
  [[1, 2, 4, 7], [1, 3, 6, 10], [3, 6, 7, 10], [5, 6], [4, 5], [5, 7], [5, 10], [3, 6, 9, 10], [2, 4, 7, 8]],
  [[4, 7, 10], [6, 7, 10], [1, 2, 4, 10], [1, 3, 6, 7], [2, 4, 5, 7, 8], [3, 5, 6, 9, 10], [4, 7, 9], [6, 8, 10]]
]
// Càng dọn nhiều thế ky càng khó: cứ ba thế lên một bậc, thỉnh thoảng cho một thế dễ hơn để thở.
export const tierOf = cleared => Math.min(RACKS.length - 1, Math.floor(cleared / 3))
export function spareRack(cleared, random = Math.random, last = null) {
  const tier = Math.max(0, tierOf(cleared) - (random() < 0.25 ? 1 : 0)), list = RACKS[tier].filter(r => String(r) !== String(last))
  return list[Math.floor(random() * list.length)]
}
// Thế khó đáng nhiều điểm hơn, dọn liền mạch được thưởng thêm, tối đa 5.
export const sparePoints = (pins, run) => 10 + (RACKS.findIndex(t => t.includes(pins)) + 1) * 5 + Math.min(5, run) * 2
