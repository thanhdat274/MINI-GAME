// Đấu tăng góc bắn: chỉnh góc và lực, gió đổi mỗi lượt, đạn nổ khoét đất.
export const W = 480, H = 270, G = 220
export const BLAST = 34

export function createDuel(rng = Math.random) {
  const a = rng() * 6, b = rng() * 6
  const ground = Array.from({ length: W + 1 }, (_, x) => Math.round(190 + Math.sin(x / 70 + a) * 28 + Math.sin(x / 31 + b) * 12))
  return { ground, tanks: [{ x: 45, hp: 100 }, { x: 435, hp: 100 }], turn: 0, wind: wind(rng), winner: null }
}
const wind = rng => Math.round((rng() - 0.5) * 80)

// Đường đạn tới khi chạm đất, trúng xe hoặc bay khỏi màn. angle tính từ phương ngang, hướng về đối thủ.
export function trace(duel, angle, power) {
  const me = duel.tanks[duel.turn], dir = duel.turn === 0 ? 1 : -1
  const rad = angle * Math.PI / 180, speed = power * 3.6
  let x = me.x, y = duel.ground[me.x] - 14, vx = Math.cos(rad) * speed * dir, vy = -Math.sin(rad) * speed
  const path = [[x, y]]
  for (let i = 0; i < 1500; i++) {
    vx += duel.wind / 100 * 60 / 60
    vy += G / 60
    x += vx / 60
    y += vy / 60
    path.push([x, y])
    if (x < 0 || x > W) return { path, hit: null }
    const enemy = duel.tanks[1 - duel.turn]
    if (Math.hypot(x - enemy.x, y - (duel.ground[enemy.x] - 7)) < 11 || y >= duel.ground[Math.round(x)]) return { path, hit: [x, y] }
  }
  return { path, hit: null }
}

export function fire(duel, angle, power, rng = Math.random) {
  if (duel.winner !== null) return duel
  const { hit } = trace(duel, angle, power)
  let { ground, tanks } = duel
  if (hit) {
    const [hx, hy] = hit
    ground = ground.map((y, x) => {
      const dx = Math.abs(x - hx)
      if (dx >= BLAST) return y
      return Math.min(H - 8, Math.max(y, Math.round(hy + Math.sqrt(BLAST * BLAST - dx * dx) * 0.7)))
    })
    tanks = tanks.map(t => {
      const d = Math.hypot(hx - t.x, hy - (duel.ground[t.x] - 7))
      return d < BLAST + 8 ? { ...t, hp: Math.max(0, t.hp - Math.round(55 * (1 - d / (BLAST + 8)) + 8)) } : t
    })
  }
  const mine = tanks[duel.turn].hp, theirs = tanks[1 - duel.turn].hp
  const winner = theirs === 0 ? (mine === 0 ? -1 : duel.turn) : mine === 0 ? 1 - duel.turn : null
  return { ground, tanks, turn: 1 - duel.turn, wind: wind(rng), winner }
}

// Máy thử nhiều góc và lực, chọn phát gần nhất rồi cộng sai số theo mức.
export function aim(duel, level, rng = Math.random) {
  const enemy = duel.tanks[1 - duel.turn]
  let best = { miss: Infinity, angle: 45, power: 60 }
  for (let angle = 25; angle <= 75; angle += 5) for (let power = 25; power <= 100; power += 3) {
    const { hit } = trace(duel, angle, power)
    const miss = hit ? Math.abs(hit[0] - enemy.x) : Infinity
    if (miss < best.miss) best = { miss, angle, power }
  }
  const noise = level === 'hard' ? 3 : 10
  return { angle: best.angle, power: Math.round(best.power + (rng() - 0.5) * 2 * noise) }
}
