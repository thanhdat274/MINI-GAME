// Khúc côn cầu bàn: đẩy đĩa vào khung thành đối phương, ai tới 7 trước thì thắng.
export const W = 300, H = 440, PUCK = 13, MALLET = 24, GOAL = 110, WIN = 7
const TOP_SPEED = 620

const puck = toward => ({ x: W / 2, y: H / 2 + toward * 60, vx: 0, vy: 0 })
export const createMatch = () => ({ puck: puck(1), mallets: [{ x: W / 2, y: H - 50 }, { x: W / 2, y: 50 }], score: [0, 0], winner: null })
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
// Người 0 ở nửa dưới, người 1 ở nửa trên.
export const keep = (who, x, y) => ({ x: clamp(x, MALLET, W - MALLET), y: who === 0 ? clamp(y, H / 2 + MALLET, H - MALLET) : clamp(y, MALLET, H / 2 - MALLET) })

export function step(match, targets, dt) {
  if (match.winner !== null) return match
  const mallets = match.mallets.map((m, i) => targets[i] ? keep(i, targets[i].x, targets[i].y) : m)
  let { x, y, vx, vy } = match.puck
  // Chia nhỏ để đĩa nhanh không xuyên qua tay cầm.
  for (let s = 1; s <= 6; s++) {
    x += vx * dt / 6
    y += vy * dt / 6
    mallets.forEach((m, i) => {
      const px = match.mallets[i].x + (m.x - match.mallets[i].x) * s / 6, py = match.mallets[i].y + (m.y - match.mallets[i].y) * s / 6
      const dx = x - px, dy = y - py, d = Math.hypot(dx, dy)
      if (d >= PUCK + MALLET) return
      const nx = d ? dx / d : 0, ny = d ? dy / d : (i ? 1 : -1)
      x = px + nx * (PUCK + MALLET)
      y = py + ny * (PUCK + MALLET)
      const mx = (m.x - match.mallets[i].x) / dt, my = (m.y - match.mallets[i].y) / dt
      const push = (vx - mx) * nx + (vy - my) * ny
      if (push < 0) { vx -= 1.8 * push * nx; vy -= 1.8 * push * ny }
    })
    if (x < PUCK) { x = PUCK; vx = Math.abs(vx) }
    if (x > W - PUCK) { x = W - PUCK; vx = -Math.abs(vx) }
    const mouth = Math.abs(x - W / 2) < GOAL / 2
    if (!mouth && y < PUCK) { y = PUCK; vy = Math.abs(vy) }
    if (!mouth && y > H - PUCK) { y = H - PUCK; vy = -Math.abs(vy) }
  }
  const speed = Math.hypot(vx, vy), cut = speed > TOP_SPEED ? TOP_SPEED / speed : 1 - 0.35 * dt
  vx *= cut
  vy *= cut
  if (y < -PUCK || y > H + PUCK) {
    const scorer = y < 0 ? 0 : 1
    const score = match.score.map((v, i) => v + (i === scorer ? 1 : 0))
    return { mallets, score, puck: puck(scorer === 0 ? -1 : 1), winner: score[scorer] >= WIN ? scorer : null }
  }
  return { ...match, mallets, puck: { x, y, vx, vy } }
}

// Tay máy ở nửa trên: thủ trước khung, đĩa sang sân mình thì lao vào đánh xuống.
export function bot(match, level, dt) {
  const { puck: p, mallets } = match, me = mallets[1]
  const speed = (level === 'hard' ? 380 : 210) * dt
  const attack = p.y < H / 2 && Math.hypot(p.vx, p.vy) < 420
  // Đĩa nằm sau lưng thì lùi vòng lên trước, tránh tự đẩy vào lưới.
  const goal = attack ? (p.y < me.y ? { x: p.x + (p.x < W / 2 ? 34 : -34), y: p.y - 40 } : p) : { x: clamp(p.x, W / 2 - 50, W / 2 + 50), y: 48 }
  const dx = goal.x - me.x, dy = goal.y - me.y, d = Math.hypot(dx, dy)
  const k = d > speed ? speed / d : 1
  return keep(1, me.x + dx * k, me.y + dy * k)
}
