// Smart AI bot controllers for Rắn săn mồi online
// Supports 'easy', 'medium', and 'hard' difficulty levels.

export const BOT_NAMES = [
  'Thỏ Bông',
  'Gấu Mây',
  'Mèo Mít',
  'Cáo Kem',
  'Cú Đêm',
  'Vịt Xoài',
  'Nai Khoai',
  'Rắn Hổ',
  'Rồng Con',
  'Sóc Nhanh',
  'Tôm Hùm',
  'Cua Đỏ',
  'Ếch Xanh',
  'Cá Mập',
  'Báo Đốm',
  'Sói Bạc',
  'Hổ Vằn',
  'Mực Ống',
]

export const DIFFICULTY_CONFIG = {
  easy: {
    visionRadius: 340,
    lookahead: [65, 125],
    wallMargin: 150,
    boostChance: 0.05,
    cutoffAggression: 0,
    wobble: 0.35,
    predictEnemy: false,
  },
  medium: {
    visionRadius: 520,
    lookahead: [70, 140, 210],
    wallMargin: 190,
    boostChance: 0.35,
    cutoffAggression: 0.45,
    wobble: 0.12,
    predictEnemy: false,
  },
  hard: {
    visionRadius: 720,
    lookahead: [65, 130, 200, 270],
    wallMargin: 230,
    boostChance: 0.72,
    cutoffAggression: 0.85,
    wobble: 0.03,
    predictEnemy: true,
  },
}

const RAY_OFFSETS = [0, -0.35, 0.35, -0.75, 0.75, -1.2, 1.2, -1.75, 1.75, Math.PI]

function normalizeAngle(a) {
  let r = a
  while (r > Math.PI) r -= Math.PI * 2
  while (r < -Math.PI) r += Math.PI * 2
  return r
}

export function pickBotName(usedNames = [], rng = Math.random) {
  const used = new Set(usedNames)
  const available = BOT_NAMES.filter((n) => !used.has(n))
  if (available.length > 0) {
    return available[Math.floor(rng() * available.length)]
  }
  const base = BOT_NAMES[Math.floor(rng() * BOT_NAMES.length)]
  return `${base} ${Math.floor(rng() * 90 + 10)}`
}

// Compute minimum squared clearance from point (px, py) to all other alive snakes
function pointDanger(px, py, bot, snakes, safeRadius, predictEnemy, rocks) {
  let danger = 0

  // Arena / royale zone boundary danger
  const distFromCenter = Math.hypot(px, py)
  const wallGap = safeRadius - distFromCenter
  if (wallGap <= 0) return 1e6
  if (wallGap < 140) {
    danger += ((140 - wallGap) / 140) * 600
  }

  for (let i = 0; i < rocks.length; i++) {
    const gap = Math.hypot(px - rocks[i].x, py - rocks[i].y) - rocks[i].r - bot.radius
    if (gap < 10) return 1e5
    if (gap < 40) danger += (40 - gap) * 6
  }

  for (let i = 0; i < snakes.length; i++) {
    const other = snakes[i]
    if (!other.alive || other.id === bot.id || (bot.team && other.team === bot.team)) continue

    // Coarse bounding check using head + max extent
    const headDx = px - other.x
    const headDy = py - other.y
    const maxSpan = other.segments.length * 9 + 180
    if (headDx * headDx + headDy * headDy > maxSpan * maxSpan) continue

    const safeDist = bot.radius + other.radius + 26
    const safeDistSq = safeDist * safeDist

    // Predict enemy head forward on hard difficulty
    if (predictEnemy) {
      const predX = other.x + Math.cos(other.angle) * other.speed * 0.32
      const predY = other.y + Math.sin(other.angle) * other.speed * 0.32
      const pdx = px - predX
      const pdy = py - predY
      const pdSq = pdx * pdx + pdy * pdy
      if (pdSq < safeDistSq * 2.2) {
        danger += 900 / (Math.sqrt(pdSq) + 8)
      }
    }

    const segs = other.segments
    // Sample every 2nd segment for fast O(N) lookahead
    const step = segs.length > 40 ? 2 : 1
    for (let j = 0; j < segs.length; j += step) {
      const s = segs[j]
      const dx = px - s.x
      const dy = py - s.y
      const dSq = dx * dx + dy * dy
      if (dSq < safeDistSq) {
        return 1e5
      }
      if (dSq < safeDistSq * 3.2) {
        danger += 220 / (Math.sqrt(dSq) + 10)
      }
    }
  }

  return danger
}

function evaluateRay(bot, angle, distances, snakes, safeRadius, predictEnemy, rocks) {
  let totalDanger = 0
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  for (let i = 0; i < distances.length; i++) {
    const d = distances[i]
    const px = bot.x + cos * d
    const py = bot.y + sin * d
    const weight = 1.4 - i * 0.25
    const ptDanger = pointDanger(px, py, bot, snakes, safeRadius, predictEnemy, rocks)
    totalDanger += ptDanger * Math.max(0.35, weight)
    if (ptDanger >= 1e5) {
      // Immediate obstruction closer = much worse
      totalDanger += (distances.length - i) * 5000
      break
    }
  }
  return totalDanger
}

export function computeBotInput(bot, state, difficulty = 'medium', _dt = 1 / 60, rng = Math.random) {
  const cfg = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.medium
  const safeRadius = Math.min(state.arenaRadius, state.zoneRadius || state.arenaRadius)
  const snakes = state.snakes || []
  const rocks = state.rocks || []
  // Trên băng phải nhìn theo hướng đang trượt và né tường sớm hơn.
  const icy = state.map === 'ice'
  const wallMargin = cfg.wallMargin * (icy ? 1.5 : 1)
  const heading = icy ? Math.atan2(bot.vy, bot.vx) : bot.angle

  // 1. Urgent wall / royale zone avoidance
  const distFromCenter = Math.hypot(bot.x, bot.y)
  if (distFromCenter > safeRadius - wallMargin) {
    const inward = Math.atan2(-bot.y, -bot.x)
    // Check if straight inward is safe; if not, pick safest angle biased inward
    let bestAngle = inward
    let bestScore = Infinity
    for (let i = 0; i < RAY_OFFSETS.length; i++) {
      const cand = normalizeAngle(inward + RAY_OFFSETS[i] * 0.6)
      const danger = evaluateRay(bot, cand, cfg.lookahead, snakes, safeRadius, cfg.predictEnemy, rocks)
      const turnPenalty = Math.abs(normalizeAngle(cand - inward)) * 35
      if (danger + turnPenalty < bestScore) {
        bestScore = danger + turnPenalty
        bestAngle = cand
      }
    }
    const needBoost = distFromCenter > safeRadius - 60 && bot.length > 14
    return { targetAngle: bestAngle, boost: needBoost }
  }

  // 2. Check immediate forward danger
  const forwardDanger = evaluateRay(bot, heading, cfg.lookahead, snakes, safeRadius, cfg.predictEnemy, rocks)
  if (forwardDanger > 180) {
    let safestAngle = bot.angle
    let lowestDanger = forwardDanger
    for (let i = 1; i < RAY_OFFSETS.length; i++) {
      const cand = normalizeAngle(bot.angle + RAY_OFFSETS[i])
      const d = evaluateRay(bot, cand, cfg.lookahead, snakes, safeRadius, cfg.predictEnemy, rocks)
      const turnCost = Math.abs(RAY_OFFSETS[i]) * 18
      if (d + turnCost < lowestDanger) {
        lowestDanger = d + turnCost
        safestAngle = cand
      }
    }
    return {
      targetAngle: safestAngle,
      boost: false,
    }
  }

  // 3. Look for power-ups and high-value food (especially death loot)
  let bestTarget = null
  let bestTargetScore = -Infinity
  let bestTargetIsHighValue = false

  const visionSq = cfg.visionRadius * cfg.visionRadius
  const powerups = state.powerups || []
  for (let i = 0; i < powerups.length; i++) {
    const pu = powerups[i]
    if (Math.hypot(pu.x, pu.y) > safeRadius - 80) continue
    const dx = pu.x - bot.x
    const dy = pu.y - bot.y
    const dSq = dx * dx + dy * dy
    if (dSq > visionSq * 1.3) continue
    const dist = Math.sqrt(dSq)
    const val = pu.type === 'shield' ? 95 : pu.type === 'magnet' ? 85 : 75
    const score = val / (dist + 45)
    if (score > bestTargetScore) {
      bestTargetScore = score
      bestTarget = pu
      bestTargetIsHighValue = true
    }
  }

  // Vương miện: chưa ai giữ thì chạy tới nhặt, có người giữ thì đuổi theo chặn đầu.
  const crown = state.crown
  if (crown && crown.holder !== bot.id) {
    const holder = snakes.find((s) => s.id === crown.holder)
    const goal = holder
      ? { x: holder.x + Math.cos(holder.angle) * 150, y: holder.y + Math.sin(holder.angle) * 150 }
      : crown
    const dist = Math.hypot(goal.x - bot.x, goal.y - bot.y)
    const reach = cfg.visionRadius * (holder ? 1.4 : 2.4)
    if (dist < reach && Math.hypot(goal.x, goal.y) < safeRadius - 80) {
      bestTargetScore = (holder ? 30 + cfg.cutoffAggression * 60 : 160) / (dist + 45)
      bestTarget = goal
      bestTargetIsHighValue = true
    }
  }

  const food = state.food || []
  for (let i = 0; i < food.length; i++) {
    const f = food[i]
    const dx = f.x - bot.x
    const dy = f.y - bot.y
    const dSq = dx * dx + dy * dy
    if (dSq > visionSq) continue
    if (Math.hypot(f.x, f.y) > safeRadius - 70) continue
    const dist = Math.sqrt(dSq)
    const weight = f.isLoot ? f.value * 2.4 : f.big ? f.value * 1.8 : f.value
    const score = weight / (dist + 35)
    if (score > bestTargetScore) {
      bestTargetScore = score
      bestTarget = f
      bestTargetIsHighValue = Boolean(f.isLoot || f.big)
    }
  }

  // 4. Aggressive cut-off opportunity on medium/hard
  let cutoffAngle = null
  if (cfg.cutoffAggression > 0 && (bot.length > 18 || (bot.powerups && bot.powerups.turbo > 0))) {
    for (let i = 0; i < snakes.length; i++) {
      const rival = snakes[i]
      if (!rival.alive || rival.id === bot.id || (bot.team && rival.team === bot.team)) continue
      const dx = rival.x - bot.x
      const dy = rival.y - bot.y
      const dist = Math.hypot(dx, dy)
      if (dist > 95 && dist < 260) {
        // Intercept point ahead of rival's nose
        const leadX = rival.x + Math.cos(rival.angle) * 115
        const leadY = rival.y + Math.sin(rival.angle) * 115
        if (Math.hypot(leadX, leadY) < safeRadius - 120) {
          const cand = Math.atan2(leadY - bot.y, leadX - bot.x)
          const candDanger = evaluateRay(bot, cand, cfg.lookahead.slice(0, 2), snakes, safeRadius, cfg.predictEnemy, rocks)
          if (candDanger < 120 && rng() < cfg.cutoffAggression) {
            cutoffAngle = cand
            break
          }
        }
      }
    }
  }

  let desiredAngle = bot.angle
  let wantBoost = false

  if (cutoffAngle !== null) {
    desiredAngle = cutoffAngle
    wantBoost = true
  } else if (bestTarget) {
    desiredAngle = Math.atan2(bestTarget.y - bot.y, bestTarget.x - bot.x)
    const targetDanger = evaluateRay(bot, desiredAngle, cfg.lookahead.slice(0, 2), snakes, safeRadius, cfg.predictEnemy, rocks)
    if (targetDanger > 180) {
      // Abort unsafe food target
      desiredAngle = bot.angle
    } else if (bestTargetIsHighValue && (bot.length > 16 || (bot.powerups && bot.powerups.turbo > 0))) {
      const dist = Math.hypot(bestTarget.x - bot.x, bestTarget.y - bot.y)
      if (dist > 70 && dist < 320 && rng() < cfg.boostChance) {
        wantBoost = true
      }
    }
  } else {
    // Gentle wandering toward center-ish open space
    const toCenter = Math.atan2(-bot.y, -bot.x)
    const drift = (rng() - 0.5) * 0.45
    desiredAngle = distFromCenter > safeRadius * 0.55
      ? normalizeAngle(bot.angle + normalizeAngle(toCenter - bot.angle) * 0.25)
      : normalizeAngle(bot.angle + drift)
  }

  // Slight organic wobble (more on easy, minimal on hard)
  if (cfg.wobble > 0) {
    desiredAngle = normalizeAngle(desiredAngle + (rng() - 0.5) * cfg.wobble)
  }

  // Free turbo boost when clear ahead
  if (!wantBoost && bot.powerups && bot.powerups.turbo > 0 && forwardDanger < 60) {
    wantBoost = true
  }

  return {
    targetAngle: desiredAngle,
    boost: wantBoost,
  }
}
