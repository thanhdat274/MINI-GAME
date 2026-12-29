// Luật Bắn cung, dùng chung cho máy chủ và trình duyệt.
// Mọi khoảng cách trên bia tính theo bán kính mặt bia: tâm là (0, 0), mép ngoài vòng 1 là 1.

// drift: mũi tên dạt bao nhiêu khi gió 1 m/s. flight: giây bay. sway: độ rung tay.
export const RANGES = [
  { id: 'r18', name: '18 m', note: 'Trong nhà, không gió', face: 'Bia 40 cm', meters: 18, gust: 0, drift: 0, flight: 0.5, sway: 0.085 },
  { id: 'r50', name: '50 m', note: 'Ngoài trời, gió nhẹ', face: 'Bia 122 cm', meters: 50, gust: 2.5, drift: 0.06, flight: 0.9, sway: 0.1 },
  { id: 'r70', name: '70 m', note: 'Olympic, gió mạnh', face: 'Bia 122 cm', meters: 70, gust: 4, drift: 0.09, flight: 1.2, sway: 0.115 },
  { id: 'move', name: 'Bia chạy', note: '30 m, phải bắn đón', face: 'Bia 80 cm', meters: 30, gust: 1, drift: 0.04, flight: 0.6, sway: 0.085, move: { reach: 1.3, period: 6 } }
]
export const RULES = [
  ['set', 'Đấu hiệp', 'Olympic, chạm 6 điểm là thắng'],
  ['total', 'Cộng điểm', '15 mũi, ai nhiều điểm hơn thắng']
]
export const LEVELS = [
  { id: 'easy', name: 'Dễ', spread: 0.27 },
  { id: 'medium', name: 'Vừa', spread: 0.17 },
  { id: 'hard', name: 'Khó', spread: 0.1 }
]
// Sự nghiệp: đi từ sân làng tới Olympic, thắng chặng trước mới mở chặng sau. spread là độ tản của đối thủ.
export const CAREER = [
  { id: 'san-lang', place: 'Sân làng', icon: '👦', foe: 'Tí', range: 'r18', rule: 'total', spread: 0.42, note: 'Tí mới tập bắn tuần trước.' },
  { id: 'hoi-lang', place: 'Hội làng', icon: '👵', foe: 'Bà Năm', range: 'r18', rule: 'set', spread: 0.34, note: 'Bà Năm bắn hội mười năm rồi.' },
  { id: 'bai-san', place: 'Bãi săn', icon: '🧔', foe: 'Bác thợ săn', range: 'move', rule: 'total', spread: 0.33, note: 'Bia chạy qua lại, nhớ bắn đón.' },
  { id: 'huyen', place: 'Giải huyện', icon: '👩', foe: 'Chị Hoa', range: 'r50', rule: 'set', spread: 0.28, note: 'Lần đầu ra sân có gió.' },
  { id: 'tinh', place: 'Giải tỉnh', icon: '👨‍🏫', foe: 'Thầy Minh', range: 'r50', rule: 'total', spread: 0.24, note: 'Thầy bắn đều, đừng để hụt mũi nào.' },
  { id: 'dem-hoi', place: 'Đêm hội bia chạy', icon: '🤹', foe: 'Anh xiếc', range: 'move', rule: 'set', spread: 0.21, note: 'Anh xiếc quen bắn đồ vật đang bay.' },
  { id: 'quoc-gia', place: 'Giải quốc gia', icon: '🥇', foe: 'Nhà vô địch Lan', range: 'r70', rule: 'set', spread: 0.19, note: 'Bia 70 m, gió mạnh.' },
  { id: 'sea-games', place: 'SEA Games', icon: '🐘', foe: 'Somchai', range: 'r50', rule: 'set', spread: 0.15, note: 'Đối thủ gần như không bắn hụt.' },
  { id: 'the-gioi', place: 'Cúp thế giới', icon: '🦅', foe: 'Eagle Kim', range: 'r70', rule: 'total', spread: 0.13, note: 'Một mũi lệch gió là đủ thua.' },
  { id: 'olympic', place: 'Chung kết Olympic', icon: '🏅', foe: 'Huyền thoại Seo', range: 'r70', rule: 'set', spread: 0.1, note: 'Trận cuối, tranh huy chương vàng!' }
]
// Thắng được 1 sao, trung bình mỗi mũi từ 8 điểm được 2 sao, từ 9 điểm được 3 sao.
export function careerStars(match) {
  if (!match.done || match.winner !== 0) return 0
  const hits = match.ends.filter(end => !end.off).flatMap(end => end.hits[0])
  const average = sum(hits) / hits.length
  return average >= 9 ? 3 : average >= 8 ? 2 : 1
}
export const ARROWS = 3        // Mũi mỗi hiệp.
export const ENDS = 5          // Số hiệp trước khi bắn phân định.
export const SECONDS = 20      // Giờ cho một mũi.
export const DRAW = 900        // Mili giây để kéo hết cung.
export const MIN_POWER = 0.6   // Kéo chưa tới mức này mà thả thì chỉ là hạ cung.
export const SHAFT = 0.012     // Nửa bề dày thân tên: chạm vạch thì được điểm vòng cao hơn.
export const PERFECT = ARROWS * ENDS * 10
const TIRED = 3500, REACH = 6

// Thể thức: size là số người mỗi bên. Đấu đội bắn 4 hiệp, mỗi đội 4 mũi một hiệp, chạm 5 điểm hiệp là thắng.
const FORMS = { 1: { arrows: ARROWS, ends: ENDS, goal: 6 }, 2: { arrows: 4, ends: 4, goal: 5 } }
export const formOf = size => FORMS[size] || FORMS[1]
export const ruleNote = (rule, size) => size === 2 ? rule === 'set' ? 'Olympic, đội chạm 5 điểm là thắng' : '16 mũi, đội nhiều điểm hơn thắng'
  : RULES.find(([id]) => id === rule)[2]
const needOf = (match, end) => end.off ? match.size : formOf(match.size).arrows

export const rangeOf = id => RANGES.find(r => r.id === id)

// Số ngẫu nhiên cố định theo ván và mũi tên, để hai máy thấy cùng một cơn gió.
export function chance(...parts) {
  let h = 2166136261
  for (const c of parts.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ h >>> 16, 2246822507)
  h = Math.imul(h ^ h >>> 13, 3266489909)
  return ((h ^ h >>> 16) >>> 0) / 4294967296
}

// Gió ngang, dương là thổi sang phải. Hai người bắn cùng lượt mũi thì gặp cùng một cơn gió.
export function windOf({ range, seed, rule, n }) {
  const { gust } = rangeOf(range), pair = rule === 'solo' ? n : n >> 1
  const steady = chance(seed, 'gió') * 2 - 1, now = chance(seed, 'gió', pair) * 2 - 1
  return Math.round(gust * (steady * 0.55 + now * 0.45) * 10) / 10
}
// Lúc giương cung tầm ngắm luôn lệch khỏi tâm, người chơi phải tự đưa về.
export function startAim({ seed, n }) {
  const angle = chance(seed, 'ngắm', n) * Math.PI * 2
  return { x: Math.cos(angle) * 1.1, y: Math.sin(angle) * 0.9 }
}

export const powerAt = held => 0.3 + 0.7 * Math.min(1, Math.max(0, held / DRAW))
// Tay rung khi vừa kéo, vững dần, giữ quá lâu thì mỏi và rung mạnh.
export function swayAt(range, held, seed = 0) {
  const full = Math.max(0, held - DRAW)
  const size = rangeOf(range).sway * (1 - 0.6 * Math.min(1, full / 900) + 0.5 * Math.min(4, Math.max(0, full - TIRED) / 1000))
  const t = held / 1000, a = seed * 6.28
  return { x: size * (0.65 * Math.sin(t * 2.3 + a) + 0.35 * Math.sin(t * 5.1 + a * 2)),
    y: size * (0.65 * Math.cos(t * 1.9 + a * 3) + 0.35 * Math.sin(t * 4.3 + a)) }
}
export const targetAt = (range, t) => {
  const { move } = rangeOf(range)
  return move ? move.reach * Math.sin(t / move.period * Math.PI * 2) : 0
}

export function scoreAt(x, y) {
  const far = Math.hypot(x, y) - SHAFT
  if (far > 1) return { score: 0, inner: false }
  return { score: Math.min(10, 11 - Math.max(1, Math.ceil(far * 10 - 1e-9))), inner: far <= 0.05 }
}

// shot: { x, y, power, t }: điểm ngắm, lực kéo và giờ thả tên (cho bia chạy).
export function validShot(shot) {
  return Boolean(shot) && [shot.x, shot.y, shot.power, shot.t].every(Number.isFinite) &&
    Math.abs(shot.x) <= REACH && Math.abs(shot.y) <= REACH && shot.power >= MIN_POWER && shot.power <= 1 && shot.t >= 0 && shot.t < 1000
}
export function land(range, wind, { x, y, power, t }) {
  const r = rangeOf(range)
  const hitX = x + wind * r.drift - targetAt(range, t + r.flight)
  const hitY = y - 1.2 * (1 / (power * power) - 1) // Kéo chưa hết cung thì tên rơi thấp.
  return { x: hitX, y: hitY, ...scoreAt(hitX, hitY) }
}
export const label = hit => !hit.score ? 'M' : hit.inner ? 'X' : String(hit.score)
export const sum = hits => hits.reduce((n, h) => n + h.score, 0)

const blank = off => ({ hits: [[], []], off, gain: null })
export function newMatch({ range = 'r70', rule = 'set', seed = 0, first = 0, size = 1 } = {}) {
  return { range, rule, seed, first, size, turn: first, n: 0, ends: [blank(false)], points: [0, 0], done: false, winner: null }
}
export const totalOf = (match, seat) => match.ends.reduce((n, end) => n + (end.off ? 0 : sum(end.hits[seat])), 0)
export const innersOf = (match, seat) => match.ends.flatMap(end => end.hits[seat]).filter(h => h.inner).length

// Ghế của người đang tới lượt. turn là bên bắn (0 hoặc 1), ghế chẵn thuộc bên 0, ghế lẻ thuộc bên 1.
export const shooterOf = match => match.turn + 2 * (match.ends.at(-1).hits[match.turn].length % match.size)

// Bắn một mũi. shot là null khi hết giờ, tính là trượt.
export function shoot(match, shot) {
  if (match.done || (shot && !validShot(shot))) return null
  const seat = match.turn
  const hit = shot ? land(match.range, windOf(match), shot) : { x: null, y: null, score: 0, inner: false }
  const end = structuredClone(match.ends.at(-1))
  end.hits[seat].push(hit)
  const next = { ...match, n: match.n + 1, ends: [...match.ends.slice(0, -1), end], points: [...match.points] }
  const need = needOf(match, end), { ends, goal } = formOf(match.size)

  if (match.rule === 'solo') {
    next.points[0] += hit.score
    if (end.hits[0].length === need) {
      if (next.ends.length === ends) next.done = true
      else next.ends.push(blank(false))
    }
    return { match: next, hit, ended: end.hits[0].length === need ? end : null }
  }
  if (match.rule === 'total' && !end.off) next.points[seat] += hit.score
  if (end.hits[1 - seat].length < need) { next.turn = 1 - seat; return { match: next, hit, ended: null } }
  if (end.hits[seat].length < need) return { match: next, hit, ended: null }

  // Cả hai đã bắn xong hiệp.
  if (end.off) {
    // Bắn phân định: điểm cao hơn thắng, bằng điểm thì ai gần tâm hơn thắng.
    const [a, b] = end.hits.map(hits => sum(hits) && sum(hits) * 10 - Math.min(...hits.filter(h => h.score).map(h => Math.hypot(h.x, h.y))))
    end.gain = a === b ? [0, 0] : a > b ? [1, 0] : [0, 1]
    if (a !== b) Object.assign(next, { done: true, winner: a > b ? 0 : 1 })
  } else {
    const [a, b] = end.hits.map(sum)
    end.gain = match.rule === 'set' ? a === b ? [1, 1] : a > b ? [2, 0] : [0, 2] : [a, b]
    if (match.rule === 'set') next.points = next.points.map((p, i) => p + end.gain[i])
    const [p, q] = next.points
    if (p !== q && (next.ends.length === ends || (match.rule === 'set' && Math.max(p, q) >= goal)))
      Object.assign(next, { done: true, winner: p > q ? 0 : 1 })
  }
  if (!next.done) {
    const [p, q] = next.points, off = next.ends.length >= ends
    next.ends.push(blank(off))
    next.turn = off || p === q ? match.first : p < q ? 0 : 1 // Người đang kém điểm bắn trước.
  }
  return { match: next, hit, ended: end }
}

const bell = random => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
// level là mức độ khó, hoặc độ tản của đối thủ trong Sự nghiệp.
export function botShot(match, level, random = Math.random) {
  const spread = typeof level === 'number' ? level : LEVELS.find(l => l.id === level).spread, { drift, flight, move } = rangeOf(match.range)
  const t = random() * (move?.period || 1), limit = v => Math.max(-REACH, Math.min(REACH, v))
  return { x: limit(targetAt(match.range, t + flight) - windOf(match) * drift + bell(random) * spread), y: limit(bell(random) * spread), power: 1, t }
}
