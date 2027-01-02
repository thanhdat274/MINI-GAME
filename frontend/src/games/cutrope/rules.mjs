// Luật & vật lý Cắt dây hứng kẹo — hàm thuần, không phụ thuộc React hay DOM.

export const WIDTH = 360
export const HEIGHT = 540
export const GRAVITY = 520
export const CANDY_R = 16
export const FROG_R = 28
export const STAR_R = 15

export const LEVELS = [
  {
    id: 1,
    name: 'Rơi thẳng',
    difficulty: 'Dễ',
    candy: { x: 180, y: 150 },
    frog: { x: 180, y: 470, r: FROG_R },
    stars: [
      { x: 180, y: 240, r: STAR_R },
      { x: 180, y: 315, r: STAR_R },
      { x: 180, y: 390, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 180, y: 55 }, length: 95 }],
    bumpers: [],
    balloons: [],
  },
  {
    id: 2,
    name: 'Con lắc đầu tiên',
    difficulty: 'Dễ',
    candy: { x: 105, y: 180 },
    frog: { x: 240, y: 465, r: FROG_R },
    stars: [
      { x: 155, y: 225, r: STAR_R },
      { x: 215, y: 215, r: STAR_R },
      { x: 240, y: 350, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 180, y: 75 }, length: 130 },
      { anchor: { x: 85, y: 95 }, length: 90 },
    ],
    bumpers: [],
    balloons: [],
  },
  {
    id: 3,
    name: 'Hai dây cân bằng',
    difficulty: 'Dễ',
    candy: { x: 180, y: 170 },
    frog: { x: 180, y: 470, r: FROG_R },
    stars: [
      { x: 180, y: 255, r: STAR_R },
      { x: 180, y: 330, r: STAR_R },
      { x: 180, y: 400, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 95, y: 75 }, length: 128 },
      { anchor: { x: 265, y: 75 }, length: 128 },
    ],
    bumpers: [],
    balloons: [],
  },
  {
    id: 4,
    name: 'Đu sang trái',
    difficulty: 'Dễ',
    candy: { x: 265, y: 175 },
    frog: { x: 115, y: 465, r: FROG_R },
    stars: [
      { x: 210, y: 230, r: STAR_R },
      { x: 140, y: 220, r: STAR_R },
      { x: 115, y: 345, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 180, y: 70 }, length: 136 },
      { anchor: { x: 280, y: 85 }, length: 92 },
    ],
    bumpers: [],
    balloons: [],
  },
  {
    id: 5,
    name: 'Đệm bật vui nhộn',
    difficulty: 'Vừa',
    candy: { x: 110, y: 140 },
    frog: { x: 255, y: 465, r: FROG_R },
    stars: [
      { x: 110, y: 235, r: STAR_R },
      { x: 185, y: 295, r: STAR_R },
      { x: 255, y: 375, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 110, y: 50 }, length: 90 }],
    bumpers: [{ x: 110, y: 330, r: 26, bounce: 1.05, kickX: 195 }],
    balloons: [],
  },
  {
    id: 6,
    name: 'Bóng bay nâng kẹo',
    difficulty: 'Vừa',
    candy: { x: 180, y: 330 },
    frog: { x: 180, y: 470, r: FROG_R },
    stars: [
      { x: 180, y: 250, r: STAR_R },
      { x: 180, y: 165, r: STAR_R },
      { x: 180, y: 395, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 180, y: 250 }, length: 80 }],
    bumpers: [],
    balloons: [{ id: 'b1', x: 180, y: 330, r: 30, lift: -170 }],
  },
  {
    id: 7,
    name: 'Ba sợi dây chéo',
    difficulty: 'Vừa',
    candy: { x: 180, y: 165 },
    frog: { x: 245, y: 470, r: FROG_R },
    stars: [
      { x: 225, y: 235, r: STAR_R },
      { x: 245, y: 315, r: STAR_R },
      { x: 245, y: 395, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 80, y: 70 }, length: 138 },
      { anchor: { x: 180, y: 60 }, length: 105 },
      { anchor: { x: 280, y: 70 }, length: 138 },
    ],
    bumpers: [],
    balloons: [],
  },
  {
    id: 8,
    name: 'Bật hai nhịp',
    difficulty: 'Vừa',
    candy: { x: 260, y: 130 },
    frog: { x: 115, y: 470, r: FROG_R },
    stars: [
      { x: 260, y: 225, r: STAR_R },
      { x: 180, y: 295, r: STAR_R },
      { x: 115, y: 380, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 260, y: 45 }, length: 85 }],
    bumpers: [
      { x: 260, y: 310, r: 24, bounce: 1.0, kickX: -200 },
      { x: 100, y: 315, r: 20, bounce: 0.9, kickX: 40 },
    ],
    balloons: [],
  },
  {
    id: 9,
    name: 'Đu bóng sang bờ',
    difficulty: 'Khó',
    candy: { x: 105, y: 260 },
    frog: { x: 255, y: 465, r: FROG_R },
    stars: [
      { x: 105, y: 165, r: STAR_R },
      { x: 195, y: 195, r: STAR_R },
      { x: 255, y: 365, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 105, y: 175 }, length: 85 },
      { anchor: { x: 230, y: 95 }, length: 155 },
    ],
    bumpers: [],
    balloons: [{ id: 'b1', x: 105, y: 260, r: 28, lift: -165 }],
  },
  {
    id: 10,
    name: 'Tam giác con lắc',
    difficulty: 'Khó',
    candy: { x: 95, y: 170 },
    frog: { x: 180, y: 470, r: FROG_R },
    stars: [
      { x: 155, y: 235, r: STAR_R },
      { x: 220, y: 215, r: STAR_R },
      { x: 180, y: 380, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 85, y: 75 }, length: 96 },
      { anchor: { x: 180, y: 65 }, length: 135 },
      { anchor: { x: 270, y: 95 }, length: 190 },
    ],
    bumpers: [],
    balloons: [],
  },
  {
    id: 11,
    name: 'Cầu bật trung tâm',
    difficulty: 'Khó',
    candy: { x: 90, y: 155 },
    frog: { x: 270, y: 465, r: FROG_R },
    stars: [
      { x: 150, y: 215, r: STAR_R },
      { x: 220, y: 280, r: STAR_R },
      { x: 270, y: 375, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 90, y: 60 }, length: 95 },
      { anchor: { x: 175, y: 65 }, length: 124 },
    ],
    bumpers: [{ x: 180, y: 345, r: 25, bounce: 1.05, kickX: 165 }],
    balloons: [],
  },
  {
    id: 12,
    name: 'Thử thách tổng hợp',
    difficulty: 'Khó',
    candy: { x: 255, y: 275 },
    frog: { x: 110, y: 470, r: FROG_R },
    stars: [
      { x: 255, y: 175, r: STAR_R },
      { x: 175, y: 240, r: STAR_R },
      { x: 110, y: 380, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 255, y: 195 }, length: 80 },
      { anchor: { x: 150, y: 80 }, length: 175 },
    ],
    bumpers: [{ x: 210, y: 345, r: 23, bounce: 1.0, kickX: -175 }],
    balloons: [{ id: 'b1', x: 255, y: 275, r: 28, lift: -165 }],
    cushions: [],
  },
  {
    id: 13,
    name: 'Làn gió đầu tiên',
    difficulty: 'Nâng cao',
    candy: { x: 115, y: 170 },
    frog: { x: 255, y: 465, r: FROG_R },
    stars: [
      { x: 185, y: 185, r: STAR_R },
      { x: 245, y: 240, r: STAR_R },
      { x: 255, y: 365, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 115, y: 65 }, length: 105 }],
    bumpers: [],
    balloons: [],
    cushions: [{ id: 'c1', x: 45, y: 175, r: 24, angle: 0, power: 290, range: 240 }],
  },
  {
    id: 14,
    name: 'Gió ngược chiều',
    difficulty: 'Nâng cao',
    candy: { x: 245, y: 165 },
    frog: { x: 105, y: 465, r: FROG_R },
    stars: [
      { x: 175, y: 185, r: STAR_R },
      { x: 115, y: 260, r: STAR_R },
      { x: 105, y: 370, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 245, y: 60 }, length: 105 },
      { anchor: { x: 160, y: 70 }, length: 130 },
    ],
    bumpers: [],
    balloons: [],
    cushions: [{ id: 'c1', x: 315, y: 170, r: 24, angle: Math.PI, power: 290, range: 240 }],
  },
  {
    id: 15,
    name: 'Gió nâng bóng bay',
    difficulty: 'Nâng cao',
    candy: { x: 105, y: 300 },
    frog: { x: 255, y: 465, r: FROG_R },
    stars: [
      { x: 105, y: 200, r: STAR_R },
      { x: 190, y: 175, r: STAR_R },
      { x: 255, y: 350, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 105, y: 215 }, length: 85 }],
    bumpers: [],
    balloons: [{ id: 'b1', x: 105, y: 300, r: 28, lift: -170 }],
    cushions: [{ id: 'c1', x: 42, y: 185, r: 24, angle: 0, power: 280, range: 250 }],
  },
  {
    id: 16,
    name: 'Đệm gió và đệm bật',
    difficulty: 'Nâng cao',
    candy: { x: 110, y: 145 },
    frog: { x: 110, y: 470, r: FROG_R },
    stars: [
      { x: 195, y: 180, r: STAR_R },
      { x: 240, y: 285, r: STAR_R },
      { x: 145, y: 385, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 110, y: 55 }, length: 90 }],
    bumpers: [{ x: 255, y: 345, r: 25, bounce: 1.0, kickX: -210 }],
    balloons: [],
    cushions: [{ id: 'c1', x: 44, y: 155, r: 24, angle: 0.15, power: 280, range: 240 }],
  },
  {
    id: 17,
    name: 'Cặp gió đối lưu',
    difficulty: 'Nâng cao',
    candy: { x: 180, y: 155 },
    frog: { x: 180, y: 470, r: FROG_R },
    stars: [
      { x: 255, y: 205, r: STAR_R },
      { x: 115, y: 295, r: STAR_R },
      { x: 180, y: 390, r: STAR_R },
    ],
    ropes: [{ anchor: { x: 180, y: 55 }, length: 100 }],
    bumpers: [],
    balloons: [],
    cushions: [
      { id: 'c1', x: 48, y: 170, r: 24, angle: 0, power: 260, range: 240 },
      { id: 'c2', x: 312, y: 270, r: 24, angle: Math.PI, power: 260, range: 240 },
    ],
  },
  {
    id: 18,
    name: 'Đại tiệc gió mây',
    difficulty: 'Nâng cao',
    candy: { x: 100, y: 285 },
    frog: { x: 260, y: 465, r: FROG_R },
    stars: [
      { x: 100, y: 175, r: STAR_R },
      { x: 195, y: 215, r: STAR_R },
      { x: 260, y: 365, r: STAR_R },
    ],
    ropes: [
      { anchor: { x: 100, y: 200 }, length: 85 },
      { anchor: { x: 205, y: 80 }, length: 155 },
    ],
    bumpers: [{ x: 180, y: 350, r: 24, bounce: 1.0, kickX: 170 }],
    balloons: [{ id: 'b1', x: 100, y: 285, r: 28, lift: -165 }],
    cushions: [{ id: 'c1', x: 40, y: 175, r: 24, angle: 0, power: 290, range: 250 }],
  },
]

export function createLevelState(levelIndex = 0) {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex))
  const lvl = LEVELS[idx]
  return {
    levelIndex: idx,
    levelId: lvl.id,
    name: lvl.name,
    difficulty: lvl.difficulty,
    candy: { x: lvl.candy.x, y: lvl.candy.y, vx: 0, vy: 0, r: CANDY_R },
    frog: { ...lvl.frog },
    stars: lvl.stars.map((s, i) => ({ ...s, id: i, collected: false })),
    ropes: lvl.ropes.map((r, i) => ({
      id: i,
      anchor: { ...r.anchor },
      length: r.length,
      cut: false,
    })),
    bumpers: (lvl.bumpers || []).map((b, i) => ({ ...b, id: i })),
    balloons: (lvl.balloons || []).map(b => ({ ...b, popped: false, captured: false })),
    cushions: (lvl.cushions || []).map((c, i) => ({
      id: c.id || `c${i}`,
      r: 24,
      power: 260,
      range: 220,
      ...c,
      puffTimer: 0,
    })),
    starsCollected: 0,
    cuts: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
  }
}

function orient(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}

export function segmentsIntersect(a, b, c, d) {
  const o1 = orient(a, b, c)
  const o2 = orient(a, b, d)
  const o3 = orient(c, d, a)
  const o4 = orient(c, d, b)
  if ((o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0)) {
    return true
  }
  return false
}

export function pointToSegmentDist(p, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

export function cutRopesBySwipe(state, p1, p2) {
  if (state.status !== 'playing') return { state, cutCount: 0 }
  let cutCount = 0
  const ropes = state.ropes.map(r => {
    if (r.cut) return r
    if (segmentsIntersect(p1, p2, r.anchor, state.candy)) {
      cutCount++
      return { ...r, cut: true }
    }
    return r
  })
  if (cutCount === 0) return { state, cutCount: 0 }
  return {
    state: { ...state, ropes, cuts: state.cuts + cutCount },
    cutCount,
  }
}

export function cutRopeAtPoint(state, p, threshold = 18) {
  if (state.status !== 'playing') return { state, cutCount: 0 }
  let bestIdx = -1
  let bestDist = threshold
  state.ropes.forEach((r, idx) => {
    if (r.cut) return
    const d = pointToSegmentDist(p, r.anchor, state.candy)
    if (d <= bestDist) {
      bestDist = d
      bestIdx = idx
    }
  })
  if (bestIdx < 0) return { state, cutCount: 0 }
  const ropes = state.ropes.map((r, idx) => (idx === bestIdx ? { ...r, cut: true } : r))
  return {
    state: { ...state, ropes, cuts: state.cuts + 1 },
    cutCount: 1,
  }
}

export function popBalloonAtPoint(state, p) {
  if (state.status !== 'playing') return { state, popped: false }
  let popped = false
  const balloons = state.balloons.map(b => {
    if (b.popped) return b
    const cx = b.captured ? state.candy.x : b.x
    const cy = b.captured ? state.candy.y : b.y
    if (Math.hypot(p.x - cx, p.y - cy) <= b.r + 12) {
      popped = true
      return { ...b, popped: true, captured: false }
    }
    return b
  })
  if (!popped) return { state, popped: false }
  return { state: { ...state, balloons }, popped: true }
}

export function triggerAirCushionAtPoint(state, p) {
  if (state.status !== 'playing') return { state, triggered: false, pushed: false }
  const cushions = state.cushions || []
  let hitIdx = -1
  for (let i = 0; i < cushions.length; i++) {
    const c = cushions[i]
    if (Math.hypot(p.x - c.x, p.y - c.y) <= c.r + 14) {
      hitIdx = i
      break
    }
  }
  if (hitIdx < 0) return { state, triggered: false, pushed: false }

  const c = cushions[hitIdx]
  const dirX = Math.cos(c.angle)
  const dirY = Math.sin(c.angle)
  const relX = state.candy.x - c.x
  const relY = state.candy.y - c.y
  const proj = relX * dirX + relY * dirY
  const perp = Math.abs(-relX * dirY + relY * dirX)

  let candy = state.candy
  let pushed = false
  if (proj > -c.r && proj <= c.range && perp <= 82) {
    const falloff = Math.max(0.45, 1 - (Math.max(0, proj) / c.range) * 0.45)
    candy = {
      ...candy,
      vx: candy.vx + dirX * c.power * falloff,
      vy: candy.vy + dirY * c.power * falloff,
    }
    pushed = true
  }

  const nextCushions = cushions.map((item, idx) =>
    idx === hitIdx ? { ...item, puffTimer: 0.25 } : item
  )
  return {
    state: { ...state, candy, cushions: nextCushions },
    triggered: true,
    pushed,
  }
}

export function stepPhysics(state, dt = 1 / 60) {
  if (state.status !== 'playing') return state
  const h = Math.min(Math.max(dt, 0), 0.033)
  let { x, y, vx, vy, r } = state.candy

  // Kiểm tra bóng bay đang giữ kẹo
  let activeBalloon = null
  const balloons = state.balloons.map(b => {
    if (b.popped) return b
    if (b.captured) {
      activeBalloon = b
      return b
    }
    if (Math.hypot(x - b.x, y - b.y) <= r + b.r * 0.85) {
      const nextB = { ...b, captured: true }
      activeBalloon = nextB
      return nextB
    }
    return b
  })

  if (activeBalloon) {
    vy += activeBalloon.lift * h
    vx *= Math.pow(0.92, h * 60)
    vy *= Math.pow(0.94, h * 60)
  } else {
    vy += GRAVITY * h
    vx *= Math.pow(0.996, h * 60)
    vy *= Math.pow(0.996, h * 60)
  }

  x += vx * h
  y += vy * h

  // Ràng buộc dây treo (con lắc)
  for (let iter = 0; iter < 3; iter++) {
    for (const rope of state.ropes) {
      if (rope.cut) continue
      const dx = x - rope.anchor.x
      const dy = y - rope.anchor.y
      const dist = Math.hypot(dx, dy) || 0.0001
      if (dist > rope.length) {
        const nx = dx / dist
        const ny = dy / dist
        x = rope.anchor.x + nx * rope.length
        y = rope.anchor.y + ny * rope.length
        const radialVel = vx * nx + vy * ny
        if (radialVel > 0) {
          vx -= radialVel * nx
          vy -= radialVel * ny
        }
      }
    }
  }

  // Va chạm đệm bật
  for (const b of state.bumpers) {
    const dx = x - b.x
    const dy = y - b.y
    const dist = Math.hypot(dx, dy) || 0.0001
    const minDist = r + b.r
    if (dist < minDist) {
      const nx = dx / dist
      const ny = dy / dist
      x = b.x + nx * minDist
      y = b.y + ny * minDist
      const dot = vx * nx + vy * ny
      if (dot < 0) {
        const bounce = b.bounce || 1.0
        vx = (vx - 2 * dot * nx) * bounce + (b.kickX || 0)
        vy = (vy - 2 * dot * ny) * bounce - 70
      }
    }
  }

  // Ăn sao
  let starsCollected = state.starsCollected
  const stars = state.stars.map(s => {
    if (s.collected) return s
    if (Math.hypot(x - s.x, y - s.y) <= r + s.r) {
      starsCollected++
      return { ...s, collected: true }
    }
    return s
  })

  // Kiểm tra rơi vào miệng ếch hoặc rơi ra ngoài
  let status = 'playing'
  if (Math.hypot(x - state.frog.x, y - state.frog.y) <= r + state.frog.r * 0.85) {
    status = 'won'
  } else if (y > HEIGHT + 60 || y < -80 || x < -80 || x > WIDTH + 80) {
    status = 'lost'
  }

  const cushions = (state.cushions || []).map(c =>
    c.puffTimer > 0 ? { ...c, puffTimer: Math.max(0, c.puffTimer - h) } : c
  )

  return {
    ...state,
    candy: { x, y, vx, vy, r },
    stars,
    balloons,
    cushions,
    starsCollected,
    status,
  }
}
