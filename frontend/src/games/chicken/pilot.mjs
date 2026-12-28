// Người chơi giả để kiểm thử độ khó và giới hạn điểm. Giao diện không dùng tệp này.
import { H, createGame, isOver, step } from './rules.mjs'

// Né trứng đang tới gần, còn lại đứng dưới con gà gần nhất.
export function pilot(s) {
  return p => {
    let x = 0, y = (H - 90 - p.y) / 60
    for (const c of [...s.eggs, ...s.foes]) {
      const dx = p.x - c.x - c.vx * .15, dy = p.y - c.y - c.vy * .15, d = Math.hypot(dx, dy) - c.r
      if (d < 85) { const k = (85 - d) / 18; x += dx / (d + 20) * k; y += dy / (d + 20) * k }
    }
    const foe = s.foes.filter(f => f.y > 0).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
    if (foe) x += Math.max(-1, Math.min(1, (foe.x - p.x) / 30)) * .8
    return { x: Math.abs(x) < .15 ? 0 : x, y: Math.abs(y) < .3 ? 0 : y, fire: true, rocket: true }
  }
}
export function play(options, limit = 1500) {
  const s = createGame(options)
  for (let i = 0; i < limit * 60 && !isOver(s); i++) { const act = pilot(s); step(s, s.ships.map(act)); s.events.length = 0 }
  return s
}
