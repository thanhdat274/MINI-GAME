// Luật Kéo co. Thời gian tính bằng mili giây từ đầu hiệp, đội 0 là Đỏ (bên trái), đội 1 là Xanh.
export const PERFECT = 75   // Lệch tối đa để được Chuẩn
export const GOOD = 160     // Lệch tối đa để được Được
export const SETTLE = 200          // Sau nhịp bao lâu thì chốt lực kéo
export const EDGE = 100     // Khăn qua mốc này là thắng hiệp
export const LIMIT = 60000
const EXTRA = 15000         // Hiệp phụ khi hết giờ mà khăn vẫn ở giữa
const PULL = 4
const force = { perfect: 3, good: 1 }

export const levels = [
  { id: 'easy', name: 'Dễ', note: 'Đối thủ hay lỡ nhịp', perfect: .3, good: .4 },
  { id: 'medium', name: 'Vừa', note: 'Kéo khá đều', perfect: .66, good: .24 },
  { id: 'hard', name: 'Khó', note: 'Hiếm khi sai', perfect: .82, good: .15 }
]

// Sân kéo. pull: khăn dịch xa hay gần, good: sức của cú Được, slip: trượt chân bị lôi ngược bao nhiêu,
// glide: phần đà của nhịp trước còn trôi sang nhịp sau.
export const grounds = {
  yard: { icon: '🏡', name: 'Sân đất', note: 'Chắc chân, luật chuẩn', pull: 1, good: 1, slip: 0, glide: 0 },
  sand: { icon: '🏖️', name: 'Bãi cát', note: 'Lún chân, bấm Được kéo rất yếu', pull: 1, good: .3, slip: 0, glide: 0 },
  mud: { icon: '🐃', name: 'Ruộng bùn', note: 'Kéo nặng, trượt chân bị lôi đi', pull: .75, good: 1, slip: 2, glide: 0 },
  ice: { icon: '🧊', name: 'Sân băng', note: 'Khăn trôi theo đà, dễ trượt', pull: .7, good: 1, slip: 1, glide: .5 }
}
export const cleanGround = id => Object.hasOwn(grounds, id ?? '') ? id : 'yard'

// Giải làng: thắng lần lượt từng đội, thua quá LIVES trận là dừng.
export const LIVES = 2
export const foes = [
  ['Xóm Tre', 'Mới tập kéo', .28, .4], ['Xóm Chợ', 'Khỏe nhưng hay lệch nhịp', .45, .38], ['Đội Bến Thuyền', 'Tay chèo dẻo dai', .6, .28],
  ['Đội Lò Rèn', 'Lực rất đều', .72, .21], ['Vô địch huyện', 'Gần như không sai', .84, .13]
].map(([name, note, perfect, good], i) => ({ id: 'cup' + i, name, note, perfect, good }))
const skill = id => [...levels, ...foes].find(l => l.id === id)
// Sau một trận: { step, lost }. step bằng số đội là đã vô địch.
export const cupNext = ({ step, lost }, won) => won ? { step: step + 1, lost } : { step, lost: lost + 1 }

// Nhịp đặc biệt: 'double' bấm hai lần, 'hold' giữ rồi thả. Động tác sau rơi vào HOLD sau nhịp.
export const HOLD = 240
export const POWER = 1.5     // Nhịp đặc biệt kéo mạnh hơn cho cả hai bên
export const CHARGE = 6     // Số lần Chuẩn để đầy thanh Bung sức
export const BURST = 3       // Bung sức kéo gấp đôi trong bấy nhiêu nhịp
export function kindAt(game, n) {
  if (!game.special || n < 5 || n % 4 !== 1) return 'tap'
  let h = Math.imul(game.special + game.round * 7919 + n * 104729, 2654435761)
  h ^= h >>> 15
  return h & 1 ? 'hold' : 'double'
}
const settleAt = game => beatTime(game.beat) + (kindAt(game, game.beat) === 'tap' ? SETTLE : HOLD + GOOD)

// Nhịp đầu ở giây thứ 3, sau đó nhanh dần từ 1 giây tới 0,6 giây.
export const gap = n => Math.max(600, 1000 - 8 * n)
const times = [3000]
while (times.at(-1) < LIMIT + EXTRA + 5000) times.push(times.at(-1) + gap(times.length - 1))
export const beatTime = n => times[n]
export const END = times[0] - gap(0) + LIMIT

const round = () => ({
  status: 'play', beat: 0, perfects: [0, 0], rope: 0, drift: 0, streak: [0, 0], cheer: [false, false], winner: null, half: [null, null], charge: [0, 0], burst: [0, 0]
})
// special: số bất kỳ khác 0 để có nhịp đặc biệt và Bung sức, 0 là chỉ có nhịp thường.
export function fresh(mode, level, special = 0, ground = 'yard') {
  const size = mode === 'bot' ? 3 : 1
  const blank = () => [0, 1].map(() => Array(size).fill(null))
  return { mode, level, special, ground: cleanGround(ground), size, round: 1, wins: [0, 0], hits: blank(), last: blank(), ...round() }
}
export function nextRound(game) {
  const { hits, last } = fresh(game.mode, game.level, game.special, game.ground)
  return { ...game, ...round(), round: game.round + 1, hits, last }
}

export const judge = off => Math.abs(off) <= PERFECT ? 'perfect' : Math.abs(off) <= GOOD ? 'good' : 'slip'
// Nhịp đầu tiên chưa tới ở thời điểm này.
export function beatAt(time) {
  let n = 0
  while (beatTime(n) <= time) n++
  return n
}

// Người chơi luôn là thành viên đầu của đội. Bấm ngoài cửa sổ nhịp là trượt chân, mất luôn nhịp đang tới.
export function press(game, team, time) {
  const { beat, hits } = game
  const off = time - beatTime(beat)
  if (game.status !== 'play' || hits[team][0] || off < -gap(Math.max(0, beat - 1))) return game
  const kind = kindAt(game, beat)
  if (kind === 'tap') return mark(game, team, judge(off))
  if (game.half[team] === null) {
    const hit = judge(off)
    return hit === 'slip' ? mark(game, team, hit) : { ...game, half: game.half.map((v, t) => t === team ? hit : v) }
  }
  return kind === 'double' ? finish(game, team, off) : game
}
function mark(game, team, hit) {
  return { ...game, hits: game.hits.map((list, t) => t === team ? [hit, ...list.slice(1)] : list) }
}
// Cả hai động tác đều Chuẩn mới được Chuẩn.
function finish(game, team, off) {
  const hit = judge(off - HOLD)
  return mark(game, team, hit === 'perfect' ? game.half[team] : hit)
}
// Thả tay ở nhịp giữ.
export function release(game, team, time) {
  if (game.status !== 'play' || game.half[team] === null || game.hits[team][0] || kindAt(game, game.beat) !== 'hold') return game
  return finish(game, team, time - beatTime(game.beat))
}
export function burst(game, team) {
  if (game.status !== 'play' || !game.special || game.charge[team] < CHARGE || game.burst[team]) return game
  return { ...game, charge: game.charge.map((n, t) => t === team ? 0 : n), burst: game.burst.map((n, t) => t === team ? BURST : n) }
}

// Sân trơn thì nửa số lần lỡ nhịp của máy là trượt chân, cho công bằng với người bấm.
export function roll({ perfect, good }, random, ground) {
  const n = random()
  return n < perfect ? 'perfect' : n < perfect + good ? 'good' : grounds[ground]?.slip && n > (1 + perfect + good) / 2 ? 'slip' : 'miss'
}
// Đồng đội máy bắt nhịp theo bạn: bạn càng bấm Chuẩn liên tiếp, họ càng kéo đều.
export const mate = streak => ({ perfect: .35 + .1 * Math.min(5, streak), good: .15 + .07 * (5 - Math.min(5, streak)) })

function settle(game, random) {
  const streak = game.streak.map((n, t) => {
    const hit = game.hits[t][0]
    return hit === 'perfect' ? n + 1 : hit === 'good' ? n : 0
  })
  const last = game.hits.map((list, t) => list.map((hit, i) => {
    if (game.mode === 'bot' && (t || i)) return roll(t ? skill(game.level) : mate(streak[0]), random, game.ground)
    return hit || 'miss'
  }))
  if (!game.special) return { ...resolve(game, last), streak }
  if (game.mode === 'bot') game = burst(game, 1) // Máy bung sức ngay khi đầy.
  const power = kindAt(game, game.beat) === 'tap' ? 1 : POWER
  const next = resolve(game, last, game.burst.map(n => power * (n ? 2 : 1)))
  return { ...next, streak, half: [null, null], burst: game.burst.map(n => Math.max(0, n - 1)),
    charge: game.charge.map((n, t) => game.burst[t] ? n : Math.min(CHARGE, n + (last[t][0] === 'perfect' ? 1 : 0))) }
}

// Kéo khăn theo kết quả một nhịp của mọi người: last[đội][người].
export function resolve(game, last, boost = [1, 1]) {
  const { pull, good, slip, glide } = grounds[cleanGround(game.ground)]
  const power = { perfect: force.perfect, good: force.good * good, slip: -slip }
  const cheer = last.map(list => list.length > 1 && list.every(hit => hit === 'perfect'))
  const [red, blue] = last.map((list, t) =>
    list.reduce((sum, hit) => sum + (power[hit] || 0), 0) / list.length * (cheer[t] ? 1.5 : 1) * boost[t])
  const drift = Math.round(((blue - red) * PULL * pull + glide * (game.drift || 0)) * 100) / 100
  const rope = Math.max(-EDGE, Math.min(EDGE, Math.round((game.rope + drift) * 100) / 100))
  const beat = game.beat + 1
  const perfects = last.map((team, i) => (game.perfects?.[i] || 0) + Number(team[0] === 'perfect'))
  const next = { ...game, beat, rope, drift, last, cheer, perfects, hits: last.map(list => list.map(() => null)) }
  const late = beatTime(beat) > END
  if (Math.abs(rope) < EDGE && !(late && (rope || beatTime(beat) > END + EXTRA))) return next
  const winner = rope < 0 ? 0 : rope > 0 ? 1 : null
  const wins = game.wins.map((n, t) => n + (t === winner ? 1 : 0))
  return { ...next, winner, wins, status: wins.includes(2) ? 'over' : 'between' }
}

// Chốt mọi nhịp đã qua. Không có gì mới thì trả lại đúng ván cũ.
export function advance(game, time, random = Math.random) {
  while (game.status === 'play' && time >= settleAt(game)) game = settle(game, random)
  return game
}
