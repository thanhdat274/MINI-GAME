// Luật chơi Bắn bi xoắn ốc (Zuma) — hàm thuần, không phụ thuộc DOM/React.

export const BALL_RADIUS = 14
export const BALL_SPACING = BALL_RADIUS * 2
export const CANVAS_SIZE = 480
export const CENTER = CANVAS_SIZE / 2
export const ICE_DURATION = 4
export const REVERSE_PUSH = BALL_SPACING * 4

export const SPECIALS = {
  bomb: { id: 'bomb', name: 'Bi Bom', icon: '💣' },
  reverse: { id: 'reverse', name: 'Bi Lùi', icon: '⏪' },
  ice: { id: 'ice', name: 'Bi Băng', icon: '❄️' },
}
const SPECIAL_LIST = ['bomb', 'reverse', 'ice']

export function rollNextSpecialGap(rng = Math.random) {
  return 10 + Math.floor(rng() * 3) // 10..12
}

export function pickSpecial(rng = Math.random) {
  return SPECIAL_LIST[Math.floor(rng() * SPECIAL_LIST.length)]
}

export const COLORS = [
  { id: 0, name: 'Đỏ', fill: '#ef4444', rim: '#991b1b', light: '#fca5a5' },
  { id: 1, name: 'Xanh dương', fill: '#3b82f6', rim: '#1d4ed8', light: '#93c5fd' },
  { id: 2, name: 'Xanh lá', fill: '#22c55e', rim: '#15803d', light: '#86efac' },
  { id: 3, name: 'Vàng', fill: '#eab308', rim: '#a16207', light: '#fef08a' },
  { id: 4, name: 'Tím', fill: '#a855f7', rim: '#6b21a8', light: '#d8b4fe' },
]

export const MODES = {
  classic: {
    id: 'classic',
    name: 'Cổ điển',
    note: 'Tốc độ vừa, tăng dần qua từng màn',
    baseSpeed: 38,
    speedPerLevel: 7,
    baseCount: 28,
    countPerLevel: 8,
    startColors: 4,
    maxColors: 5,
  },
  speed: {
    id: 'speed',
    name: 'Tốc độ',
    note: 'Bi chạy nhanh, 5 màu ngay từ đầu',
    baseSpeed: 56,
    speedPerLevel: 9,
    baseCount: 36,
    countPerLevel: 10,
    startColors: 5,
    maxColors: 5,
  },
}

/**
 * Tạo đường cong xoắn ốc Archimedean từ ngoài vào trong, chừa tâm cho pháo.
 */
export function buildSpiralPath(
  cx = CENTER,
  cy = CENTER,
  maxR = 212,
  minR = 68,
  turns = 2.65,
  samples = 360
) {
  const pts = []
  let dist = 0
  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    const angle = -Math.PI * 0.5 + t * turns * Math.PI * 2
    const r = maxR - (maxR - minR) * t
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i > 0) {
      const prev = pts[i - 1]
      dist += Math.hypot(x - prev.x, y - prev.y)
    }
    pts.push({ x, y, dist })
  }
  return { points: pts, totalLength: dist }
}

/**
 * Lấy tọa độ và góc tiếp tuyến tại khoảng cách `dist` dọc theo đường cong.
 */
export function samplePath(path, dist) {
  const pts = path.points
  if (dist <= 0) {
    const dx = pts[1].x - pts[0].x
    const dy = pts[1].y - pts[0].y
    return { x: pts[0].x, y: pts[0].y, angle: Math.atan2(dy, dx) }
  }
  if (dist >= path.totalLength) {
    const n = pts.length - 1
    const dx = pts[n].x - pts[n - 1].x
    const dy = pts[n].y - pts[n - 1].y
    return { x: pts[n].x, y: pts[n].y, angle: Math.atan2(dy, dx) }
  }
  let lo = 0
  let hi = pts.length - 1
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (pts[mid].dist <= dist) lo = mid
    else hi = mid
  }
  const a = pts[lo]
  const b = pts[hi]
  const span = b.dist - a.dist || 1
  const f = (dist - a.dist) / span
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  }
}

export function pickColor(chain, colorCount, rng = Math.random) {
  if (chain.length > 0) {
    const present = [...new Set(chain.map(b => b.color))]
    return present[Math.floor(rng() * present.length)]
  }
  return Math.floor(rng() * colorCount)
}

export function createGame(modeId = 'classic', level = 1, rng = Math.random) {
  const mode = MODES[modeId] || MODES.classic
  const path = buildSpiralPath()
  const colorCount = Math.min(mode.maxColors, mode.startColors + (level >= 3 ? 1 : 0))
  const totalBalls = mode.baseCount + (level - 1) * mode.countPerLevel
  const initialCount = Math.min(10, totalBalls)
  const chain = []
  let nextId = 1

  // Sinh chuỗi bi ban đầu có xu hướng nhóm 2 bi cùng màu để dễ tạo combo
  let lastColor = Math.floor(rng() * colorCount)
  let nextSpecialIn = rollNextSpecialGap(rng)
  for (let i = 0; i < initialCount; i++) {
    const color = rng() < 0.35 ? lastColor : Math.floor(rng() * colorCount)
    lastColor = color
    nextSpecialIn--
    let special = null
    if (nextSpecialIn <= 0) {
      special = pickSpecial(rng)
      nextSpecialIn = rollNextSpecialGap(rng)
    }
    chain.push({
      id: nextId++,
      color,
      special,
      dist: (initialCount - 1 - i) * BALL_SPACING,
    })
  }
  // chain[0] là bi dẫn đầu (dist lớn nhất), chain[length-1] là bi đuôi (dist nhỏ nhất)

  const currentBall = pickColor(chain, colorCount, rng)
  const nextBall = pickColor(chain, colorCount, rng)

  return {
    mode: mode.id,
    level,
    path,
    chain,
    nextId,
    colorCount,
    spawnLeft: totalBalls - initialCount,
    nextSpecialIn,
    iceTimer: 0,
    speed: mode.baseSpeed + (level - 1) * mode.speedPerLevel,
    score: 0,
    combo: 0,
    maxCombo: 0,
    currentBall,
    nextBall,
    projectiles: [],
    status: 'playing', // 'playing' | 'won' | 'lost'
    lastPopped: [],
    lastSpecials: [],
  }
}

export function swapBalls(state) {
  if (state.status !== 'playing') return state
  return {
    ...state,
    currentBall: state.nextBall,
    nextBall: state.currentBall,
  }
}

/**
 * Tìm đoạn bi liên tiếp cùng màu chứa chỉ số `index`.
 */
export function findMatchRun(chain, index) {
  if (index < 0 || index >= chain.length) return { start: index, end: index, count: 0 }
  const color = chain[index].color
  let start = index
  let end = index
  while (start > 0 && chain[start - 1].color === color) start--
  while (end < chain.length - 1 && chain[end + 1].color === color) end++
  return { start, end, count: end - start + 1 }
}

/**
 * Chèn bi mới vào chuỗi tại vị trí `insertIdx` (0 = trước bi dẫn đầu).
 * Đẩy các bi phía trước tiến lên để không bị chồng lấn.
 */
export function insertBallAt(chain, insertIdx, color, id) {
  const next = chain.map(b => ({ ...b }))
  const idx = Math.max(0, Math.min(next.length, insertIdx))
  let dist = 0
  if (next.length === 0) {
    dist = BALL_SPACING
  } else if (idx === 0) {
    dist = next[0].dist + BALL_SPACING
  } else if (idx === next.length) {
    dist = Math.max(0, next[next.length - 1].dist - BALL_SPACING)
  } else {
    dist = next[idx].dist + BALL_SPACING * 0.5
  }
  next.splice(idx, 0, { id, color, dist })

  // Đảm bảo khoảng cách tối thiểu BALL_SPACING từ đuôi lên đầu
  for (let i = idx - 1; i >= 0; i--) {
    if (next[i].dist < next[i + 1].dist + BALL_SPACING) {
      next[i].dist = next[i + 1].dist + BALL_SPACING
    }
  }
  return next
}

/**
 * Xử lý nổ nếu tại `triggerIdx` có ≥ 3 bi cùng màu.
 * Nếu trong cụm bị phá có Bi Bom, mở rộng thêm 2 viên ở mỗi bên.
 */
export function resolveMatches(chain, triggerIdx) {
  const run = findMatchRun(chain, triggerIdx)
  if (run.count < 3) {
    return { chain, removed: [], gapIdx: -1, specials: [] }
  }
  let start = run.start
  let end = run.end
  const initialRemoved = chain.slice(start, end + 1)
  if (initialRemoved.some(b => b.special === 'bomb')) {
    start = Math.max(0, start - 2)
    end = Math.min(chain.length - 1, end + 2)
  }
  const removed = chain.slice(start, end + 1)
  const specials = removed.filter(b => b.special).map(b => b.special)
  const next = [...chain.slice(0, start), ...chain.slice(end + 1)]
  return { chain: next, removed, gapIdx: start, specials }
}

/**
 * Đẩy toàn bộ chuỗi bi lùi lại một đoạn (hiệu ứng Bi Lùi).
 */
export function pushChainBack(chain, amount = REVERSE_PUSH) {
  if (chain.length === 0) return chain
  const next = chain.map(b => ({ ...b, dist: Math.max(0, b.dist - amount) }))
  for (let i = next.length - 2; i >= 0; i--) {
    if (next[i].dist < next[i + 1].dist + BALL_SPACING) {
      next[i].dist = next[i + 1].dist + BALL_SPACING
    }
  }
  return next
}

/**
 * Bắn 1 viên bi từ tâm theo góc `angle`.
 */
export function fireProjectile(state, angle, speed = 560, rng = Math.random) {
  if (state.status !== 'playing') return state
  const proj = {
    id: state.nextId,
    x: CENTER + Math.cos(angle) * 28,
    y: CENTER + Math.sin(angle) * 28,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    color: state.currentBall,
  }
  return {
    ...state,
    nextId: state.nextId + 1,
    currentBall: state.nextBall,
    nextBall: pickColor(state.chain, state.colorCount, rng),
    projectiles: [...state.projectiles, proj],
  }
}

/**
 * Cập nhật 1 bước thời gian (dt tính bằng giây).
 */
export function stepGame(state, dt, rng = Math.random) {
  if (state.status !== 'playing') return state
  const safeDt = Math.min(0.05, Math.max(0, dt))
  let chain = state.chain.map(b => ({ ...b }))
  let spawnLeft = state.spawnLeft
  let nextSpecialIn = state.nextSpecialIn ?? rollNextSpecialGap(rng)
  let iceTimer = Math.max(0, (state.iceTimer || 0) - safeDt)
  let nextId = state.nextId
  let score = state.score
  let combo = state.combo
  let maxCombo = state.maxCombo
  let popped = []
  let triggeredSpecials = []

  const effectiveSpeed = iceTimer > 0 ? state.speed * 0.5 : state.speed

  function applySpecials(specials) {
    for (const sp of specials) {
      triggeredSpecials.push(sp)
      if (sp === 'ice') {
        iceTimer = ICE_DURATION
      } else if (sp === 'reverse') {
        chain = pushChainBack(chain, REVERSE_PUSH)
      }
    }
  }

  // 1. Đẩy bi từ đuôi lên đầu
  if (chain.length > 0) {
    // Bi đuôi tiến lên theo tốc độ
    const tail = chain[chain.length - 1]
    tail.dist += effectiveSpeed * safeDt

    // Đẩy các bi liền kề phía trước nếu chạm vào nhau
    for (let i = chain.length - 2; i >= 0; i--) {
      const behind = chain[i + 1]
      const ahead = chain[i]
      const gap = ahead.dist - behind.dist
      if (gap < BALL_SPACING) {
        ahead.dist = behind.dist + BALL_SPACING
      } else if (gap > BALL_SPACING + 0.5 && ahead.color === behind.color) {
        // Hút ngược nhẹ khi 2 đầu khoảng trống cùng màu để tạo phản ứng dây chuyền
        const pull = Math.min(gap - BALL_SPACING, 170 * safeDt)
        for (let j = i; j >= 0; j--) {
          chain[j].dist -= pull
          if (j > 0 && chain[j - 1].dist - chain[j].dist > BALL_SPACING + 1) break
        }
        // Nếu vừa khép kín khoảng trống, kiểm tra nổ dây chuyền!
        if (chain[i].dist - chain[i + 1].dist <= BALL_SPACING + 0.8) {
          const res = resolveMatches(chain, i)
          if (res.removed.length >= 3) {
            chain = res.chain
            combo += 1
            maxCombo = Math.max(maxCombo, combo)
            score += res.removed.length * 15 * combo
            popped.push(...res.removed.map(b => ({ ...b, combo })))
            applySpecials(res.specials)
            break
          }
        }
      }
    }
  }

  // 2. Sinh thêm bi ở đầu đường vào
  if (spawnLeft > 0) {
    const tailDist = chain.length > 0 ? chain[chain.length - 1].dist : BALL_SPACING * 2
    if (tailDist >= BALL_SPACING) {
      const lastColor = chain.length > 0 ? chain[chain.length - 1].color : 0
      const color = rng() < 0.3 ? lastColor : Math.floor(rng() * state.colorCount)
      nextSpecialIn--
      let special = null
      if (nextSpecialIn <= 0) {
        special = pickSpecial(rng)
        nextSpecialIn = rollNextSpecialGap(rng)
      }
      chain.push({
        id: nextId++,
        color,
        special,
        dist: Math.max(0, tailDist - BALL_SPACING),
      })
      spawnLeft--
    }
  }

  // 3. Cập nhật đạn bi và kiểm tra va chạm với chuỗi
  const remainingProj = []
  for (const p of state.projectiles) {
    const nx = p.x + p.vx * safeDt
    const ny = p.y + p.vy * safeDt
    if (nx < -30 || nx > CANVAS_SIZE + 30 || ny < -30 || ny > CANVAS_SIZE + 30) {
      continue
    }

    let hitIdx = -1
    let bestD = Infinity
    for (let i = 0; i < chain.length; i++) {
      const pos = samplePath(state.path, chain[i].dist)
      const d = Math.hypot(nx - pos.x, ny - pos.y)
      if (d <= BALL_RADIUS * 1.95 && d < bestD) {
        bestD = d
        hitIdx = i
      }
    }

    if (hitIdx >= 0) {
      // Xác định chèn trước hay sau bi va chạm
      const hitPos = samplePath(state.path, chain[hitIdx].dist)
      const aheadPos = samplePath(state.path, chain[hitIdx].dist + 6)
      const tx = aheadPos.x - hitPos.x
      const ty = aheadPos.y - hitPos.y
      const dot = (nx - hitPos.x) * tx + (ny - hitPos.y) * ty
      const insertIdx = dot >= 0 ? hitIdx : hitIdx + 1

      chain = insertBallAt(chain, insertIdx, p.color, p.id)
      const res = resolveMatches(chain, insertIdx)
      if (res.removed.length >= 3) {
        chain = res.chain
        combo += 1
        maxCombo = Math.max(maxCombo, combo)
        score += res.removed.length * 10 * combo
        popped.push(...res.removed.map(b => ({ ...b, combo })))
        applySpecials(res.specials)
      } else {
        combo = 0
      }
    } else {
      remainingProj.push({ ...p, x: nx, y: ny })
    }
  }

  // 4. Kiểm tra thắng / thua
  let status = 'playing'
  if (chain.length === 0 && spawnLeft === 0) {
    status = 'won'
    score += 200 * state.level
  } else if (chain.length > 0 && chain[0].dist >= state.path.totalLength) {
    status = 'lost'
  }

  // Đảm bảo bi hiện tại luôn có màu tồn tại nếu chuỗi còn bi
  let currentBall = state.currentBall
  let nextBall = state.nextBall
  if (chain.length > 0) {
    const present = new Set(chain.map(b => b.color))
    if (!present.has(currentBall)) currentBall = pickColor(chain, state.colorCount, rng)
    if (!present.has(nextBall)) nextBall = pickColor(chain, state.colorCount, rng)
  }

  return {
    ...state,
    chain,
    spawnLeft,
    nextSpecialIn,
    iceTimer,
    nextId,
    score,
    combo,
    maxCombo,
    currentBall,
    nextBall,
    projectiles: remainingProj,
    status,
    lastPopped: popped,
    lastSpecials: triggeredSpecials,
  }
}
