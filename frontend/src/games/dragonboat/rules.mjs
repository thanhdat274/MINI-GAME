export const COURSE_LENGTH = 1000
export const LANES = 3

export const MODES = [
  { id: 'solo', name: '🏁 Đấu máy', note: 'Đua 4 thuyền (1 đấu 3 máy)' },
  { id: 'duo', name: '👥 2 người chung máy', note: 'P1 (A/S/D) đấu P2 (J/K/L)' },
]

export const DIFFICULTIES = [
  { id: 'de', name: 'Dễ', note: 'Nhịp vừa, ít xoáy nước', beatPeriod: 0.92, botSkill: 0.52, hazards: 9, boosts: 11 },
  { id: 'vua', name: 'Vừa', note: 'Nhịp sôi động, cân bằng', beatPeriod: 0.78, botSkill: 0.72, hazards: 13, boosts: 10 },
  { id: 'kho', name: 'Khó', note: 'Nhịp nhanh, nhiều thử thách', beatPeriod: 0.66, botSkill: 0.88, hazards: 17, boosts: 9 },
]

export const BOAT_STYLES = [
  { id: 'red', name: 'Rồng Đỏ', primary: '#d92638', trim: '#ffd447', flag: '#ff5263' },
  { id: 'blue', name: 'Rồng Xanh', primary: '#1d6ce0', trim: '#7ee8fa', flag: '#45a1ff' },
  { id: 'gold', name: 'Rồng Vàng', primary: '#d98a00', trim: '#fff2a6', flag: '#ffb703' },
  { id: 'purple', name: 'Rồng Tím', primary: '#7c3aed', trim: '#e0c3fc', flag: '#a855f7' },
]

const PERFECT_WINDOW = 0.13
const GOOD_WINDOW = 0.27

const BASE_CRUISE = 18
const MAX_SPEED = 62
const MIN_SPEED = 9

// Bộ sinh số giả ngẫu nhiên xác định theo seed để dễ kiểm thử.
function mulberry32(seed) {
  let a = (seed >>> 0) || 1
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getDifficulty(id) {
  return DIFFICULTIES.find(d => d.id === id) || DIFFICULTIES[1]
}

// Đánh giá nhịp gõ trống theo pha [0, 1). Nhịp rơi đúng mốc 0 / 1.
export function judgeBeat(phase) {
  const norm = ((phase % 1) + 1) % 1
  const dist = Math.min(norm, 1 - norm)
  if (dist <= PERFECT_WINDOW) return 'perfect'
  if (dist <= GOOD_WINDOW) return 'good'
  return 'miss'
}

function generateFeatures(diff, seed) {
  const rand = mulberry32(seed)
  const items = []
  let id = 1

  // Phao mốc khoảng cách mỗi 100m (hai bên mép sông, không cản đường)
  for (let d = 100; d < COURSE_LENGTH; d += 100) {
    items.push({ id: id++, kind: 'buoy', distance: d, lane: -1 })
  }

  // Phân bổ xoáy nước và cửa sen tăng tốc dọc theo 70m..950m
  const totalInteractive = diff.hazards + diff.boosts
  const span = COURSE_LENGTH - 130
  const step = span / Math.max(1, totalInteractive)

  const kinds = [
    ...Array(diff.hazards).fill('whirlpool'),
    ...Array(diff.boosts).fill('lotus'),
  ]
  // Xáo trộn bằng Fisher-Yates
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[kinds[i], kinds[j]] = [kinds[j], kinds[i]]
  }

  let prevLane = -1
  for (let i = 0; i < kinds.length; i++) {
    const baseDist = 75 + i * step
    const jitter = (rand() - 0.5) * Math.min(22, step * 0.45)
    const distance = Math.max(55, Math.min(COURSE_LENGTH - 45, Math.round(baseDist + jitter)))
    let lane = Math.floor(rand() * LANES)
    if (lane === prevLane && rand() < 0.6) {
      lane = (lane + 1 + Math.floor(rand() * (LANES - 1))) % LANES
    }
    prevLane = lane
    items.push({
      id: id++,
      kind: kinds[i],
      distance,
      lane,
      radius: kinds[i] === 'whirlpool' ? 16 : 18,
    })
  }

  items.sort((a, b) => a.distance - b.distance)
  return items
}

function makeBoat(index, { name, isBot, lane, style, botSkill }) {
  return {
    id: index,
    name,
    isBot,
    style,
    lane,
    laneVisual: lane,
    distance: 0,
    speed: BASE_CRUISE,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    lastBeatIndex: -1,
    lastJudgment: null,
    judgmentTimer: 0,
    oarPhase: index * 0.7,
    strokePulse: 0,
    slowTimer: 0,
    boostTimer: 0,
    triggeredIds: [],
    finishTime: null,
    botSkill: isBot ? botSkill : 0,
    botNextBeat: 0,
    botDecisionCooldown: 0,
  }
}

export function freshRace(mode = 'solo', difficulty = 'vua', seed = 1) {
  const diff = getDifficulty(difficulty)
  const cleanMode = mode === 'duo' ? 'duo' : 'solo'
  const features = generateFeatures(diff, seed)

  const boats =
    cleanMode === 'duo'
      ? [
          makeBoat(0, { name: 'Người 1', isBot: false, lane: 0, style: BOAT_STYLES[0], botSkill: 0 }),
          makeBoat(1, { name: 'Người 2', isBot: false, lane: 2, style: BOAT_STYLES[1], botSkill: 0 }),
        ]
      : [
          makeBoat(0, { name: 'Bạn', isBot: false, lane: 1, style: BOAT_STYLES[0], botSkill: 0 }),
          makeBoat(1, { name: 'Rồng Xanh', isBot: true, lane: 0, style: BOAT_STYLES[1], botSkill: diff.botSkill }),
          makeBoat(2, { name: 'Rồng Vàng', isBot: true, lane: 2, style: BOAT_STYLES[2], botSkill: diff.botSkill * 0.94 }),
          makeBoat(3, { name: 'Rồng Tím', isBot: true, lane: 1, style: BOAT_STYLES[3], botSkill: Math.min(0.95, diff.botSkill * 1.04) }),
        ]

  return {
    mode: cleanMode,
    difficulty: diff.id,
    seed: (seed >>> 0) || 1,
    courseLength: COURSE_LENGTH,
    lanes: LANES,
    beatPeriod: diff.beatPeriod,
    beatCount: 0,
    beatPhase: 0,
    time: 0,
    status: 'play', // 'play' | 'over'
    winner: null,
    boats,
    features,
  }
}

function applyDrumToBoat(boat, beatCount, beatPhase) {
  const nearestBeat = Math.round(beatCount)
  const rawJudgment = judgeBeat(beatPhase)
  // Không cho gõ 2 lần ăn điểm trên cùng một nhịp
  const alreadyHit = boat.lastBeatIndex === nearestBeat && rawJudgment !== 'miss'
  const judgment = alreadyHit ? 'miss' : rawJudgment

  let speed = boat.speed
  let combo = boat.combo
  let maxCombo = boat.maxCombo
  let perfects = boat.perfects
  let goods = boat.goods
  let misses = boat.misses
  let lastBeatIndex = boat.lastBeatIndex
  let strokePulse = 1

  if (judgment === 'perfect') {
    combo += 1
    if (combo > maxCombo) maxCombo = combo
    perfects += 1
    lastBeatIndex = nearestBeat
    const comboBonus = Math.min(10, combo * 1.2)
    speed = Math.min(MAX_SPEED, speed + 11.5 + comboBonus * 0.45)
  } else if (judgment === 'good') {
    combo += 1
    if (combo > maxCombo) maxCombo = combo
    goods += 1
    lastBeatIndex = nearestBeat
    const comboBonus = Math.min(6, combo * 0.7)
    speed = Math.min(MAX_SPEED, speed + 7 + comboBonus * 0.3)
  } else {
    combo = 0
    misses += 1
    speed = Math.max(MIN_SPEED, speed - 3.5)
    strokePulse = 0.35
  }

  return {
    ...boat,
    speed,
    combo,
    maxCombo,
    perfects,
    goods,
    misses,
    lastBeatIndex,
    lastJudgment: judgment,
    judgmentTimer: 0.75,
    strokePulse,
  }
}

export function hitDrum(state, boatIndex = 0) {
  if (state.status !== 'play') return state
  const target = state.boats[boatIndex]
  if (!target || target.finishTime !== null) return state

  const updated = applyDrumToBoat(target, state.beatCount, state.beatPhase)
  const boats = state.boats.map((b, i) => (i === boatIndex ? updated : b))
  return { ...state, boats }
}

export function steerLane(state, boatIndex = 0, delta = 0) {
  if (state.status !== 'play') return state
  const target = state.boats[boatIndex]
  if (!target || target.finishTime !== null || !delta) return state

  const nextLane = Math.max(0, Math.min(state.lanes - 1, target.lane + Math.sign(delta)))
  if (nextLane === target.lane) return state

  const boats = state.boats.map((b, i) => (i === boatIndex ? { ...b, lane: nextLane } : b))
  return { ...state, boats }
}

function botHash(seed, boatId, beatIdx) {
  let x = (seed ^ (boatId * 2654435761) ^ (beatIdx * 2246822519)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function updateBot(boat, state, dt) {
  let next = boat
  // Bot chọn làn: né xoáy nước phía trước và ưu tiên hoa sen tăng tốc
  let cooldown = Math.max(0, next.botDecisionCooldown - dt)
  if (cooldown <= 0) {
    const lookAhead = 75
    const upcoming = state.features.filter(
      f => f.lane >= 0 && f.distance > next.distance + 8 && f.distance < next.distance + lookAhead
    )
    const dangerInLane = upcoming.find(f => f.kind === 'whirlpool' && f.lane === next.lane)
    const boostNearby = upcoming.find(f => f.kind === 'lotus' && Math.abs(f.lane - next.lane) <= 1)

    const roll = botHash(state.seed, next.id, Math.floor(state.time * 3) + 17)
    if (dangerInLane && roll < next.botSkill + 0.08) {
      const safeLanes = [0, 1, 2].filter(
        l => l !== next.lane && !upcoming.some(f => f.kind === 'whirlpool' && f.lane === l)
      )
      if (safeLanes.length > 0) {
        // Ưu tiên làn gần nhất
        safeLanes.sort((a, b) => Math.abs(a - next.lane) - Math.abs(b - next.lane))
        const delta = Math.sign(safeLanes[0] - next.lane)
        next = { ...next, lane: Math.max(0, Math.min(state.lanes - 1, next.lane + delta)) }
        cooldown = 0.42
      }
    } else if (boostNearby && boostNearby.lane !== next.lane && roll < next.botSkill * 0.85) {
      const delta = Math.sign(boostNearby.lane - next.lane)
      next = { ...next, lane: Math.max(0, Math.min(state.lanes - 1, next.lane + delta)) }
      cooldown = 0.48
    } else {
      cooldown = 0.25
    }
  }
  next = { ...next, botDecisionCooldown: cooldown }

  // Bot gõ trống theo nhịp
  const currentBeat = Math.floor(state.beatCount)
  if (currentBeat >= next.botNextBeat && state.beatPhase <= 0.18) {
    const r = botHash(state.seed, next.id, currentBeat + 101)
    let simPhase = 0.5 // miss
    if (r < next.botSkill * 0.72) simPhase = 0.02 // perfect
    else if (r < next.botSkill * 0.96 + 0.05) simPhase = 0.18 // good
    next = applyDrumToBoat(next, currentBeat, simPhase)
    next = { ...next, botNextBeat: currentBeat + 1 }
  }
  return next
}

// Tính một bước đua. Khi mọi người chơi đã về đích thì cho các thuyền máy còn lại
// chạy nốt ngay, để bảng kết quả có đủ hạng mà không phải ngồi chờ.
export function stepRace(state, rawDt) {
  let next = advanceRace(state, rawDt)
  if (next === state || next.status !== 'play') return next
  if (next.boats.some(b => !b.isBot && b.finishTime === null)) return next
  const shown = next.time
  while (next.status === 'play') next = advanceRace(next, 0.05)
  return { ...next, time: shown }
}

function advanceRace(state, rawDt) {
  if (state.status !== 'play') return state
  const dt = Math.max(0, Math.min(0.1, Number(rawDt) || 0))
  if (dt === 0) return state

  const nextTime = state.time + dt
  const nextBeatCount = state.beatCount + dt / state.beatPeriod
  const nextBeatPhase = ((nextBeatCount % 1) + 1) % 1

  const nextStateMeta = {
    ...state,
    time: nextTime,
    beatCount: nextBeatCount,
    beatPhase: nextBeatPhase,
  }

  const boats = state.boats.map(rawBoat => {
    if (rawBoat.finishTime !== null) return coast(rawBoat, state.courseLength, dt)
    let b = rawBoat.isBot ? updateBot(rawBoat, nextStateMeta, dt) : { ...rawBoat }

    // Trượt mượt vị trí làn hiển thị
    const laneDiff = b.lane - b.laneVisual
    b.laneVisual = Math.abs(laneDiff) < 0.01 ? b.lane : b.laneVisual + laneDiff * Math.min(1, dt * 12)

    // Giảm dần bộ đếm hiệu ứng
    b.judgmentTimer = Math.max(0, b.judgmentTimer - dt)
    b.strokePulse = Math.max(0, b.strokePulse - dt * 2.6)
    b.slowTimer = Math.max(0, b.slowTimer - dt)
    b.boostTimer = Math.max(0, b.boostTimer - dt)

    // Tốc độ mục tiêu tự nhiên chịu lực cản nước
    const targetCruise = BASE_CRUISE + (b.boostTimer > 0 ? 18 : 0) - (b.slowTimer > 0 ? 8 : 0)
    const drag = b.speed > targetCruise ? 10.5 : 8.5
    if (b.speed > targetCruise) {
      b.speed = Math.max(targetCruise, b.speed - drag * dt)
    } else {
      b.speed = Math.min(targetCruise, b.speed + drag * dt)
    }

    // Hiệu ứng đang bị xoáy nước hoặc tăng tốc hoa sen
    const effectiveSpeed = Math.max(
      MIN_SPEED,
      Math.min(MAX_SPEED + 10, b.speed * (b.slowTimer > 0 ? 0.62 : 1) * (b.boostTimer > 0 ? 1.24 : 1))
    )

    const prevDist = b.distance
    const nextDist = prevDist + effectiveSpeed * dt
    b.distance = nextDist
    b.oarPhase = (b.oarPhase + dt * (2.6 + effectiveSpeed * 0.09)) % (Math.PI * 2)

    // Kiểm tra va chạm xoáy nước & hoa sen trên làn hiện tại
    let triggered = b.triggeredIds
    for (const f of state.features) {
      if (f.lane !== b.lane) continue
      if (triggered.includes(f.id)) continue
      const hitStart = f.distance - (f.radius || 16) * 0.5
      const hitEnd = f.distance + (f.radius || 16) * 0.5
      if (nextDist >= hitStart && prevDist <= hitEnd) {
        triggered = [...triggered, f.id]
        if (f.kind === 'whirlpool') {
          b.speed = Math.max(MIN_SPEED, b.speed * 0.55)
          b.slowTimer = 1.6
          b.boostTimer = 0
          b.combo = 0
          b.lastJudgment = 'whirlpool'
          b.judgmentTimer = 0.9
        } else if (f.kind === 'lotus') {
          b.speed = Math.min(MAX_SPEED + 6, b.speed + 16)
          b.boostTimer = 1.8
          b.slowTimer = 0
          b.lastJudgment = 'lotus'
          b.judgmentTimer = 0.9
        }
      }
    }
    b.triggeredIds = triggered

    // Kiểm tra về đích
    if (b.distance >= state.courseLength && b.finishTime === null) {
      // Lấy đúng lúc mũi thuyền chạm vạch, không làm tròn theo khung hình
      b.finishTime = nextTime - (b.distance - state.courseLength) / effectiveSpeed
    }

    return b
  })

  const finished = boats.filter(b => b.finishTime !== null).sort((a, b) => a.finishTime - b.finishTime)
  const winner = finished.length ? finished[0].id : null
  const status = finished.length === boats.length ? 'over' : 'play'
  return {
    ...nextStateMeta,
    boats,
    winner,
    status,
  }
}

// Thuyền đã về đích trôi thêm một đoạn rồi dừng.
function coast(boat, courseLength, dt) {
  const speed = Math.max(0, boat.speed - 14 * dt)
  return {
    ...boat,
    speed,
    distance: Math.min(courseLength + 45, boat.distance + speed * dt),
    strokePulse: Math.max(0, boat.strokePulse - dt * 2.6),
    judgmentTimer: Math.max(0, boat.judgmentTimer - dt),
    slowTimer: 0,
    boostTimer: 0,
  }
}

export function getStandings(state) {
  return [...state.boats].sort((a, b) => {
    if (a.finishTime !== null && b.finishTime !== null) {
      if (a.finishTime !== b.finishTime) return a.finishTime - b.finishTime
    } else if (a.finishTime !== null) {
      return -1
    } else if (b.finishTime !== null) {
      return 1
    }
    return b.distance - a.distance
  })
}
