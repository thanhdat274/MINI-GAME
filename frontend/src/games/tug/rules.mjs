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

// Nhịp đầu ở giây thứ 3, sau đó nhanh dần từ 1 giây tới 0,6 giây.
export const gap = n => Math.max(600, 1000 - 8 * n)
const times = [3000]
while (times.at(-1) < LIMIT + EXTRA + 5000) times.push(times.at(-1) + gap(times.length - 1))
export const beatTime = n => times[n]
export const END = times[0] - gap(0) + LIMIT

const round = () => ({
  status: 'play', beat: 0, rope: 0, streak: [0, 0], cheer: [false, false], winner: null
})
export function fresh(mode, level) {
  const size = mode === 'bot' ? 3 : 1
  const blank = () => [0, 1].map(() => Array(size).fill(null))
  return { mode, level, size, round: 1, wins: [0, 0], hits: blank(), last: blank(), ...round() }
}
export function nextRound(game) {
  const { hits, last } = fresh(game.mode, game.level)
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
  const hit = judge(off)
  return { ...game, hits: hits.map((list, t) => t === team ? [hit, ...list.slice(1)] : list) }
}

export function roll({ perfect, good }, random) {
  const n = random()
  return n < perfect ? 'perfect' : n < perfect + good ? 'good' : 'miss'
}
// Đồng đội máy bắt nhịp theo bạn: bạn càng bấm Chuẩn liên tiếp, họ càng kéo đều.
export const mate = streak => ({ perfect: .35 + .1 * Math.min(5, streak), good: .15 + .07 * (5 - Math.min(5, streak)) })

function settle(game, random) {
  const streak = game.streak.map((n, t) => {
    const hit = game.hits[t][0]
    return hit === 'perfect' ? n + 1 : hit === 'good' ? n : 0
  })
  const last = game.hits.map((list, t) => list.map((hit, i) => {
    if (game.mode === 'bot' && (t || i)) return roll(t ? levels.find(l => l.id === game.level) : mate(streak[0]), random)
    return hit || 'miss'
  }))
  return { ...resolve(game, last), streak }
}

// Kéo khăn theo kết quả một nhịp của mọi người: last[đội][người].
export function resolve(game, last) {
  const cheer = last.map(list => list.length > 1 && list.every(hit => hit === 'perfect'))
  const [red, blue] = last.map((list, t) =>
    list.reduce((sum, hit) => sum + (force[hit] || 0), 0) / list.length * (cheer[t] ? 1.5 : 1))
  const rope = Math.max(-EDGE, Math.min(EDGE, Math.round((game.rope + (blue - red) * PULL) * 100) / 100))
  const beat = game.beat + 1
  const next = { ...game, beat, rope, last, cheer, hits: last.map(list => list.map(() => null)) }
  const late = beatTime(beat) > END
  if (Math.abs(rope) < EDGE && !(late && (rope || beatTime(beat) > END + EXTRA))) return next
  const winner = rope < 0 ? 0 : rope > 0 ? 1 : null
  const wins = game.wins.map((n, t) => n + (t === winner ? 1 : 0))
  return { ...next, winner, wins, status: wins.includes(2) ? 'over' : 'between' }
}

// Chốt mọi nhịp đã qua. Không có gì mới thì trả lại đúng ván cũ.
export function advance(game, time, random = Math.random) {
  while (game.status === 'play' && time >= beatTime(game.beat) + SETTLE) game = settle(game, random)
  return game
}
