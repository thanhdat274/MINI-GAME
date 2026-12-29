// Máy tính toán cú bắn bi theo 3 mức độ: easy, medium, hard.
import { CX, CY, LAUNCH_R, RING_R, SHOOTER_R, TARGET_R, simulateShot } from './rules.mjs'

const JITTER = {
  easy: { angle: 0.095, power: 0.14 },
  medium: { angle: 0.032, power: 0.05 },
  hard: { angle: 0.006, power: 0.015 }
}

function candidatePositions(game) {
  const shooter = game.shooters[game.turn]
  if (shooter.placed) return [{ x: shooter.x, y: shooter.y }]
  const spots = []
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12
    spots.push({ x: CX + Math.cos(a) * LAUNCH_R, y: CY + Math.sin(a) * LAUNCH_R })
  }
  return spots
}

// Thử lần lượt từng cú bắn. Dừng được giữa chừng để máy nghĩ mà không làm đứng màn hình.
function* search(game, level, rng) {
  const alive = game.targets.filter(t => !t.out)
  if (!alive.length) return null

  const positions = candidatePositions(game)
  const powers = level === 'hard' ? [0.62, 0.8, 0.96] : level === 'medium' ? [0.72, 0.92] : [0.78]
  const offsets = level === 'hard' ? [0, -0.045, 0.045] : [0]

  let best = null
  let bestScore = -Infinity

  // Ưu tiên bi gần mép vòng trước để tiết kiệm tính toán
  const sorted = [...alive].sort((a, b) => Math.hypot(b.x - CX, b.y - CY) - Math.hypot(a.x - CX, a.y - CY))
  const pool = level === 'easy' ? sorted.slice(0, 4) : sorted

  for (const pos of positions) {
    for (const target of pool) {
      // Tính điểm tiếp xúc (ghost ball) để đẩy bi mục tiêu hướng ra ngoài vòng
      const outX = target.x - CX
      const outY = target.y - CY
      const outLen = Math.hypot(outX, outY) || 1
      const ux = outX / outLen
      const uy = outY / outLen

      const ghostX = target.x - ux * (SHOOTER_R + TARGET_R - 1)
      const ghostY = target.y - uy * (SHOOTER_R + TARGET_R - 1)
      const baseAngle = Math.atan2(ghostY - pos.y, ghostX - pos.x)
      const directAngle = Math.atan2(target.y - pos.y, target.x - pos.x)

      // Kiểm tra góc cắt có hợp lý không (không quá 70 độ)
      const angleList = Math.abs(Math.atan2(Math.sin(baseAngle - directAngle), Math.cos(baseAngle - directAngle))) < 0.75
        ? [baseAngle, directAngle]
        : [directAngle]

      for (const a0 of angleList) {
        for (const off of offsets) {
          for (const power of powers) {
            const shot = { x: pos.x, y: pos.y, angle: a0 + off, power }
            const res = simulateShot(game, shot)
            yield
            if (!res) continue

            // Chấm điểm kết quả mô phỏng
            let score = res.eaten * 120
            if (res.foul) score -= 45
            if (res.keepTurn) score += 35
            if (res.next.done && res.next.scores[game.turn] > res.next.scores[1 - game.turn]) score += 300

            // Thưởng nhẹ nếu đẩy được bi mục tiêu ra gần mép vòng hơn
            let progress = 0
            for (const nt of res.next.targets) {
              if (!nt.out) {
                const old = game.targets.find(t => t.id === nt.id)
                progress += Math.hypot(nt.x - CX, nt.y - CY) - Math.hypot(old.x - CX, old.y - CY)
              }
            }
            score += Math.min(40, progress * 0.25)

            if (score > bestScore) {
              bestScore = score
              best = shot
            }
          }
        }
      }
    }
  }

  if (!best) {
    const pos = positions[0]
    const t = alive[0]
    best = { x: pos.x, y: pos.y, angle: Math.atan2(t.y - pos.y, t.x - pos.x), power: 0.8 }
  }

  const j = JITTER[level] || JITTER.medium
  return {
    x: best.x,
    y: best.y,
    angle: best.angle + (rng() * 2 - 1) * j.angle,
    power: Math.min(1, Math.max(0.18, best.power + (rng() * 2 - 1) * j.power))
  }
}

export function chooseShot(game, level = 'medium', rng = Math.random) {
  const steps = search(game, level, rng)
  let step
  do step = steps.next(); while (!step.done)
  return step.value
}

// Nghĩ từng đoạn ngắn xen giữa các khung hình rồi gọi done(shot). Trả về hàm huỷ.
export function thinkShot(game, level, done, slice = 7) {
  const steps = search(game, level, Math.random)
  let timer
  function run() {
    const until = performance.now() + slice
    let step
    do step = steps.next(); while (!step.done && performance.now() < until)
    if (step.done) done(step.value)
    else timer = setTimeout(run, 0)
  }
  run()
  return () => clearTimeout(timer)
}
