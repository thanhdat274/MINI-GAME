// Luật chơi và vật lý 2D cho trò "Ném lon tuổi thơ" (dép tổ ong ném lon).
// Thuần JS, không phụ thuộc React hay DOM.

export const WORLD_W = 800
export const WORLD_H = 520
export const GROUND_Y = 472
export const SLING_X = 132
export const SLING_Y = 344

export const GRAVITY = 980
export const MAX_PULL = 136
export const POWER_SCALE = 7.6
export const MAX_SPEED = 1080

export const SANDAL_R = 22
export const SANDAL_MASS = 1.7
export const CAN_W = 34
export const CAN_H = 50
export const EXPLOSION_RADIUS = 148

const CAN_COLORS = ['#2e86de', '#ff9f43', '#10ac84', '#ee5253', '#5f27cd', '#00a8ff', '#ff6b81']

export const CAN_INFO = {
  normal: { label: 'Lon thường', points: 100, hp: 1, mass: 1.0 },
  gold: { label: 'Lon vàng x2', points: 200, hp: 1, mass: 1.0 },
  bomb: { label: 'Lon pháo nổ', points: 150, hp: 1, mass: 1.05 },
  steel: { label: 'Lon sắt (2 hit)', points: 250, hp: 2, mass: 2.0 },
}

// Tạo kim tự tháp lon trên một bệ đỡ.
// rows: mảng các hàng từ dưới lên, mỗi phần tử là danh sách kind ('normal' | 'gold' | 'bomb' | 'steel').
function pyramid(cx, platformY, rows, gapX = 3) {
  const out = []
  const stepX = CAN_W + gapX
  rows.forEach((row, rIdx) => {
    const count = row.length
    const startX = cx - ((count - 1) * stepX) / 2
    const y = platformY - CAN_H / 2 - rIdx * CAN_H
    row.forEach((kind, cIdx) => {
      out.push({ x: startX + cIdx * stepX, y, kind })
    })
  })
  return out
}

export const STAGES = [
  {
    id: 1,
    name: 'Sân nhà trưa hè',
    hint: 'Kéo lùi chiếc dép tổ ong rồi thả tay để ném đổ 3 lon.',
    wind: 0,
    sandals: 3,
    platforms: [{ x: 525, y: 392, w: 160, h: 18 }],
    layout: pyramid(605, 392, [
      ['normal', 'normal'],
      ['normal'],
    ]),
  },
  {
    id: 2,
    name: 'Tháp lon sữa bò',
    hint: 'Nhắm vào tầng dưới để cả tháp 6 lon đổ rạp một lượt.',
    wind: 0,
    sandals: 3,
    platforms: [{ x: 515, y: 392, w: 180, h: 18 }],
    layout: pyramid(605, 392, [
      ['normal', 'normal', 'normal'],
      ['normal', 'normal'],
      ['normal'],
    ]),
  },
  {
    id: 3,
    name: 'Lon vàng may mắn',
    hint: 'Lon vàng cho điểm gấp đôi (x2). Quét sạch cả bệ nhé!',
    wind: 0,
    sandals: 3,
    platforms: [{ x: 510, y: 390, w: 190, h: 18 }],
    layout: pyramid(605, 390, [
      ['normal', 'normal', 'normal'],
      ['gold', 'gold'],
      ['normal'],
    ]),
  },
  {
    id: 4,
    name: 'Pháo nổ giòn tan',
    hint: 'Ném trúng lon đỏ ở giữa để kích nổ hất văng xung quanh!',
    wind: 0,
    sandals: 3,
    platforms: [{ x: 500, y: 394, w: 205, h: 18 }],
    layout: pyramid(602, 394, [
      ['normal', 'bomb', 'normal'],
      ['normal', 'gold', 'normal'],
      ['normal'],
    ]),
  },
  {
    id: 5,
    name: 'Gió hiu hiu đầu ngõ',
    hint: 'Có gió thổi ngược nhẹ — kéo mạnh thêm một chút.',
    wind: -50,
    sandals: 3,
    platforms: [{ x: 520, y: 386, w: 180, h: 18 }],
    layout: pyramid(610, 386, [
      ['normal', 'normal', 'normal'],
      ['normal', 'gold'],
      ['normal'],
    ]),
  },
  {
    id: 6,
    name: 'Bệ cao sân đình',
    hint: 'Hai tầng bệ khác nhau — tận dụng lon pháo ở bệ trên.',
    wind: 35,
    sandals: 3,
    platforms: [
      { x: 470, y: 404, w: 120, h: 18 },
      { x: 608, y: 320, w: 126, h: 18 },
    ],
    layout: [
      ...pyramid(530, 404, [['normal', 'normal'], ['gold']]),
      ...pyramid(671, 320, [['normal', 'bomb', 'normal'], ['normal']]),
    ],
  },
  {
    id: 7,
    name: 'Lon sắt cứng đầu',
    hint: 'Lon sắt xám cần 2 phát trúng hoặc bị đẩy rớt khỏi bệ.',
    wind: 0,
    sandals: 3,
    platforms: [{ x: 508, y: 392, w: 192, h: 18 }],
    layout: pyramid(604, 392, [
      ['steel', 'normal', 'normal'],
      ['normal', 'gold'],
      ['normal'],
    ]),
  },
  {
    id: 8,
    name: 'Tháp đôi chiều tà',
    hint: 'Gió thổi ngược khá rõ — canh đường cong qua bệ trước.',
    wind: -80,
    sandals: 3,
    platforms: [
      { x: 460, y: 370, w: 112, h: 18 },
      { x: 612, y: 396, w: 126, h: 18 },
    ],
    layout: [
      ...pyramid(516, 370, [['normal', 'normal'], ['gold']]),
      ...pyramid(675, 396, [['normal', 'bomb', 'normal'], ['normal', 'normal']]),
    ],
  },
  {
    id: 9,
    name: 'Pháo đài sắt thép',
    hint: 'Bắn trúng lon pháo ở giữa để làm móp cả hai lon sắt!',
    wind: 45,
    sandals: 3,
    platforms: [{ x: 496, y: 394, w: 214, h: 18 }],
    layout: pyramid(603, 394, [
      ['steel', 'bomb', 'steel'],
      ['normal', 'gold', 'normal'],
      ['normal'],
    ]),
  },
  {
    id: 10,
    name: 'Gió mùa thổi ngược',
    hint: 'Gió mạnh! Ném góc cao và lực căng để dép bay tới bệ.',
    wind: -115,
    sandals: 3,
    platforms: [{ x: 522, y: 376, w: 176, h: 18 }],
    layout: pyramid(610, 376, [
      ['steel', 'normal', 'normal'],
      ['bomb', 'gold'],
      ['normal', 'normal'],
      ['gold'],
    ]),
  },
  {
    id: 11,
    name: 'Chuỗi domino nổ',
    hint: 'Hai lon pháo nối tiếp nhau tạo phản ứng dây chuyền cực đã!',
    wind: 85,
    sandals: 3,
    platforms: [{ x: 486, y: 398, w: 236, h: 18 }],
    layout: pyramid(604, 398, [
      ['normal', 'bomb', 'steel', 'bomb', 'normal'],
      ['normal', 'gold', 'normal'],
      ['steel'],
    ]),
  },
  {
    id: 12,
    name: 'Đại chiến sân làng',
    hint: 'Màn cuối! Phá gọn cả hai bệ trước gió lớn bằng 3 chiếc dép.',
    wind: -125,
    sandals: 3,
    platforms: [
      { x: 446, y: 396, w: 136, h: 18 },
      { x: 604, y: 330, w: 152, h: 18 },
    ],
    layout: [
      ...pyramid(514, 396, [['steel', 'bomb', 'normal'], ['gold', 'normal']]),
      ...pyramid(680, 330, [['normal', 'bomb', 'steel'], ['normal', 'gold'], ['normal']]),
    ],
  },
]

// Tạo màn chơi cho chế độ Vô tận theo số đợt (wave >= 1).
export function buildEndlessStage(wave) {
  const n = Math.max(1, Math.floor(wave))
  const windSign = n % 2 === 0 ? -1 : 1
  const wind = n < 2 ? 0 : Math.min(135, (n - 1) * 20) * windSign
  const twoPlatforms = n >= 4 && n % 2 === 0

  if (twoPlatforms) {
    const p1 = { x: 458, y: 398, w: 128, h: 18 }
    const p2 = { x: 606, y: 326 + ((n * 19) % 44), w: 142, h: 18 }
    const row1 = n >= 6 ? ['steel', 'bomb', 'normal'] : ['normal', 'bomb', 'normal']
    const row2 = ['normal', 'gold']
    const row3 = n >= 5 ? ['steel', 'normal', 'normal'] : ['normal', 'normal', 'normal']
    const row4 = ['gold', 'normal']
    return {
      id: n,
      name: `Đợt ${n} · Vô tận`,
      hint: wind ? `Gió ${wind < 0 ? 'ngược' : 'xuôi'} ${Math.abs(wind)} · Giữ chuỗi thắng!` : 'Hạ sạch lon để nối dài chuỗi điểm!',
      wind,
      sandals: 3,
      platforms: [p1, p2],
      layout: [
        ...pyramid(p1.x + p1.w / 2, p1.y, [row1, row2]),
        ...pyramid(p2.x + p2.w / 2, p2.y, [row3, row4]),
      ],
    }
  }

  const baseCount = Math.min(5, 2 + Math.floor((n + 1) / 2))
  const rows = []
  for (let r = 0; r < Math.min(4, baseCount); r++) {
    const count = Math.max(1, baseCount - r)
    const row = []
    for (let c = 0; c < count; c++) {
      let kind = 'normal'
      if (r === 0 && n >= 3 && c === Math.floor(count / 2)) kind = 'bomb'
      else if (r === 0 && n >= 5 && c === 0) kind = 'steel'
      else if (r === 1 && c === count - 1) kind = 'gold'
      else if (r === 2 && n >= 7 && c === 0) kind = 'gold'
      row.push(kind)
    }
    rows.push(row)
  }
  const pw = Math.max(150, baseCount * (CAN_W + 4) + 34)
  const px = Math.min(535, Math.max(465, 605 - pw / 2))
  const py = 392 - ((n * 13) % 28)
  return {
    id: n,
    name: `Đợt ${n} · Vô tận`,
    hint: wind ? `Gió ${wind < 0 ? 'ngược' : 'xuôi'} ${Math.abs(wind)} · Giữ chuỗi thắng!` : 'Hạ sạch lon để nối dài chuỗi điểm!',
    wind,
    sandals: 3,
    platforms: [{ x: px, y: py, w: pw, h: 18 }],
    layout: pyramid(px + pw / 2, py, rows),
  }
}

// Tính điểm theo lượt: mỗi lượt một tháp mới và đúng một chiếc dép. Hai người thì ném chung một tháp cho công bằng.
export const TURN_GOAL = 3000
export const SWEEP_BONUS = 300
const TURN_TOWERS = { 1: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11], 2: [1, 3, 4, 5, 8, 11] }

function turnStage(turn, players) {
  const towers = TURN_TOWERS[players]
  return STAGES[towers[Math.floor(turn / players)] - 1]
}

function makeCans(layout) {
  return layout.map((item, idx) => {
    const info = CAN_INFO[item.kind] || CAN_INFO.normal
    return {
      id: idx + 1,
      x: item.x,
      y: item.y,
      homeX: item.x,
      homeY: item.y,
      w: CAN_W,
      h: CAN_H,
      vx: 0,
      vy: 0,
      angle: 0,
      omega: 0,
      kind: item.kind,
      hp: info.hp,
      maxHp: info.hp,
      mass: info.mass,
      color: CAN_COLORS[idx % CAN_COLORS.length],
      down: false,
      exploded: false,
      scored: false,
    }
  })
}

export function freshGame({
  mode = 'stages', stageIndex = 0, wave = 1, score = 0, streak = 0,
  players = 1, turn = 0, scores = null, lastThrow = null,
} = {}) {
  const safeMode = mode === 'endless' || mode === 'turns' ? mode : 'stages'
  const safePlayers = safeMode === 'turns' && players === 2 ? 2 : 1
  const turnsTotal = safeMode === 'turns' ? TURN_TOWERS[safePlayers].length * safePlayers : 0
  const totals = scores || Array(safePlayers).fill(0)
  const sandals = safeMode === 'turns' ? 1 : 3
  const clampedIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex))
  const def = safeMode === 'endless'
    ? buildEndlessStage(wave)
    : safeMode === 'turns' ? turnStage(turn, safePlayers) : STAGES[clampedIndex]
  return {
    mode: safeMode,
    stageIndex: clampedIndex,
    wave: safeMode === 'endless' ? Math.max(1, wave) : clampedIndex + 1,
    stageName: def.name,
    hint: def.hint,
    wind: def.wind,
    platforms: def.platforms.map(p => ({ ...p })),
    cans: makeCans(def.layout),
    totalCans: def.layout.length,
    sandalsTotal: sandals,
    sandalsLeft: sandals,
    players: safePlayers,
    turn,
    turnsTotal,
    player: turn % safePlayers,
    scores: totals,
    lastThrow,
    sandal: null,
    phase: 'aiming', // 'aiming' | 'flying' | 'won' | 'lost'
    score: safeMode === 'turns' ? totals[turn % safePlayers] : score,
    stageBonus: 0,
    stars: 0,
    streak,
    throwKnocked: 0,
    flightTime: 0,
    settleTimer: 0,
    events: [],
  }
}

export function throwSandal(state, vx, vy) {
  if (!state || state.phase !== 'aiming' || state.sandalsLeft <= 0) return state
  let svx = Number(vx) || 0
  let svy = Number(vy) || 0
  const speed = Math.hypot(svx, svy)
  if (speed < 40) return state
  if (speed > MAX_SPEED) {
    const scale = MAX_SPEED / speed
    svx *= scale
    svy *= scale
  }
  return {
    ...state,
    phase: 'flying',
    sandalsLeft: state.sandalsLeft - 1,
    throwKnocked: 0,
    flightTime: 0,
    settleTimer: 0,
    events: [{ type: 'throw', x: SLING_X, y: SLING_Y }],
    sandal: {
      x: SLING_X,
      y: SLING_Y,
      vx: svx,
      vy: svy,
      angle: Math.atan2(svy, svx),
      omega: (svx >= 0 ? 1 : -1) * Math.max(9, Math.min(20, speed / 55)),
      r: SANDAL_R,
      hits: 0,
      age: 0,
      alive: true,
      trail: [{ x: SLING_X, y: SLING_Y }],
    },
  }
}

// Tính quỹ đạo dự đoán cho đường ngắm chấm bi.
export function predictTrajectory(state, vx, vy, steps = 18, stepDt = 0.045) {
  let svx = Number(vx) || 0
  let svy = Number(vy) || 0
  const speed = Math.hypot(svx, svy)
  if (speed < 40) return []
  if (speed > MAX_SPEED) {
    const s = MAX_SPEED / speed
    svx *= s
    svy *= s
  }
  const wind = state?.wind || 0
  const pts = []
  let x = SLING_X
  let y = SLING_Y
  for (let i = 1; i <= steps; i++) {
    svx += wind * stepDt
    svy += GRAVITY * stepDt
    x += svx * stepDt
    y += svy * stepDt
    if (y > GROUND_Y || x > WORLD_W + 40 || x < -40) break
    pts.push({ x, y })
  }
  return pts
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v
}

function isOnPlatform(can, platforms) {
  const halfW = can.w * 0.5
  const bottom = can.y + can.h * 0.5
  for (const p of platforms) {
    const withinX = can.x + halfW * 0.55 >= p.x && can.x - halfW * 0.55 <= p.x + p.w
    const onTop = Math.abs(bottom - p.y) <= 10
    if (withinX && onTop) return p
  }
  return null
}

function triggerExplosion(bomb, cans, events, queue) {
  if (bomb.exploded) return
  bomb.exploded = true
  bomb.hp = 0
  bomb.down = true
  bomb.vy = Math.min(bomb.vy, -240)
  bomb.omega += (bomb.vx >= 0 ? 1 : -1) * 14
  events.push({ type: 'explode', x: bomb.x, y: bomb.y, id: bomb.id })

  for (const other of cans) {
    if (other.id === bomb.id) continue
    const dx = other.x - bomb.x
    const dy = other.y - bomb.y
    const dist = Math.hypot(dx, dy)
    if (dist > EXPLOSION_RADIUS) continue
    const falloff = 1 - dist / EXPLOSION_RADIUS
    const nx = dist > 1 ? dx / dist : (other.id % 2 ? 1 : -1)
    const ny = dist > 1 ? dy / dist : -1
    const blast = (260 + falloff * 540) / other.mass
    other.vx += nx * blast
    other.vy += ny * blast - (180 + falloff * 220) / other.mass
    other.omega += (nx >= 0 ? 1 : -1) * (6 + falloff * 10)
    other.hp = Math.max(0, other.hp - 1)
    if (other.kind === 'steel' && other.hp > 0) {
      events.push({ type: 'dent', x: other.x, y: other.y, id: other.id })
    }
    if (other.kind === 'bomb' && !other.exploded) {
      queue.push(other)
    }
  }
}

function resolveCircleRect(cx, cy, r, rx, ry, rw, rh) {
  const halfW = rw / 2
  const halfH = rh / 2
  const closestX = clamp(cx, rx - halfW, rx + halfW)
  const closestY = clamp(cy, ry - halfH, ry + halfH)
  const dx = cx - closestX
  const dy = cy - closestY
  const distSq = dx * dx + dy * dy
  if (distSq >= r * r) return null
  const dist = Math.sqrt(distSq)
  if (dist > 0.0001) {
    return { nx: dx / dist, ny: dy / dist, pen: r - dist, hitX: closestX, hitY: closestY }
  }
  // Tâm hình tròn nằm bên trong hình chữ nhật.
  const ox = halfW - Math.abs(cx - rx)
  const oy = halfH - Math.abs(cy - ry)
  if (ox < oy) {
    return { nx: cx < rx ? -1 : 1, ny: 0, pen: ox + r, hitX: cx, hitY: cy }
  }
  return { nx: 0, ny: cy < ry ? -1 : 1, pen: oy + r, hitX: cx, hitY: cy }
}

function lowestPlatformY(platforms) {
  let maxY = 0
  for (const p of platforms) {
    if (p.y > maxY) maxY = p.y
  }
  return maxY
}

function checkCanKnocked(can, platforms, maxPlatY) {
  if (can.down) return true
  if (can.exploded) return true
  // Rơi khỏi màn hình.
  if (can.x < -30 || can.x > WORLD_W + 30 || can.y > WORLD_H + 20) return true
  // Rơi xuống đất.
  const onGround = can.y + can.h * 0.5 >= GROUND_Y - 12
  if (onGround) return true
  // Rơi thấp hơn bệ đỡ ban đầu đáng kể.
  if (can.y > maxPlatY + 32) return true
  // Nghiêng hẳn hoặc bay xa khỏi bệ khi không còn trụ (trừ lon sắt còn >1 HP đang đứng trên bệ).
  const onPlat = isOnPlatform(can, platforms)
  if (!onPlat && can.y > can.homeY + 26) return true
  if (Math.abs(can.angle) > 1.05 && (!onPlat || can.hp <= 0)) return true
  return false
}

export function isSettled(state) {
  if (!state || state.phase !== 'flying') return false
  if (state.flightTime >= 5.5) return true
  if (state.settleTimer >= 0.65) return true
  return false
}

export function stepPhysics(state, dt = 1 / 60) {
  if (!state || state.phase !== 'flying') return state
  const totalDt = Math.max(0, Math.min(0.1, Number(dt) || 0))
  if (totalDt === 0) return state

  const subSteps = Math.max(1, Math.ceil(totalDt / (1 / 120)))
  const h = totalDt / subSteps

  const cans = state.cans.map(c => ({ ...c }))
  const sandal = state.sandal ? { ...state.sandal, trail: [...state.sandal.trail] } : null
  const platforms = state.platforms
  const events = []
  let score = state.score
  let throwKnocked = state.throwKnocked
  let flightTime = state.flightTime
  let settleTimer = state.settleTimer
  const maxPlatY = lowestPlatformY(platforms)
  const bombQueue = []

  for (let step = 0; step < subSteps; step++) {
    flightTime += h

    // 1. Cập nhật chiếc dép đang bay.
    if (sandal && sandal.alive) {
      sandal.age += h
      sandal.vx += state.wind * h
      sandal.vy += GRAVITY * h
      sandal.x += sandal.vx * h
      sandal.y += sandal.vy * h
      sandal.angle += sandal.omega * h

      // Chạm mặt đất.
      if (sandal.y + sandal.r >= GROUND_Y) {
        sandal.y = GROUND_Y - sandal.r
        if (Math.abs(sandal.vy) > 45) {
          sandal.vy = -sandal.vy * 0.42
          sandal.vx *= 0.78
          sandal.omega *= 0.7
          events.push({ type: 'bounce', x: sandal.x, y: GROUND_Y })
        } else {
          sandal.vy = 0
          sandal.vx *= 0.86
          sandal.omega *= 0.8
        }
      }

      // Chạm các bệ đỡ.
      for (const p of platforms) {
        const hit = resolveCircleRect(sandal.x, sandal.y, sandal.r, p.x + p.w / 2, p.y + p.h / 2, p.w, p.h)
        if (hit) {
          sandal.x += hit.nx * hit.pen
          sandal.y += hit.ny * hit.pen
          const vn = sandal.vx * hit.nx + sandal.vy * hit.ny
          if (vn < 0) {
            sandal.vx -= 1.45 * vn * hit.nx
            sandal.vy -= 1.45 * vn * hit.ny
            sandal.vx *= 0.86
            sandal.omega *= 0.75
            events.push({ type: 'bounce', x: hit.hitX, y: hit.hitY })
          }
        }
      }

      // Ra khỏi biên.
      if (sandal.x > WORLD_W + 110 || sandal.x < -110 || sandal.y > WORLD_H + 90) {
        sandal.alive = false
      }
    }

    // 2. Va chạm giữa dép và từng lon.
    if (sandal && sandal.alive) {
      for (const can of cans) {
        const hit = resolveCircleRect(sandal.x, sandal.y, sandal.r, can.x, can.y, can.w, can.h)
        if (!hit) continue

        // Tách va chạm.
        const invM1 = 1 / SANDAL_MASS
        const invM2 = 1 / can.mass
        const invSum = invM1 + invM2
        sandal.x += hit.nx * hit.pen * (invM1 / invSum)
        sandal.y += hit.ny * hit.pen * (invM1 / invSum)
        can.x -= hit.nx * hit.pen * (invM2 / invSum)
        can.y -= hit.ny * hit.pen * (invM2 / invSum)

        const rvx = sandal.vx - can.vx
        const rvy = sandal.vy - can.vy
        const relVel = rvx * hit.nx + rvy * hit.ny
        if (relVel < 0) {
          const restitution = 0.45
          const j = -(1 + restitution) * relVel / invSum
          // Hướng xung lực đẩy lon đi.
          const impX = -j * hit.nx
          const impY = -j * hit.ny

          sandal.vx -= (impX * 0.85) * invM1
          sandal.vy -= (impY * 0.85) * invM1
          sandal.hits += 1

          const impactSpeed = Math.hypot(rvx, rvy)
          if (can.kind === 'steel' && can.hp > 1 && impactSpeed > 120) {
            // Phát đầu vào lon sắt: móp lon, rung nhẹ, giảm HP còn 1.
            can.hp = 1
            can.vx += impX * invM2 * 0.55
            can.vy += Math.min(0, impY * invM2 * 0.35) - 35
            can.omega += (hit.hitY < can.y ? 1 : -1) * (sandal.vx >= 0 ? 1 : -1) * 2.4
            events.push({ type: 'dent', x: hit.hitX, y: hit.hitY, id: can.id })
          } else {
            if (impactSpeed > 110) can.hp = Math.max(0, can.hp - 1)
            can.vx += impX * invM2 * 1.18
            can.vy += impY * invM2 * 1.12 - 55
            const lever = (hit.hitY - can.y) / (can.h / 2)
            can.omega += (sandal.vx >= 0 ? 1 : -1) * (5.5 - lever * 4.2)
            events.push({ type: 'hit', x: hit.hitX, y: hit.hitY, kind: can.kind, id: can.id })
            if (can.kind === 'bomb' && !can.exploded && impactSpeed > 90) {
              bombQueue.push(can)
            }
          }
        }
      }
    }

    // Xử lý nổ dây chuyền.
    while (bombQueue.length > 0) {
      const b = bombQueue.shift()
      triggerExplosion(b, cans, events, bombQueue)
    }

    // 3. Tích phân chuyển động lon (trọng lực, xoay, bệ đỡ, mặt đất).
    for (const can of cans) {
      can.vy += GRAVITY * h
      can.x += can.vx * h
      can.y += can.vy * h
      can.angle += can.omega * h

      // Ma sát không khí nhẹ.
      can.vx *= 1 - 0.18 * h
      can.omega *= 1 - 0.45 * h

      // Đỡ trên bệ.
      const halfW = can.w * 0.5
      const halfH = can.h * 0.5
      for (const p of platforms) {
        const withinX = can.x + halfW * 0.52 > p.x && can.x - halfW * 0.52 < p.x + p.w
        if (!withinX) continue
        const prevBottom = can.y - can.vy * h + halfH
        const currBottom = can.y + halfH
        if (can.vy >= 0 && prevBottom <= p.y + 10 && currBottom >= p.y) {
          can.y = p.y - halfH
          if (Math.abs(can.vy) > 65) {
            can.vy = -can.vy * 0.28
          } else {
            can.vy = 0
          }
          can.vx *= Math.pow(0.08, h)
          if (Math.abs(can.angle) < 0.35 && Math.abs(can.omega) < 2.2) {
            can.angle *= Math.pow(0.02, h)
            can.omega *= Math.pow(0.02, h)
          } else {
            can.omega *= Math.pow(0.15, h)
          }
        }
      }

      // Chạm mặt đất.
      if (can.y + halfH >= GROUND_Y) {
        can.y = GROUND_Y - halfH
        if (Math.abs(can.vy) > 70) {
          can.vy = -can.vy * 0.36
          can.vx *= 0.78
          can.omega += can.vx * 0.012
        } else {
          can.vy = 0
          can.vx *= Math.pow(0.05, h)
          can.omega *= Math.pow(0.06, h)
        }
      }
    }

    // 4. Va chạm & chồng đỡ giữa các lon (hiệu ứng domino).
    for (let i = 0; i < cans.length; i++) {
      for (let j = i + 1; j < cans.length; j++) {
        const a = cans[i]
        const b = cans[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const ox = (a.w + b.w) * 0.5 - Math.abs(dx)
        const oy = (a.h + b.h) * 0.5 - Math.abs(dy)
        if (ox <= 0 || oy <= 0) continue

        const invMa = 1 / a.mass
        const invMb = 1 / b.mass
        const invSum = invMa + invMb

        if (oy < ox) {
          // Va chạm theo chiều dọc (chồng lên nhau).
          const sign = dy >= 0 ? 1 : -1 // sign=1: b ở dưới a; sign=-1: a ở dưới b
          const top = sign === 1 ? a : b
          const bot = sign === 1 ? b : a
          // Nếu lon dưới nằm sát mặt/bệ, ưu tiên đẩy lon trên lên.
          top.y -= oy * 0.92
          bot.y += oy * 0.08
          const relVy = top.vy - bot.vy
          if (relVy > 0) {
            const jImp = (1 + 0.18) * relVy / invSum
            top.vy -= jImp * (1 / top.mass)
            bot.vy += jImp * (1 / bot.mass)
            if (Math.abs(relVy) < 55) {
              top.vy = bot.vy
              top.vx = top.vx * 0.92 + bot.vx * 0.08
            }
          }
        } else {
          // Va chạm theo chiều ngang (domino đẩy đổ nhau!).
          const nx = dx >= 0 ? 1 : -1
          a.x -= nx * ox * (invMa / invSum)
          b.x += nx * ox * (invMb / invSum)
          const relVx = (b.vx - a.vx) * nx
          if (relVx < 0) {
            const restitution = 0.5
            const jImp = -(1 + restitution) * relVx / invSum
            a.vx -= jImp * nx * invMa
            b.vx += jImp * nx * invMb
            const hitSpeed = Math.abs(relVx)
            if (hitSpeed > 65) {
              b.omega += nx * Math.min(9, hitSpeed * 0.02)
              a.omega -= nx * Math.min(6, hitSpeed * 0.012)
              if (b.kind === 'bomb' && !b.exploded && hitSpeed > 130) bombQueue.push(b)
              if (a.kind === 'bomb' && !a.exploded && hitSpeed > 130) bombQueue.push(a)
              if (b.kind === 'steel' && b.hp > 1 && hitSpeed > 190) {
                b.hp = 1
                events.push({ type: 'dent', x: b.x, y: b.y, id: b.id })
              }
              if (a.kind === 'steel' && a.hp > 1 && hitSpeed > 190) {
                a.hp = 1
                events.push({ type: 'dent', x: a.x, y: a.y, id: a.id })
              }
            }
          }
        }
      }
    }

    // Nổ phát sinh từ va chạm lon-lon.
    while (bombQueue.length > 0) {
      const b = bombQueue.shift()
      triggerExplosion(b, cans, events, bombQueue)
    }
  }

  // Ghi vệt bay cho chiếc dép (tối đa 22 điểm).
  if (sandal && sandal.alive) {
    const last = sandal.trail[sandal.trail.length - 1]
    if (!last || Math.hypot(sandal.x - last.x, sandal.y - last.y) >= 12) {
      sandal.trail.push({ x: sandal.x, y: sandal.y })
      if (sandal.trail.length > 22) sandal.trail.shift()
    }
  }

  // 5. Đếm lon bị hạ gục và cộng điểm.
  for (const can of cans) {
    if (!can.down && checkCanKnocked(can, platforms, maxPlatY)) {
      can.down = true
    }
    if (can.down && !can.scored) {
      can.scored = true
      throwKnocked += 1
      const basePts = (CAN_INFO[can.kind] || CAN_INFO.normal).points
      const comboBonus = throwKnocked >= 2 ? 25 * (throwKnocked - 1) : 0
      const gained = basePts + comboBonus
      score += gained
      events.push({ type: 'knock', x: can.x, y: can.y, points: gained, kind: can.kind, id: can.id })
    }
  }

  // 6. Kiểm tra vật thể đã yên hẳn chưa.
  const sandalQuiet = !sandal || !sandal.alive || (sandal.age > 0.55 && Math.hypot(sandal.vx, sandal.vy) < 28)
  const cansQuiet = cans.every(c => Math.hypot(c.vx, c.vy) < 24 && Math.abs(c.omega) < 1.2)
  if (sandalQuiet && cansQuiet) {
    settleTimer += totalDt
  } else {
    settleTimer = 0
  }

  return {
    ...state,
    cans,
    sandal,
    score,
    throwKnocked,
    flightTime,
    settleTimer,
    events,
  }
}

export function settleThrow(state) {
  if (!state || state.phase !== 'flying') return state
  const remaining = state.cans.filter(c => !c.down).length
  if (state.mode === 'turns') {
    const bonus = remaining === 0 ? SWEEP_BONUS : 0
    const scores = state.scores.slice()
    const before = scores[state.player]
    scores[state.player] = state.score + bonus
    const lastThrow = {
      player: state.player,
      points: scores[state.player] - before,
      knocked: state.cans.length - remaining,
      sweep: remaining === 0,
    }
    const turn = state.turn + 1
    if (turn < state.turnsTotal) {
      return freshGame({ mode: 'turns', players: state.players, turn, scores, lastThrow })
    }
    return {
      ...state,
      sandal: null,
      phase: 'won',
      score: scores[state.player],
      scores,
      lastThrow,
      events: [{ type: 'finish' }],
    }
  }
  if (remaining === 0) {
    const spareBonus = state.sandalsLeft * 150
    const stars = state.sandalsLeft >= 2 ? 3 : state.sandalsLeft === 1 ? 2 : 1
    return {
      ...state,
      sandal: null,
      phase: 'won',
      score: state.score + spareBonus,
      stageBonus: spareBonus,
      stars,
      streak: state.mode === 'endless' ? state.streak + 1 : state.streak,
      events: [{ type: 'clear', bonus: spareBonus, stars }],
    }
  }
  if (state.sandalsLeft <= 0) {
    return {
      ...state,
      sandal: null,
      phase: 'lost',
      events: [{ type: 'lost', remaining }],
    }
  }
  return {
    ...state,
    sandal: null,
    phase: 'aiming',
    flightTime: 0,
    settleTimer: 0,
    events: [],
  }
}

export function nextStage(state) {
  if (!state) return freshGame()
  if (state.mode === 'endless') {
    return freshGame({
      mode: 'endless',
      wave: state.wave + 1,
      score: state.score,
      streak: state.streak,
    })
  }
  const nextIndex = Math.min(STAGES.length - 1, state.stageIndex + 1)
  return freshGame({
    mode: 'stages',
    stageIndex: nextIndex,
    score: state.score,
  })
}
