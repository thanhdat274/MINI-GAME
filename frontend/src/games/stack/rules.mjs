// Luật chơi Xếp tháp canh nhịp (Stack) — hàm thuần, không phụ thuộc DOM/React.

export const MODES = {
  classic: { id: 'classic', label: 'Cổ điển', baseSpeed: 1.55, maxSpeed: 3.1, perfectTol: 0.055, note: 'Nhịp vừa phải, dễ căn chuẩn khít' },
  fast: { id: 'fast', label: 'Nhanh', baseSpeed: 2.25, maxSpeed: 4.1, perfectTol: 0.045, note: 'Khối chạy nhanh, thử thách phản xạ' },
}

export const THEMES = {
  rainbow: { id: 'rainbow', label: 'Cầu vồng', note: 'Đa sắc chuyển mượt', baseHue: 200, step: 14, sat: 78, mode: 'cycle' },
  sunset: { id: 'sunset', label: 'Hoàng hôn', note: 'Cam hồng ấm áp', baseHue: 350, range: 55, sat: 84, mode: 'wave', bgTop: '#2a1220', bgBot: '#5b2434' },
  ice: { id: 'ice', label: 'Băng giá', note: 'Xanh ngọc mát lạnh', baseHue: 185, range: 45, sat: 76, mode: 'wave', bgTop: '#0b1d2e', bgBot: '#163854' },
  neon: { id: 'neon', label: 'Đêm Neon', note: 'Rực rỡ tương phản cao', baseHue: 275, step: 26, sat: 94, mode: 'cycle', bgTop: '#0d091f', bgBot: '#1d123b' },
}

export function getBlockHue(themeId = 'rainbow', level = 0) {
  const theme = THEMES[themeId] || THEMES.rainbow
  if (theme.mode === 'wave') {
    const t = (Math.sin(level * 0.45) + 1) / 2
    return Math.round((theme.baseHue + t * theme.range) % 360)
  }
  return Math.round((theme.baseHue + level * theme.step) % 360)
}

export const SWING_BOUND = 1.45

export function createStackState(modeId = 'classic', themeId = 'rainbow') {
  const mode = MODES[modeId] || MODES.classic
  const theme = THEMES[themeId] || THEMES.rainbow
  const base = { x: 0, z: 0, w: 1, d: 1, hue: getBlockHue(theme.id, 0), level: 0 }
  return {
    modeId: mode.id,
    mode,
    themeId: theme.id,
    theme,
    blocks: [base],
    moving: {
      axis: 'x',
      x: -SWING_BOUND,
      z: 0,
      w: 1,
      d: 1,
      dir: 1,
      hue: getBlockHue(theme.id, 1),
      level: 1,
    },
    score: 0,
    combo: 0,
    over: false,
    speed: mode.baseSpeed,
  }
}

export function stepMovingBlock(state, dt) {
  if (state.over || !state.moving) return state
  const clamped = Math.min(dt, 0.05)
  const m = state.moving
  const delta = state.speed * clamped * m.dir

  if (m.axis === 'x') {
    m.x += delta
    if (m.x > SWING_BOUND) {
      m.x = SWING_BOUND
      m.dir = -1
    } else if (m.x < -SWING_BOUND) {
      m.x = -SWING_BOUND
      m.dir = 1
    }
  } else {
    m.z += delta
    if (m.z > SWING_BOUND) {
      m.z = SWING_BOUND
      m.dir = -1
    } else if (m.z < -SWING_BOUND) {
      m.z = -SWING_BOUND
      m.dir = 1
    }
  }
  return state
}

export function placeBlock(state) {
  if (state.over || !state.moving) return { ok: false, perfect: false, combo: 0, cut: null }
  const prev = state.blocks[state.blocks.length - 1]
  const m = state.moving
  const axis = m.axis
  const tol = state.mode.perfectTol

  const diff = axis === 'x' ? m.x - prev.x : m.z - prev.z
  const size = axis === 'x' ? m.w : m.d

  // Đặt chuẩn khít (Perfect)
  if (Math.abs(diff) <= tol) {
    state.combo += 1
    let nw = prev.w
    let nd = prev.d
    // Combo >= 5 phóng to nhẹ lại khối (tối đa 1.0)
    if (state.combo >= 5) {
      if (axis === 'x') nw = Math.min(1, nw + 0.07)
      else nd = Math.min(1, nd + 0.07)
    }
    const placed = { x: prev.x, z: prev.z, w: nw, d: nd, hue: m.hue, level: m.level }
    state.blocks.push(placed)
    state.score += 1
    spawnNext(state, placed)
    return { ok: true, perfect: true, combo: state.combo, cut: null, placed }
  }

  const overlap = size - Math.abs(diff)
  if (overlap <= 0.001) {
    state.over = true
    const cut = { x: m.x, z: m.z, w: m.w, d: m.d, hue: m.hue, level: m.level }
    state.moving = null
    return { ok: false, perfect: false, combo: 0, cut }
  }

  // Cắt phần thừa
  state.combo = 0
  const cutSize = Math.abs(diff)
  let placed
  let cut

  if (axis === 'x') {
    const newX = prev.x + diff / 2
    placed = { x: newX, z: prev.z, w: overlap, d: prev.d, hue: m.hue, level: m.level }
    const cutX = diff > 0 ? newX + overlap / 2 + cutSize / 2 : newX - overlap / 2 - cutSize / 2
    cut = { x: cutX, z: prev.z, w: cutSize, d: prev.d, hue: m.hue, level: m.level }
  } else {
    const newZ = prev.z + diff / 2
    placed = { x: prev.x, z: newZ, w: prev.w, d: overlap, hue: m.hue, level: m.level }
    const cutZ = diff > 0 ? newZ + overlap / 2 + cutSize / 2 : newZ - overlap / 2 - cutSize / 2
    cut = { x: prev.x, z: cutZ, w: prev.w, d: cutSize, hue: m.hue, level: m.level }
  }

  state.blocks.push(placed)
  state.score += 1
  spawnNext(state, placed)
  return { ok: true, perfect: false, combo: 0, cut, placed }
}

function spawnNext(state, top) {
  const nextAxis = state.moving.axis === 'x' ? 'z' : 'x'
  const nextLevel = top.level + 1
  const nextHue = getBlockHue(state.themeId, nextLevel)
  state.speed = Math.min(state.mode.maxSpeed, state.mode.baseSpeed + nextLevel * 0.035)
  state.moving = {
    axis: nextAxis,
    x: nextAxis === 'x' ? -SWING_BOUND : top.x,
    z: nextAxis === 'z' ? -SWING_BOUND : top.z,
    w: top.w,
    d: top.d,
    dir: 1,
    hue: nextHue,
    level: nextLevel,
  }
}
