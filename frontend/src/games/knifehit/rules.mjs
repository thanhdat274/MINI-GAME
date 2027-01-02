// Luật chơi Ném dao trúng đích (Knife Hit) — hàm thuần, không phụ thuộc DOM/React.

export const TWO_PI = Math.PI * 2

export const MODES = {
  normal: { id: 'normal', label: 'Vượt màn', speedMul: 1, minGap: 0.21, note: 'Tăng dần độ khó, gặp Boss mỗi 5 màn' },
  hard: { id: 'hard', label: 'Khó', speedMul: 1.32, minGap: 0.25, note: 'Xoay nhanh, nhiều dao cắm sẵn hơn' },
}

export const KNIFE_SKINS = {
  classic: {
    id: 'classic',
    label: 'Dao Cổ điển',
    cost: 0,
    blade: '#e2e8f0',
    edge: '#334155',
    handle: '#f59e0b',
    shape: 'classic',
  },
  sword: {
    id: 'sword',
    label: 'Thanh Kiếm',
    cost: 5,
    blade: '#f8fafc',
    edge: '#475569',
    handle: '#dc2626',
    guard: '#eab308',
    shape: 'sword',
  },
  kunai: {
    id: 'kunai',
    label: 'Phi Tiêu Ninja',
    cost: 15,
    blade: '#475569',
    edge: '#0f172a',
    handle: '#ef4444',
    shape: 'kunai',
  },
  crystal: {
    id: 'crystal',
    label: 'Dao Pha Lê',
    cost: 30,
    blade: '#38bdf8',
    edge: '#0284c7',
    handle: '#a855f7',
    shape: 'crystal',
  },
}

export function isSkinUnlocked(skinId, totalApples = 0) {
  const skin = KNIFE_SKINS[skinId]
  if (!skin) return false
  return totalApples >= skin.cost
}

export const BOSSES = [
  { name: 'Dưa hấu khổng lồ', rim: '#15803d', inner: '#ef4444', ring: '#dcfce7', accent: '#1f2937' },
  { name: 'Bánh răng thép', rim: '#475569', inner: '#94a3b8', ring: '#cbd5e1', accent: '#f59e0b' },
  { name: 'Khiên băng giá', rim: '#0284c7', inner: '#7dd3fc', ring: '#e0f2fe', accent: '#0369a1' },
  { name: 'Khối dung nham', rim: '#7c2d12', inner: '#ea580c', ring: '#fed7aa', accent: '#facc15' },
]

export function normalizeAngle(a) {
  let r = a % TWO_PI
  if (r < 0) r += TWO_PI
  return r
}

export function angleDiff(a, b) {
  let d = Math.abs(normalizeAngle(a) - normalizeAngle(b))
  if (d > Math.PI) d = TWO_PI - d
  return d
}

export function checkKnifeCollision(angle, stuckAngles, minGap = 0.21) {
  const norm = normalizeAngle(angle)
  for (const s of stuckAngles) {
    if (angleDiff(norm, s) < minGap) return true
  }
  return false
}

export function checkAppleHit(angle, apples, hitGap = 0.24) {
  const norm = normalizeAngle(angle)
  for (let i = 0; i < apples.length; i++) {
    if (!apples[i].sliced && angleDiff(norm, apples[i].angle) < hitGap) {
      return i
    }
  }
  return -1
}

export function createStage(stage = 1, modeId = 'normal', rand = Math.random) {
  const mode = MODES[modeId] || MODES.normal
  const isBoss = stage % 5 === 0
  const boss = isBoss ? BOSSES[(Math.floor(stage / 5) - 1) % BOSSES.length] : null

  const knivesTotal = isBoss ? 8 + Math.min(4, Math.floor(stage / 5)) : Math.min(11, 6 + Math.floor(stage / 2))
  const preStuckCount = isBoss
    ? Math.min(5, 2 + Math.floor(stage / 5))
    : Math.min(4, (modeId === 'hard' ? 2 : 0) + Math.floor((stage - 1) / 3))

  const stuck = []
  for (let i = 0; i < preStuckCount; i++) {
    let a = normalizeAngle((i * TWO_PI) / Math.max(1, preStuckCount) + rand() * 0.4)
    if (!checkKnifeCollision(a, stuck, mode.minGap * 1.4)) stuck.push(a)
  }

  const appleCount = isBoss ? 3 : stage === 1 ? 1 : rand() < 0.65 ? 2 : 1
  const apples = []
  for (let i = 0; i < appleCount; i++) {
    for (let tries = 0; tries < 20; tries++) {
      const a = normalizeAngle(rand() * TWO_PI)
      if (!checkKnifeCollision(a, stuck, 0.35) && !apples.some(ap => angleDiff(a, ap.angle) < 0.45)) {
        apples.push({ angle: a, sliced: false })
        break
      }
    }
  }

  const patterns = ['steady', 'wave', 'reverse', 'stutter']
  const pattern = stage === 1 ? 'steady' : patterns[(stage + (isBoss ? 1 : 0)) % patterns.length]
  const baseSpeed = (1.55 + Math.min(1.6, stage * 0.11)) * mode.speedMul

  return {
    stage,
    modeId,
    mode,
    isBoss,
    boss,
    angle: 0,
    elapsed: 0,
    pattern,
    baseSpeed,
    knivesLeft: knivesTotal,
    knivesTotal,
    stuck,
    apples,
  }
}

export function stepTargetRotation(st, dt) {
  const clamped = Math.min(dt, 0.05)
  st.elapsed += clamped
  let omega = st.baseSpeed

  if (st.pattern === 'wave') {
    omega = st.baseSpeed * (0.65 + 0.65 * Math.sin(st.elapsed * 2.1))
  } else if (st.pattern === 'reverse') {
    omega = st.baseSpeed * Math.sin(st.elapsed * 1.35) * 1.35
  } else if (st.pattern === 'stutter') {
    const cycle = st.elapsed % 2.4
    if (cycle > 1.7) omega = 0.08 * st.baseSpeed
    else if (cycle > 1.2) omega = -st.baseSpeed * 0.9
    else omega = st.baseSpeed * 1.2
  }

  st.angle = normalizeAngle(st.angle + omega * clamped)
  return st.angle
}
