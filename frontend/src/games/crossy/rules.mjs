export const COLS = 9
export const VISIBLE_ROWS = 12
export const CELL = 44
export const WIDTH = COLS * CELL
export const HEIGHT = VISIBLE_ROWS * CELL

export const MODES = [
  ['classic', 'Cổ điển', 'Nhịp độ vừa phải, tăng dần theo quãng đường'],
  ['rush', 'Giờ cao điểm', 'Xe cộ đông đúc và chạy nhanh hơn'],
]

export const MODE_LABELS = {
  classic: 'Cổ điển',
  rush: 'Giờ cao điểm',
}

export const CHARACTERS = [
  ['duck', '🐥 Vịt Vàng', 'Chú vịt vàng cổ điển'],
  ['frog', '🐸 Ếch Xanh', 'Chú ếch xanh nhanh nhẹn'],
  ['rooster', '🐓 Gà Trống', 'Chú gà trống oai vệ'],
]

export const RAIL_WARN_TIME = 1.5

const CAR_COLORS = ['#ef4444', '#3b82f6', '#f59e0b', '#a855f7', '#10b981', '#ec4899']

export function createLane(rowIndex, mode = 'classic', rng = Math.random) {
  if (rowIndex <= 0) {
    const trees = []
    if (rowIndex < 0) {
      for (let c = 0; c < COLS; c++) {
        if (c !== 4 && rng() < 0.35) trees.push(c)
      }
    }
    return { row: rowIndex, type: 'grass', trees, items: [], dir: 1, speed: 0, coin: null }
  }

  const rush = mode === 'rush'
  const diff = Math.min(1, rowIndex / 45)
  const roll = rng()
  let type = 'grass'
  if (rowIndex >= 3 && roll < (rush ? 0.13 : 0.1)) {
    type = 'rail'
  } else if (rush) {
    if (roll < 0.6) type = 'road'
    else if (roll < 0.86) type = 'river'
  } else {
    if (roll < 0.48) type = 'road'
    else if (roll < 0.74) type = 'river'
  }

  const dir = rng() < 0.5 ? 1 : -1

  if (type === 'rail') {
    const coin = rng() < 0.25 ? Math.floor(rng() * COLS) : null
    const railInterval = (rush ? 3.2 : 4.4) + rng() * 2.5
    return {
      row: rowIndex,
      type: 'rail',
      trees: [],
      items: [],
      dir,
      speed: rush ? 22 : 18,
      coin,
      railState: 'idle',
      railTimer: 1.8 + rng() * 3.0,
      railInterval,
    }
  }

  if (type === 'grass') {
    const trees = []
    const treeChance = 0.22 + diff * 0.1
    for (let c = 0; c < COLS; c++) {
      if (rng() < treeChance) trees.push(c)
    }
    // Always leave at least 3 open columns so player is never trapped
    while (trees.length > COLS - 3) {
      trees.splice(Math.floor(rng() * trees.length), 1)
    }
    let coin = null
    if (rng() < 0.24) {
      const open = []
      for (let c = 0; c < COLS; c++) {
        if (!trees.includes(c)) open.push(c)
      }
      if (open.length) coin = open[Math.floor(rng() * open.length)]
    }
    return { row: rowIndex, type, trees, items: [], dir: 1, speed: 0, coin }
  }

  if (type === 'road') {
    const baseSpeed = rush ? 2.4 : 1.5
    const speed = baseSpeed + diff * (rush ? 2.2 : 1.7) + rng() * 0.9
    const count = rush ? (rng() < 0.5 ? 3 : 2) : (rng() < 0.45 ? 2 : 1)
    const span = COLS + 4
    const spacing = span / count
    const items = []
    for (let i = 0; i < count; i++) {
      const isTruck = rng() < 0.3
      const len = isTruck ? 1.85 : 1.15
      const x = -2 + i * spacing + rng() * Math.max(0.2, spacing - len - 1.1)
      items.push({
        x,
        len,
        kind: isTruck ? 'truck' : 'car',
        color: CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)],
      })
    }
    const coin = rng() < 0.22 ? Math.floor(rng() * COLS) : null
    return { row: rowIndex, type, trees: [], items, dir, speed, coin }
  }

  // river
  const baseSpeed = rush ? 1.7 : 1.15
  const speed = baseSpeed + diff * 1.1 + rng() * 0.65
  const count = rng() < 0.5 ? 3 : 2
  const span = COLS + 4
  const spacing = span / count
  const items = []
  for (let i = 0; i < count; i++) {
    const len = 2.0 + Math.floor(rng() * 2) * 0.8
    const x = -2 + i * spacing + rng() * Math.max(0.15, spacing - len - 0.8)
    items.push({ x, len, kind: 'log' })
  }
  const coin = rng() < 0.18 ? Math.floor(rng() * COLS) : null
  return { row: rowIndex, type, trees: [], items, dir, speed, coin }
}

export function createGame(mode = 'classic', rng = Math.random) {
  const lanes = {}
  for (let r = -2; r <= VISIBLE_ROWS + 6; r++) {
    lanes[r] = createLane(r, mode, rng)
  }
  return {
    mode,
    status: 'playing',
    reason: '',
    player: {
      col: 4,
      row: 0,
      x: 4,
      dir: 'up',
      hop: 0,
    },
    maxRow: 0,
    score: 0,
    coins: 0,
    cameraRow: -1.5,
    time: 0,
    lanes,
  }
}

export function ensureLanes(lanes, topRow, mode, rng = Math.random) {
  const next = { ...lanes }
  for (let r = topRow; r <= topRow + VISIBLE_ROWS + 6; r++) {
    if (!next[r]) next[r] = createLane(r, mode, rng)
  }
  return next
}

export function movePlayer(state, dir, rng = Math.random) {
  if (state.status !== 'playing') {
    return { state, moved: false, scored: false, collectedCoin: false }
  }

  let nextRow = state.player.row
  let nextCol = Math.round(state.player.x)

  if (dir === 'up') nextRow += 1
  else if (dir === 'down') nextRow -= 1
  else if (dir === 'left') nextCol -= 1
  else if (dir === 'right') nextCol += 1
  else return { state, moved: false, scored: false, collectedCoin: false }

  if (nextCol < 0 || nextCol >= COLS) {
    return { state, moved: false, scored: false, collectedCoin: false }
  }
  const minRow = Math.floor(state.cameraRow)
  if (nextRow < minRow) {
    return { state, moved: false, scored: false, collectedCoin: false }
  }

  const lanes = ensureLanes(state.lanes, nextRow, state.mode, rng)
  const targetLane = lanes[nextRow]
  if (targetLane && targetLane.type === 'grass' && targetLane.trees.includes(nextCol)) {
    return { state, moved: false, scored: false, collectedCoin: false }
  }

  let coins = state.coins
  let collectedCoin = false
  if (targetLane && targetLane.coin === nextCol) {
    coins += 1
    collectedCoin = true
    lanes[nextRow] = { ...targetLane, coin: null }
  }

  const maxRow = Math.max(state.maxRow, nextRow)
  const scored = maxRow > state.maxRow

  const nextState = {
    ...state,
    lanes,
    maxRow,
    score: maxRow,
    coins,
    player: {
      col: nextCol,
      row: nextRow,
      x: nextCol,
      dir,
      hop: 1,
    },
  }

  return { state: nextState, moved: true, scored, collectedCoin }
}

export function stepGame(state, dt) {
  if (state.status !== 'playing') return state
  const clampedDt = Math.min(dt, 0.05)
  const wrapMin = -3
  const wrapMax = COLS + 3
  const span = wrapMax - wrapMin

  const lanes = {}
  const minKeep = Math.floor(state.cameraRow) - 3
  for (const key of Object.keys(state.lanes)) {
    const r = Number(key)
    if (r < minKeep) continue
    const lane = state.lanes[r]
    if (lane.type === 'grass') {
      lanes[r] = lane
    } else if (lane.type === 'rail') {
      let railState = lane.railState || 'idle'
      let railTimer = lane.railTimer ?? 3
      let items = lane.items || []
      if (railState === 'idle') {
        railTimer -= clampedDt
        if (railTimer <= 0) {
          railState = 'warning'
          railTimer = RAIL_WARN_TIME
        }
      } else if (railState === 'warning') {
        railTimer -= clampedDt
        if (railTimer <= 0) {
          railState = 'passing'
          const trainLen = 6.5
          items = [{ x: lane.dir > 0 ? -trainLen - 1 : COLS + 1, len: trainLen, kind: 'train' }]
        }
      } else if (railState === 'passing') {
        items = items.map(item => ({ ...item, x: item.x + lane.dir * lane.speed * clampedDt }))
        const done = items.every(
          item => (lane.dir > 0 && item.x > COLS + 1.5) || (lane.dir < 0 && item.x + item.len < -1.5)
        )
        if (done) {
          railState = 'idle'
          railTimer = lane.railInterval || 4.5
          items = []
        }
      }
      lanes[r] = { ...lane, railState, railTimer, items }
    } else {
      const items = lane.items.map(item => {
        let nx = item.x + lane.dir * lane.speed * clampedDt
        if (lane.dir > 0 && nx > wrapMax) nx -= span
        if (lane.dir < 0 && nx + item.len < wrapMin) nx += span
        return { ...item, x: nx }
      })
      lanes[r] = { ...lane, items }
    }
  }

  let px = state.player.x
  const pr = state.player.row
  const hop = Math.max(0, state.player.hop - clampedDt * 7)
  let status = state.status
  let reason = state.reason
  let coins = state.coins

  const currentLane = lanes[pr]
  if (currentLane) {
    if (currentLane.type === 'road') {
      const pLeft = px + 0.18
      const pRight = px + 0.82
      for (const car of currentLane.items) {
        if (pRight > car.x + 0.08 && pLeft < car.x + car.len - 0.08) {
          status = 'over'
          reason = 'car'
          break
        }
      }
    } else if (currentLane.type === 'rail') {
      const pLeft = px + 0.18
      const pRight = px + 0.82
      for (const train of currentLane.items) {
        if (pRight > train.x + 0.05 && pLeft < train.x + train.len - 0.05) {
          status = 'over'
          reason = 'train'
          break
        }
      }
    } else if (currentLane.type === 'river') {
      const pCenter = px + 0.5
      let onLog = false
      for (const log of currentLane.items) {
        if (pCenter >= log.x - 0.1 && pCenter <= log.x + log.len + 0.1) {
          onLog = true
          break
        }
      }
      if (!onLog) {
        status = 'over'
        reason = 'water'
      } else {
        px += currentLane.dir * currentLane.speed * clampedDt
        if (px < -0.45 || px > COLS - 0.55) {
          status = 'over'
          reason = 'offscreen'
        }
      }
    }

    if (status === 'playing' && currentLane.coin !== null) {
      if (Math.abs(px - currentLane.coin) < 0.45) {
        coins += 1
        lanes[pr] = { ...currentLane, coin: null }
      }
    }
  }

  const targetCam = Math.max(-1.5, state.maxRow - 3.2)
  const cameraRow = state.cameraRow + (targetCam - state.cameraRow) * Math.min(1, clampedDt * 6)

  return {
    ...state,
    lanes,
    coins,
    status,
    reason,
    cameraRow,
    time: state.time + clampedDt,
    player: {
      ...state.player,
      x: px,
      col: Math.round(px),
      hop,
    },
  }
}
