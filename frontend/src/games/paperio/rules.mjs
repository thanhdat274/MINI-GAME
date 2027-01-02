// Luật chơi Chiếm đất tốc độ (Paper.io) — hàm thuần, không phụ thuộc DOM/React.

export const GRID_SIZE = 52

export const MODES = {
  normal: { id: 'normal', label: 'Đấu thường', speed: 7.4, botCount: 5, note: 'Nhịp vừa phải, 5 đối thủ AI' },
  fast: { id: 'fast', label: 'Tốc độ cao', speed: 10.6, botCount: 6, note: 'Cực nhanh, 6 đối thủ AI' },
}

export const SKINS = {
  default: {
    id: 'default',
    label: 'Mặc định',
    unlockPct: 0,
    color: { fill: '#3b82f6', head: '#1d4ed8', trail: '#93c5fd', dark: '#1e40af' },
  },
  gold: {
    id: 'gold',
    label: 'Hoàng Kim',
    unlockPct: 15,
    color: { fill: '#f59e0b', head: '#b45309', trail: '#fde68a', dark: '#92400e' },
  },
  neon: {
    id: 'neon',
    label: 'Neon',
    unlockPct: 25,
    color: { fill: '#06b6d4', head: '#0e7490', trail: '#a5f3fc', dark: '#164e63' },
  },
  dragon: {
    id: 'dragon',
    label: 'Rồng Lửa',
    unlockPct: 40,
    color: { fill: '#dc2626', head: '#991b1b', trail: '#fca5a5', dark: '#7f1d1d' },
  },
}

export const POWERUP_TYPES = {
  speed: { id: 'speed', icon: '⚡', label: 'Tăng tốc', duration: 4, color: '#eab308' },
  shield: { id: 'shield', icon: '🛡️', label: 'Khiên', duration: 4, color: '#38bdf8' },
  freeze: { id: 'freeze', icon: '❄️', label: 'Đóng băng', duration: 3, color: '#818cf8' },
}

export const POWERUP_INTERVAL = 8

export const DIRS = {
  up: { dx: 0, dy: -1, opp: 'down' },
  down: { dx: 0, dy: 1, opp: 'up' },
  left: { dx: -1, dy: 0, opp: 'right' },
  right: { dx: 1, dy: 0, opp: 'left' },
}

const PALETTE = [
  { fill: '#3b82f6', head: '#1d4ed8', trail: '#93c5fd', dark: '#1e40af' }, // Player (xanh dương)
  { fill: '#ef4444', head: '#b91c1c', trail: '#fca5a5', dark: '#991b1b' },
  { fill: '#10b981', head: '#047857', trail: '#6ee7b7', dark: '#065f46' },
  { fill: '#f59e0b', head: '#b45309', trail: '#fcd34d', dark: '#92400e' },
  { fill: '#a855f7', head: '#7e22ce', trail: '#d8b4fe', dark: '#6b21a8' },
  { fill: '#ec4899', head: '#be185d', trail: '#f9a8d4', dark: '#9d174d' },
  { fill: '#06b6d4', head: '#0e7490', trail: '#67e8f9', dark: '#155e75' },
]

const BOT_NAMES = ['Sói Xám', 'Cáo Đỏ', 'Báo Đen', 'Đại Bàng', 'Hổ Vàng', 'Rồng Xanh', 'Mèo Nhanh']

export function idx(x, y, size = GRID_SIZE) {
  return y * size + x
}

export function inBounds(x, y, size = GRID_SIZE) {
  return x >= 0 && y >= 0 && x < size && y < size
}

export function setDirection(entity, nextDir) {
  if (!DIRS[nextDir]) return false
  if (DIRS[entity.dir]?.opp === nextDir) return false
  entity.nextDir = nextDir
  return true
}

function claimStartBlock(grid, size, id, cx, cy) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx
      const ny = cy + dy
      if (inBounds(nx, ny, size)) grid[idx(nx, ny, size)] = id
    }
  }
}

function clearOwner(grid, trailGrid, id) {
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === id) grid[i] = 0
    if (trailGrid[i] === id) trailGrid[i] = 0
  }
}

function findSpawn(grid, size, rand = Math.random) {
  const margin = 5
  let best = { x: Math.floor(size / 2), y: Math.floor(size / 2) }
  for (let tries = 0; tries < 40; tries++) {
    const cx = margin + Math.floor(rand() * (size - margin * 2))
    const cy = margin + Math.floor(rand() * (size - margin * 2))
    let clear = true
    for (let dy = -3; dy <= 3 && clear; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (grid[idx(cx + dx, cy + dy, size)] !== 0) {
          clear = false
          break
        }
      }
    }
    if (clear) return { x: cx, y: cy }
    best = { x: cx, y: cy }
  }
  return best
}

function makeEntity(id, name, isPlayer, x, y, colorIdx, customColor = null) {
  const dirs = ['up', 'down', 'left', 'right']
  const dir = dirs[id % 4]
  return {
    id,
    name,
    isPlayer,
    color: customColor || PALETTE[colorIdx % PALETTE.length],
    x: x + 0.5,
    y: y + 0.5,
    cellX: x,
    cellY: y,
    dir,
    nextDir: dir,
    trail: [],
    alive: true,
    respawnTimer: 0,
    kills: 0,
    aiTimer: 0,
    aiReturning: false,
    speedTimer: 0,
    shieldTimer: 0,
  }
}

export function createGame(modeId = 'normal', playerName = 'Bạn', rand = Math.random, skinId = 'default') {
  const mode = MODES[modeId] || MODES.normal
  const skin = SKINS[skinId] || SKINS.default
  const size = GRID_SIZE
  const grid = new Uint8Array(size * size)
  const trailGrid = new Uint8Array(size * size)

  const pPos = { x: Math.floor(size / 2), y: Math.floor(size / 2) }
  const player = makeEntity(1, playerName || 'Bạn', true, pPos.x, pPos.y, 0, skin.color)
  claimStartBlock(grid, size, 1, pPos.x, pPos.y)

  const entities = [player]
  for (let i = 0; i < mode.botCount; i++) {
    const id = i + 2
    const pos = findSpawn(grid, size, rand)
    const bot = makeEntity(id, BOT_NAMES[i % BOT_NAMES.length], false, pos.x, pos.y, i + 1)
    claimStartBlock(grid, size, id, pos.x, pos.y)
    entities.push(bot)
  }

  return {
    size,
    mode,
    skinId: skin.id,
    grid,
    trailGrid,
    entities,
    powerups: [],
    nextPowerupId: 1,
    powerupTimer: POWERUP_INTERVAL,
    freezeTimer: 0,
    over: false,
    won: false,
    cause: '',
    elapsed: 0,
    events: [],
  }
}

export function spawnPowerup(state, rand = Math.random) {
  const keys = Object.keys(POWERUP_TYPES)
  const type = keys[Math.floor(rand() * keys.length)]
  const margin = 4
  const x = margin + Math.floor(rand() * (state.size - margin * 2))
  const y = margin + Math.floor(rand() * (state.size - margin * 2))
  const item = { id: state.nextPowerupId++, type, x, y }
  state.powerups.push(item)
  return item
}

// Flood fill từ viền ngoài (mở rộng +1 ô) để tìm tất cả ô bị bao kín bởi lãnh thổ của ownerId.
export function captureTerritory(grid, size, ownerId, trail) {
  let gained = 0
  for (const [tx, ty] of trail) {
    if (inBounds(tx, ty, size)) {
      const k = idx(tx, ty, size)
      if (grid[k] !== ownerId) {
        grid[k] = ownerId
        gained++
      }
    }
  }

  const pw = size + 2
  const visited = new Uint8Array(pw * pw)
  const queue = new Int32Array(pw * pw)
  let head = 0
  let tail = 0

  visited[0] = 1
  queue[tail++] = 0

  while (head < tail) {
    const cur = queue[head++]
    const px = cur % pw
    const py = (cur - px) / pw

    const neighbors = [
      [px + 1, py],
      [px - 1, py],
      [px, py + 1],
      [px, py - 1],
    ]
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= pw || ny >= pw) continue
      const ni = ny * pw + nx
      if (visited[ni]) continue
      const gx = nx - 1
      const gy = ny - 1
      if (gx >= 0 && gy >= 0 && gx < size && gy < size && grid[idx(gx, gy, size)] === ownerId) {
        continue
      }
      visited[ni] = 1
      queue[tail++] = ni
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!visited[(y + 1) * pw + (x + 1)]) {
        const k = idx(x, y, size)
        if (grid[k] !== ownerId) {
          grid[k] = ownerId
          gained++
        }
      }
    }
  }

  return gained
}

function killEntity(state, victim, killer, reason) {
  if (!victim.alive) return
  victim.alive = false
  victim.trail = []
  clearOwner(state.grid, state.trailGrid, victim.id)
  if (killer && killer.id !== victim.id) {
    killer.kills++
    state.events.push({ type: 'kill', killer: killer.id, victim: victim.id, killerName: killer.name, victimName: victim.name })
  }
  if (victim.isPlayer) {
    state.over = true
    state.cause = reason
  } else {
    victim.respawnTimer = 3.5
  }
}

function chooseBotDir(state, bot, rand) {
  const { size, grid, trailGrid } = state
  const dirs = ['up', 'down', 'left', 'right'].filter(d => DIRS[bot.dir].opp !== d)

  // Tìm hướng an toàn không đâm tường và không cắt đuôi mình
  const safe = dirs.filter(d => {
    const nx = bot.cellX + DIRS[d].dx
    const ny = bot.cellY + DIRS[d].dy
    if (!inBounds(nx, ny, size)) return false
    if (trailGrid[idx(nx, ny, size)] === bot.id) return false
    return true
  })

  if (!safe.length) return

  // Nếu có đuôi địch ngay cạnh -> cắt luôn
  for (const d of safe) {
    const nx = bot.cellX + DIRS[d].dx
    const ny = bot.cellY + DIRS[d].dy
    const t = trailGrid[idx(nx, ny, size)]
    if (t !== 0 && t !== bot.id) {
      bot.nextDir = d
      return
    }
  }

  // Nếu đuôi dài hoặc đang quay về -> ưu tiên hướng về lãnh thổ của mình
  if (bot.trail.length > 7) bot.aiReturning = true
  if (bot.trail.length === 0) bot.aiReturning = false

  if (bot.aiReturning) {
    // Tìm ô lãnh thổ gần nhất trong phạm vi nhỏ
    let bestDir = safe[0]
    let bestScore = -1e9
    for (const d of safe) {
      let score = 0
      const nx = bot.cellX + DIRS[d].dx
      const ny = bot.cellY + DIRS[d].dy
      if (grid[idx(nx, ny, size)] === bot.id) score += 100
      // Quét tia 10 ô theo hướng d
      for (let step = 1; step <= 10; step++) {
        const sx = bot.cellX + DIRS[d].dx * step
        const sy = bot.cellY + DIRS[d].dy * step
        if (!inBounds(sx, sy, size)) break
        if (grid[idx(sx, sy, size)] === bot.id) {
          score += 30 - step * 2
          break
        }
      }
      // Tránh sát tường
      const distWall = Math.min(nx, ny, size - 1 - nx, size - 1 - ny)
      score += Math.min(distWall, 4)
      if (score > bestScore) {
        bestScore = score
        bestDir = d
      }
    }
    bot.nextDir = bestDir
    return
  }

  // Đang mở rộng: ưu tiên đi thẳng hoặc rẽ tránh tường
  const scored = safe.map(d => {
    const nx = bot.cellX + DIRS[d].dx
    const ny = bot.cellY + DIRS[d].dy
    const distWall = Math.min(nx, ny, size - 1 - nx, size - 1 - ny)
    let score = Math.min(distWall, 5) * 2
    if (d === bot.dir) score += 3
    if (grid[idx(nx, ny, size)] !== bot.id) score += 2
    score += rand() * 4
    return { d, score }
  })
  scored.sort((a, b) => b.score - a.score)
  bot.nextDir = scored[0].d
}

export function stepGame(state, dt, rand = Math.random) {
  if (state.over) return state
  const clampedDt = Math.min(dt, 0.05)
  state.elapsed += clampedDt
  state.events = []

  const { size, grid, trailGrid, entities, mode } = state

  // Cập nhật thời gian hiệu ứng & sinh vật phẩm
  if (state.freezeTimer > 0) {
    state.freezeTimer = Math.max(0, state.freezeTimer - clampedDt)
  }
  state.powerupTimer -= clampedDt
  if (state.powerupTimer <= 0) {
    state.powerupTimer = POWERUP_INTERVAL
    if (state.powerups.length < 3) {
      spawnPowerup(state, rand)
    }
  }

  // Hồi sinh bot & giảm timer vật phẩm
  for (const ent of entities) {
    if (ent.speedTimer > 0) ent.speedTimer = Math.max(0, ent.speedTimer - clampedDt)
    if (ent.shieldTimer > 0) ent.shieldTimer = Math.max(0, ent.shieldTimer - clampedDt)
    if (!ent.alive && !ent.isPlayer) {
      ent.respawnTimer -= clampedDt
      if (ent.respawnTimer <= 0) {
        const pos = findSpawn(grid, size, rand)
        ent.x = pos.x + 0.5
        ent.y = pos.y + 0.5
        ent.cellX = pos.x
        ent.cellY = pos.y
        ent.trail = []
        ent.alive = true
        ent.aiReturning = false
        claimStartBlock(grid, size, ent.id, pos.x, pos.y)
      }
    }
  }

  // Di chuyển từng thực thể
  for (const ent of entities) {
    if (!ent.alive) continue
    if (!ent.isPlayer && state.freezeTimer > 0) continue

    const baseSpeed = ent.isPlayer ? mode.speed : mode.speed * 0.92
    const speed = ent.speedTimer > 0 ? baseSpeed * 1.45 : baseSpeed
    const d = DIRS[ent.dir]
    const prevX = ent.x
    const prevY = ent.y
    ent.x += d.dx * speed * clampedDt
    ent.y += d.dy * speed * clampedDt

    // Kiểm tra đi qua tâm ô mới để đổi hướng mượt
    const cx = Math.floor(ent.x)
    const cy = Math.floor(ent.y)

    const crossedCenter =
      (d.dx > 0 && prevX < ent.cellX + 0.5 && ent.x >= ent.cellX + 0.5) ||
      (d.dx < 0 && prevX > ent.cellX + 0.5 && ent.x <= ent.cellX + 0.5) ||
      (d.dy > 0 && prevY < ent.cellY + 0.5 && ent.y >= ent.cellY + 0.5) ||
      (d.dy < 0 && prevY > ent.cellY + 0.5 && ent.y <= ent.cellY + 0.5)

    if (crossedCenter && ent.nextDir !== ent.dir) {
      ent.dir = ent.nextDir
      ent.x = ent.cellX + 0.5
      ent.y = ent.cellY + 0.5
    }

    if (cx !== ent.cellX || cy !== ent.cellY) {
      if (!inBounds(cx, cy, size)) {
        killEntity(state, ent, null, 'Bạn đã đâm vào tường đấu trường!')
        continue
      }

      ent.cellX = cx
      ent.cellY = cy

      // Đổi hướng ngay tại ô mới nếu người chơi bấm sẵn
      if (!ent.isPlayer) {
        ent.aiTimer++
        if (ent.aiTimer >= 2 || ent.trail.length > 6 || cx <= 2 || cy <= 2 || cx >= size - 3 || cy >= size - 3) {
          ent.aiTimer = 0
          chooseBotDir(state, ent, rand)
        }
      }

      const cellIdx = idx(cx, cy, size)

      // Nhặt vật phẩm trên đấu trường (người chơi)
      if (ent.isPlayer && state.powerups.length > 0) {
        const pIdx = state.powerups.findIndex(p => Math.abs(p.x - cx) <= 1 && Math.abs(p.y - cy) <= 1)
        if (pIdx !== -1) {
          const [picked] = state.powerups.splice(pIdx, 1)
          const cfg = POWERUP_TYPES[picked.type]
          if (picked.type === 'speed') ent.speedTimer = cfg.duration
          else if (picked.type === 'shield') ent.shieldTimer = cfg.duration
          else if (picked.type === 'freeze') state.freezeTimer = cfg.duration
          state.events.push({ type: 'powerup', id: ent.id, powerup: picked.type })
        }
      }

      const hitTrailOwner = trailGrid[cellIdx]

      if (hitTrailOwner !== 0) {
        if (hitTrailOwner === ent.id) {
          killEntity(state, ent, null, 'Bạn đã tự cắt đuôi của chính mình!')
          continue
        } else {
          const victim = entities.find(e => e.id === hitTrailOwner)
          if (victim && victim.shieldTimer <= 0) {
            killEntity(state, victim, ent, `Đuôi của bạn bị ${ent.name} cắt đứt!`)
          }
        }
      }

      if (grid[cellIdx] === ent.id) {
        if (ent.trail.length > 0) {
          for (const [tx, ty] of ent.trail) {
            if (inBounds(tx, ty, size) && trailGrid[idx(tx, ty, size)] === ent.id) {
              trailGrid[idx(tx, ty, size)] = 0
            }
          }
          const gained = captureTerritory(grid, size, ent.id, ent.trail)
          ent.trail = []
          ent.aiReturning = false
          state.events.push({ type: 'capture', id: ent.id, gained })
        }
      } else {
        ent.trail.push([cx, cy])
        trailGrid[cellIdx] = ent.id
      }
    }
  }

  // Kiểm tra chiến thắng (chiếm >= 95% bản đồ)
  const board = getLeaderboard(state)
  const pRow = board.find(r => r.isPlayer)
  if (pRow && pRow.pct >= 95) {
    state.over = true
    state.won = true
    state.cause = 'Bạn đã thống trị toàn bộ đấu trường!'
  }

  return state
}

export function getLeaderboard(state) {
  const counts = new Map()
  const total = state.size * state.size
  for (let i = 0; i < state.grid.length; i++) {
    const id = state.grid[i]
    if (id !== 0) counts.set(id, (counts.get(id) || 0) + 1)
  }
  return state.entities
    .map(e => ({
      id: e.id,
      name: e.name,
      color: e.color.fill,
      cells: counts.get(e.id) || 0,
      pct: Math.round(((counts.get(e.id) || 0) / total) * 1000) / 10,
      alive: e.alive,
      isPlayer: e.isPlayer,
      kills: e.kills,
    }))
    .sort((a, b) => b.cells - a.cells)
}
