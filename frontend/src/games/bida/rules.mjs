// Pure 8-ball and 9-ball pool (WPA) rules, 2D physics, raycast aiming, and AI.
// Zero React or DOM dependencies so it can be unit-tested with `node --test`.
import { caromFields, caromRack, caromShot, evaluateCarom, isCarom } from './carom.mjs'

export const TABLE_W = 1000
export const TABLE_H = 500
export const BALL_R = 14
export const HEAD_X = 250
export const FOOT_X = 750
export const FOOT_Y = 250
export const MAX_POWER = 24
// Lực của nút Đánh. Phá bi phải mạnh thì mới đủ 4 bi chạm băng.
export const SHOT_POWER = 17
export const BREAK_POWER = 22
// Cú phá bi đi nhanh gấp đôi, nếu không thì kéo hết lực vẫn phạm lỗi.
export const cueSpeed = (state, power) => power * (isCarom(state) ? 1.6 : state.isBreak ? 2 : 1)
export const SUBSTEPS = 6

export const POCKETS = [
  { id: 0, x: 0, y: 0, r: 28, label: 'Trên trái' },
  { id: 1, x: TABLE_W / 2, y: -4, r: 25, label: 'Trên giữa' },
  { id: 2, x: TABLE_W, y: 0, r: 28, label: 'Trên phải' },
  { id: 3, x: 0, y: TABLE_H, r: 28, label: 'Dưới trái' },
  { id: 4, x: TABLE_W / 2, y: TABLE_H + 4, r: 25, label: 'Dưới giữa' },
  { id: 5, x: TABLE_W, y: TABLE_H, r: 28, label: 'Dưới phải' }
]

export const BALL_COLORS = {
  0: '#f8f9fa',
  1: '#f5c518',
  2: '#1e5fd6',
  3: '#dc2626',
  4: '#6d28d9',
  5: '#ea580c',
  6: '#15803d',
  7: '#7f1d1d',
  8: '#18181b',
  9: '#f5c518',
  10: '#1e5fd6',
  11: '#dc2626',
  12: '#6d28d9',
  13: '#ea580c',
  14: '#15803d',
  15: '#7f1d1d'
}

export const isSolid = id => id >= 1 && id <= 7
export const isStripe = id => id >= 9 && id <= 15
export const groupOf = id => (isSolid(id) ? 'solid' : isStripe(id) ? 'stripe' : null)
export const oppositeGroup = g => (g === 'solid' ? 'stripe' : g === 'stripe' ? 'solid' : null)
export const groupName = g => (g === 'solid' ? 'Bi trơn (1–7)' : g === 'stripe' ? 'Bi sọc (9–15)' : 'Bàn mở')

function makeBall(id, x, y) {
  return { id, x, y, vx: 0, vy: 0, pocketed: false, spinX: 0, spinY: 0 }
}

function shuffle(arr) {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Standard WPA 15-ball triangle at (FOOT_X, FOOT_Y).
// 8-ball in center (row 3 middle), one solid & one stripe on the two back corners.
export function createRack() {
  const solids = shuffle([1, 2, 3, 4, 5, 6, 7])
  const stripes = shuffle([9, 10, 11, 12, 13, 14, 15])
  const backLeft = solids.pop()
  const backRight = stripes.pop()
  const rest = shuffle([...solids, ...stripes])

  const spacing = BALL_R * 2.02
  const dx = spacing * Math.sqrt(3) / 2
  const balls = [makeBall(0, 200, FOOT_Y)]

  let idx = 0
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col <= row; col++) {
      let id
      if (row === 2 && col === 1) {
        id = 8
      } else if (row === 4 && col === 0) {
        id = backLeft
      } else if (row === 4 && col === 4) {
        id = backRight
      } else {
        id = rest[idx++]
      }
      const x = FOOT_X + row * dx
      const y = FOOT_Y + (col - row / 2) * spacing
      balls.push(makeBall(id, x, y))
    }
  }
  return balls
}

// Bida 9 bóng: chín bi xếp hình thoi, bi 1 ở đỉnh, bi 9 ở giữa.
export function createNineRack() {
  const rest = shuffle([2, 3, 4, 5, 6, 7, 8])
  const spacing = BALL_R * 2.02
  const balls = [makeBall(0, 200, FOOT_Y)]
  ;[1, 2, 3, 2, 1].forEach((size, row) => {
    for (let col = 0; col < size; col++) {
      const id = row === 0 ? 1 : row === 2 && col === 1 ? 9 : rest.pop()
      balls.push(makeBall(id, FOOT_X + row * spacing * Math.sqrt(3) / 2, FOOT_Y + (col - (size - 1) / 2) * spacing))
    }
  })
  return balls
}
export const isNine = state => state.kind === '9'
export const lowestBall = balls => Math.min(...balls.filter(b => b.id && !b.pocketed).map(b => b.id))

export function newMatch({ mode = 'bot', level = 'medium', callPocket = '8ball', kind = '8', rails, target } = {}) {
  const carom = kind === 'carom'
  if (kind !== '8') callPocket = 'free'
  return {
    kind,
    fouls: [0, 0], // Số lỗi liên tiếp, chỉ dùng cho 9 bóng.
    canPush: false,
    pushing: false,
    balls: carom ? caromRack() : kind === '9' ? createNineRack() : createRack(),
    turn: 0,
    groups: [null, null],
    isBreak: true,
    ballInHand: carom ? null : 'kitchen',
    calledPocket: null,
    choice: null,
    winner: null,
    winReason: null,
    lastEvent: carom ? 'Cú mở màn: chạm bi đỏ trước.' : 'Phá bi! Có thể kéo bi cái trong vạch đầu bàn rồi kéo lực bắn.',
    foul: null,
    mode,
    level,
    callPocket,
    shots: 0,
    ...(carom && caromFields({ rails, target }))
  }
}

export function getBall(balls, id) {
  return balls.find(b => b.id === id)
}

export function remainingInGroup(balls, group) {
  return balls.filter(b => !b.pocketed && groupOf(b.id) === group)
}

export function isOnEight(state, player = state.turn) {
  const g = state.groups[player]
  if (!g) return false
  return remainingInGroup(state.balls, g).length === 0
}

export function isMoving(balls) {
  return balls.some(b => !b.pocketed && (Math.abs(b.vx) > 0.03 || Math.abs(b.vy) > 0.03))
}

export function createShotEvents() {
  return {
    firstHit: null,
    hits: [], // Các bi mà bi cái đã chạm, theo thứ tự.
    cueRails: 0, // Số băng bi cái đã chạm trước khi chạm đủ hai bi.
    pocketed: [],
    pocketedAt: {},
    railsAfterContact: new Set(),
    breakRails: new Set(),
    maxHitSpeed: 0,
    railHit: false,
    crossed: false, // Bi cái đã qua vạch đầu bàn trước khi chạm bi.
    behind: false // Bi chạm đầu tiên nằm sau vạch mà bi cái chưa qua vạch.
  }
}

export function spotBall(balls, id) {
  const ball = getBall(balls, id)
  if (!ball) return
  ball.pocketed = false
  ball.vx = 0
  ball.vy = 0
  ball.spinX = 0
  ball.spinY = 0

  let x = FOOT_X
  const y = FOOT_Y
  const minDist = BALL_R * 2 + 1
  for (let i = 0; i < 40; i++) {
    const blocked = balls.some(
      b => b.id !== id && !b.pocketed && Math.hypot(b.x - x, b.y - y) < minDist
    )
    if (!blocked && x <= TABLE_W - BALL_R - 4) break
    x += BALL_R * 2 + 1
  }
  ball.x = Math.min(TABLE_W - BALL_R - 4, Math.max(BALL_R + 4, x))
  ball.y = y
}

// Bi cái đặt lại sau lỗi. Trong vạch đầu bàn thì phải đặt sẵn sau vạch, không để ở điểm cuối bàn.
function returnCue(balls, zone) {
  spotBall(balls, 0)
  if (zone === 'kitchen') Object.assign(getBall(balls, 0), clampCueBall(balls, 200, FOOT_Y, zone))
}

export function clampCueBall(balls, x, y, zone = 'anywhere') {
  const maxX = zone === 'kitchen' ? HEAD_X : TABLE_W - BALL_R - 2
  let cx = Math.max(BALL_R + 2, Math.min(maxX, x))
  let cy = Math.max(BALL_R + 2, Math.min(TABLE_H - BALL_R - 2, y))
  const minDist = BALL_R * 2 + 1
  for (let iter = 0; iter < 4; iter++) {
    for (const b of balls) {
      if (b.id === 0 || b.pocketed) continue
      const dx = cx - b.x
      const dy = cy - b.y
      const dist = Math.hypot(dx, dy)
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 1
        const ny = dist > 0.001 ? dy / dist : 0
        cx = b.x + nx * minDist
        cy = b.y + ny * minDist
      }
    }
    cx = Math.max(BALL_R + 2, Math.min(maxX, cx))
    cy = Math.max(BALL_R + 2, Math.min(TABLE_H - BALL_R - 2, cy))
  }
  return { x: cx, y: cy }
}

function isNearPocketMouth(x, y) {
  for (const p of POCKETS) {
    if (Math.hypot(x - p.x, y - p.y) < p.r + BALL_R * 0.45) return true
  }
  return false
}

export function stepPhysics(balls, dt = 1, events = null) {
  const h = dt / SUBSTEPS
  const restitutionBall = 0.94
  const restitutionRail = 0.82
  const open = balls.length > 3 // Bàn carom không có lỗ, nỉ trơn hơn và áp-phê ăn vào băng.
  const drag = Math.pow(open ? 0.985 : 0.989, h)

  for (let s = 0; s < SUBSTEPS; s++) {
    // Integrate positions
    for (const b of balls) {
      if (b.pocketed) continue
      b.x += b.vx * h
      b.y += b.vy * h
      if (events && b.id === 0 && events.firstHit === null && b.x >= HEAD_X) events.crossed = true

      // Check pocket capture
      if (open) for (const p of POCKETS) {
        const d = Math.hypot(b.x - p.x, b.y - p.y)
        if (d < p.r) {
          b.pocketed = true
          b.vx = 0
          b.vy = 0
          b.spinX = 0
          b.spinY = 0
          if (events) {
            events.pocketed.push(b.id)
            events.pocketedAt[b.id] = p.id
          }
          break
        }
      }
      if (b.pocketed) continue

      // Cushion bounces (skip inside pocket mouths)
      if (!open || !isNearPocketMouth(b.x, b.y)) {
        let hitRail = false
        if (!open && b.id === 0) {
          const ox = b.x < BALL_R ? -1 : b.x > TABLE_W - BALL_R ? 1 : 0
          const oy = b.y < BALL_R ? -1 : b.y > TABLE_H - BALL_R ? 1 : 0
          if (ox || oy) {
            const into = Math.abs(ox ? b.vx : b.vy) * b.spinX * 0.35
            if (ox) b.vy += ox * into
            else b.vx -= oy * into
            b.spinX *= 0.7
            if (events && events.hits.length < 2) events.cueRails += (ox ? 1 : 0) + (oy ? 1 : 0)
          }
        }
        if (b.x < BALL_R) {
          b.x = BALL_R
          b.vx = Math.abs(b.vx) * restitutionRail
          hitRail = true
        } else if (b.x > TABLE_W - BALL_R) {
          b.x = TABLE_W - BALL_R
          b.vx = -Math.abs(b.vx) * restitutionRail
          hitRail = true
        }
        if (b.y < BALL_R) {
          b.y = BALL_R
          b.vy = Math.abs(b.vy) * restitutionRail
          hitRail = true
        } else if (b.y > TABLE_H - BALL_R) {
          b.y = TABLE_H - BALL_R
          b.vy = -Math.abs(b.vy) * restitutionRail
          hitRail = true
        }
        if (hitRail && events) {
          events.railHit = true
          if (events.firstHit !== null) events.railsAfterContact.add(b.id)
          if (b.id !== 0) events.breakRails.add(b.id)
        }
      }
    }

    // Ball-ball collisions
    const active = balls.filter(b => !b.pocketed)
    const minDist = BALL_R * 2
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i]
        const b = active[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy)
        if (dist >= minDist || dist === 0) continue

        const nx = dx / dist
        const ny = dy / dist
        const overlap = (minDist - dist) / 2
        a.x -= nx * overlap
        a.y -= ny * overlap
        b.x += nx * overlap
        b.y += ny * overlap

        const dvx = a.vx - b.vx
        const dvy = a.vy - b.vy
        const rel = dvx * nx + dvy * ny
        if (rel <= 0) continue

        const isCueFirst = events && events.firstHit === null && (a.id === 0 || b.id === 0)
        if (events) {
          const other = a.id === 0 ? b.id : b.id === 0 ? a.id : 0
          if (other && !events.hits.includes(other)) events.hits.push(other)
          if (isCueFirst) {
            events.firstHit = a.id === 0 ? b.id : a.id
            events.behind = !events.crossed && (a.id === 0 ? b : a).x < HEAD_X
          }
          if (rel > events.maxHitSpeed) events.maxHitSpeed = rel
        }

        const impulse = ((1 + restitutionBall) * rel) / 2
        a.vx -= impulse * nx
        a.vy -= impulse * ny
        b.vx += impulse * nx
        b.vy += impulse * ny

        // Apply subtle follow/draw and side spin on first cue-ball contact
        if (isCueFirst) {
          const cue = a.id === 0 ? a : b
          const dirX = a.id === 0 ? nx : -nx
          const dirY = a.id === 0 ? ny : -ny
          const follow = cue.spinY * Math.min(8, rel * 0.45)
          const side = cue.spinX * Math.min(5, rel * 0.25)
          cue.vx += dirX * follow - dirY * side
          cue.vy += dirY * follow + dirX * side
          cue.spinX = open ? 0 : cue.spinX * 0.7
          cue.spinY = 0
        }
      }
    }

    // Apply rolling friction
    for (const b of balls) {
      if (b.pocketed) continue
      b.vx *= drag
      b.vy *= drag
      b.spinX *= drag
      b.spinY *= drag
      const speed = Math.hypot(b.vx, b.vy)
      if (speed < 0.03) {
        b.vx = 0
        b.vy = 0
      } else if (!open && speed < 0.8) {
        b.vx *= 0.99
        b.vy *= 0.99
      } else if (speed < 0.2) {
        b.vx *= 0.96
        b.vy *= 0.96
      }
    }
  }
}

// Luật 9 bóng quốc tế (WPA): chạm bi số nhỏ nhất trước, bi 9 vào lỗ hợp lệ lúc nào cũng thắng.
function evaluateNine(state, events) {
  const balls = state.balls.map(b => ({ ...b }))
  const { turn } = state, opp = 1 - turn
  const pocketed = events.pocketed || [], potted = pocketed.filter(id => id)
  const scratch = pocketed.includes(0), nine = pocketed.includes(9)
  const pushed = state.pushing && state.canPush
  // Lúc này bi đã lăn xong, nên bi nhỏ nhất trước cú đánh phải tính cả bi vừa vào lỗ.
  const lowest = Math.min(lowestBall(balls), ...(potted.length ? potted : [Infinity]))
  const base = { ...state, balls, isBreak: false, ballInHand: null, calledPocket: null, choice: null, foul: null,
    canPush: false, pushing: false, shots: state.shots + 1 }
  let foul = null
  if (scratch) foul = 'Rơi bi cái'
  else if (!pushed) {
    if ((events.firstHit ?? null) === null) foul = 'Không chạm bi nào'
    else if (events.firstHit !== lowest) foul = `Phải chạm bi ${lowest} trước`
    else if (!potted.length && (state.isBreak ? (events.breakRails?.size || 0) < 4 : !events.railsAfterContact?.size))
      foul = state.isBreak ? 'Phá bi chưa đủ 4 bi chạm băng' : 'Không có bi chạm băng sau va chạm'
  }
  if (foul) {
    if (nine) spotBall(balls, 9)
    if (scratch) spotBall(balls, 0)
    const fouls = state.fouls.map((n, i) => i === turn ? n + 1 : n)
    if (fouls[turn] >= 3) return { ...base, fouls, foul, winner: opp, winReason: 'three-fouls', lastEvent: `${foul}. Phạm lỗi 3 cú liên tiếp nên thua ván.` }
    return { ...base, fouls, foul, turn: opp, ballInHand: 'anywhere',
      lastEvent: `Lỗi: ${foul}! ${fouls[turn] === 2 ? 'Đã 2 lỗi liên tiếp, thêm lỗi nữa là thua. ' : ''}Đối thủ đặt bi cái tự do.` }
  }
  const fouls = state.fouls.map((n, i) => i === turn ? 0 : n)
  if (pushed) {
    if (nine) spotBall(balls, 9)
    return { ...base, fouls, turn: opp, choice: ['play', 'pass'], lastEvent: 'Đã đẩy bi. Người kế tiếp chọn đánh thế này hoặc nhường lại.' }
  }
  if (nine) return { ...base, fouls, winner: turn, winReason: 'win-9', lastEvent: state.isBreak ? 'Bi 9 vào lỗ ngay cú phá!' : 'Đưa bi 9 vào lỗ hợp lệ.' }
  return { ...base, fouls, canPush: state.isBreak, turn: potted.length ? turn : opp,
    lastEvent: potted.length ? `Vào bi ${potted.join(', ')}. Đánh tiếp, chạm bi ${lowestBall(balls)} trước.` : `Chuyển lượt. Chạm bi ${lowestBall(balls)} trước.` }
}

export function evaluateShot(state, events) {
  if (isCarom(state)) return evaluateCarom(state, events)
  if (isNine(state) && state.mode !== 'practice') return evaluateNine(state, events)
  const balls = state.balls.map(b => ({ ...b }))
  const turn = state.turn
  const opp = 1 - turn
  const groups = [...state.groups]
  const pocketed = events.pocketed || []
  const pocketedAt = events.pocketedAt || {}
  const firstHit = events.firstHit ?? null
  const railsAfterContact = events.railsAfterContact || new Set()
  const breakRails = events.breakRails || new Set()

  const cueScratched = pocketed.includes(0)
  const last = isNine(state) ? 9 : 8 // Bi phải vào cuối cùng.
  const eightPocketed = pocketed.includes(last)
  const objectPocketed = pocketed.filter(id => id !== 0 && id !== last)

  // Practice mode: never switch turns, scratch resets cue ball in hand
  if (state.mode === 'practice') {
    if (cueScratched) spotBall(balls, 0)
    if (eightPocketed) {
      const othersLeft = balls.some(b => b.id !== 0 && b.id !== last && !b.pocketed)
      if (othersLeft) {
        spotBall(balls, last)
      } else {
        return {
          ...state,
          balls,
          isBreak: false,
          winner: 0,
          winReason: 'win-8',
          foul: null,
          lastEvent: 'Xuất sắc! Bạn đã dọn sạch bàn.',
          ballInHand: null,
          calledPocket: null,
          shots: state.shots + 1
        }
      }
    }
    return {
      ...state,
      balls,
      isBreak: false,
      foul: cueScratched ? 'Rơi bi cái' : null,
      ballInHand: cueScratched ? 'anywhere' : null,
      lastEvent: cueScratched
        ? 'Rơi bi cái! Đặt lại bi cái bất kỳ chỗ nào.'
        : objectPocketed.length
          ? `Vào lỗ bi ${objectPocketed.join(', ')}!`
          : 'Tiếp tục luyện tập.',
      calledPocket: null,
      shots: state.shots + 1
    }
  }

  // BREAK SHOT (WPA rules)
  if (state.isBreak) {
    if (eightPocketed) spotBall(balls, 8)
    if (cueScratched) {
      returnCue(balls, 'kitchen')
      return {
        ...state,
        balls,
        turn: opp,
        groups,
        isBreak: false,
        ballInHand: 'kitchen',
        choice: eightPocketed ? ['play', 'self'] : null,
        calledPocket: null,
        foul: 'Rơi bi cái khi phá bi',
        lastEvent: 'Lỗi! Rơi bi cái khi phá bi. Đối thủ đặt bi trong vạch đầu bàn.',
        shots: state.shots + 1
      }
    }
    const legalBreak = objectPocketed.length >= 1 || eightPocketed || breakRails.size >= 4
    if (!legalBreak) {
      return {
        ...state,
        balls,
        turn: opp,
        groups,
        isBreak: false,
        ballInHand: null,
        choice: ['play', 'self', 'back'],
        calledPocket: null,
        foul: 'Phá bi không hợp lệ',
        lastEvent: 'Phá bi chưa đủ lực (cần vào lỗ hoặc ≥4 bi chạm băng). Đối thủ được chọn.',
        shots: state.shots + 1
      }
    }
    const keepsTurn = objectPocketed.length > 0 || eightPocketed
    return {
      ...state,
      balls,
      turn: keepsTurn ? turn : opp,
      groups, // Table stays open after break per WPA rules
      choice: eightPocketed ? ['play', 'self'] : null,
      isBreak: false,
      ballInHand: null,
      calledPocket: null,
      foul: null,
      lastEvent: eightPocketed
        ? 'Bi 8 vào lỗ khi phá, đã đặt lại điểm cuối bàn. Đánh tiếp hoặc phá lại.'
        : keepsTurn
          ? `Phá bi đẹp! Vào bi ${objectPocketed.join(', ')}. Bàn vẫn mở, đánh tiếp.`
          : 'Phá bi hợp lệ. Bàn mở — chuyển lượt.',
      shots: state.shots + 1
    }
  }

  // NORMAL SHOT
  const myGroup = groups[turn]
  // state.balls là bàn sau cú đánh: bi cuối của nhóm vừa vào thì trước cú này vẫn chưa tới lượt bi 8.
  const onEight = myGroup !== null && remainingInGroup(state.balls, myGroup).length === 0 && !pocketed.some(id => groupOf(id) === myGroup)

  let foul = null
  if (cueScratched) {
    foul = 'Rơi bi cái'
  } else if (firstHit === null) {
    foul = 'Không chạm bi nào'
  } else if (state.ballInHand === 'kitchen' && events.behind) {
    foul = 'Bi cái chưa qua vạch đầu bàn'
  } else if (myGroup === null) {
    if (firstHit === 8) foul = 'Chạm bi 8 trước khi có nhóm bi'
  } else if (onEight) {
    if (firstHit !== 8) foul = 'Phải chạm bi 8 trước'
  } else {
    if (groupOf(firstHit) !== myGroup) foul = 'Chạm sai nhóm bi'
  }

  if (!foul && objectPocketed.length === 0 && !eightPocketed && railsAfterContact.size === 0) {
    foul = 'Không có bi chạm băng sau va chạm'
  }

  // 8-ball pocketed outcomes
  if (eightPocketed) {
    if (!onEight) {
      return {
        ...state,
        balls,
        groups,
        winner: opp,
        winReason: 'early-8',
        foul: foul || 'Đưa bi 8 vào lỗ sớm',
        ballInHand: null,
        calledPocket: null,
        lastEvent: 'Thua ván! Bi 8 vào lỗ khi chưa dọn hết nhóm bi.',
        shots: state.shots + 1
      }
    }
    if (foul) {
      if (cueScratched) spotBall(balls, 0)
      return {
        ...state,
        balls,
        groups,
        winner: opp,
        winReason: 'foul-8',
        foul,
        ballInHand: null,
        calledPocket: null,
        lastEvent: `Thua ván! ${foul} cùng lúc vào bi 8.`,
        shots: state.shots + 1
      }
    }
    if (state.callPocket !== 'free' && pocketedAt[8] !== state.calledPocket) {
      return {
        ...state,
        balls,
        groups,
        winner: opp,
        winReason: 'wrong-pocket-8',
        foul: 'Bi 8 vào sai lỗ đã chọn',
        ballInHand: null,
        calledPocket: null,
        lastEvent: 'Thua ván! Bi 8 không vào đúng lỗ đã chọn.',
        shots: state.shots + 1
      }
    }
    return {
      ...state,
      balls,
      groups,
      winner: turn,
      winReason: 'win-8',
      foul: null,
      ballInHand: null,
      calledPocket: null,
      lastEvent: 'Chiến thắng! Đưa bi 8 vào lỗ hợp lệ.',
      shots: state.shots + 1
    }
  }

  // Handle standard foul
  if (foul) {
    if (cueScratched) spotBall(balls, 0)
    return {
      ...state,
      balls,
      turn: opp,
      groups,
      ballInHand: 'anywhere',
      calledPocket: null,
      foul,
      lastEvent: `Lỗi: ${foul}! Đối thủ được đặt bi cái tự do.`,
      shots: state.shots + 1
    }
  }

  // Assign groups on open table when a legal object ball is pocketed
  let message = ''
  let keepsTurn = false
  // Luật chọn lỗ mọi cú: chỉ bi vào đúng lỗ đã báo mới được tính, bi khác vẫn nằm trong lỗ.
  const counted = state.callPocket === 'all' ? objectPocketed.filter(id => pocketedAt[id] === state.calledPocket) : objectPocketed
  if (myGroup === null && counted.length > 0) {
    const firstObjGroup = groupOf(counted[0])
    groups[turn] = firstObjGroup
    groups[opp] = oppositeGroup(firstObjGroup)
    keepsTurn = true
    message = `Vào bi ${objectPocketed.join(', ')}! Bạn chọn ${groupName(firstObjGroup)}.`
  } else if (myGroup !== null) {
    const myPocketed = counted.filter(id => groupOf(id) === myGroup)
    if (myPocketed.length > 0) {
      keepsTurn = true
      message = `Đánh tốt! Vào bi ${myPocketed.join(', ')}. Đánh tiếp.`
    } else {
      message = objectPocketed.length
        ? objectPocketed.some(id => groupOf(id) === myGroup) ? 'Vào sai lỗ đã báo, chuyển lượt.' : 'Vào bi đối thủ, chuyển lượt.'
        : 'Chuyển lượt.'
    }
  } else {
    message = objectPocketed.length ? 'Vào sai lỗ đã báo. Bàn vẫn mở, chuyển lượt.' : 'Chuyển lượt.'
  }

  return {
    ...state,
    balls,
    turn: keepsTurn ? turn : opp,
    groups,
    ballInHand: null,
    calledPocket: null,
    foul: null,
    lastEvent: message,
    shots: state.shots + 1
  }
}

// Quyền chọn sau cú phá: play đánh tiếp thế bi này, self tự phá lại, back bắt đối thủ phá lại.
export const CHOICE_LABELS = { play: 'Đánh tiếp', self: 'Tự phá lại', back: 'Bắt đối thủ phá lại', pass: 'Nhường lại' }
export function chooseAfterBreak(state, pick) {
  if (!state.choice?.includes(pick)) return null
  if (isNine(state)) return pick === 'pass'
    ? { ...state, choice: null, turn: 1 - state.turn, lastEvent: `Bị nhường lại. Chạm bi ${lowestBall(state.balls)} trước.` }
    : { ...state, choice: null, lastEvent: `Đánh tiếp thế này. Chạm bi ${lowestBall(state.balls)} trước.` }
  if (pick === 'play') return { ...state, choice: null, foul: null, lastEvent: state.ballInHand ? 'Đặt bi cái trong vạch đầu bàn rồi đánh ra ngoài vạch.' : 'Đánh tiếp thế bi hiện tại. Bàn mở.' }
  return {
    ...newMatch(state),
    turn: pick === 'self' ? state.turn : 1 - state.turn,
    shots: state.shots,
    lastEvent: 'Xếp lại bi. Phá bi lần nữa!'
  }
}

// Cú này có phải báo lỗ trước không.
export const needsCall = (state, player = state.turn) => !state.isBreak && !state.choice &&
  (state.callPocket === 'all' || state.callPocket === '8ball' && isOnEight(state, player))

export function computeAimPreview(balls, angle, maxDist = 1100) {
  const cue = getBall(balls, 0)
  if (!cue || cue.pocketed) return null
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)

  let bestT = maxDist
  let hitBall = null
  const rSum = BALL_R * 2

  for (const b of balls) {
    if (b.id === 0 || b.pocketed) continue
    const fx = b.x - cue.x
    const fy = b.y - cue.y
    const proj = fx * dx + fy * dy
    if (proj <= 0) continue
    const perpSq = fx * fx + fy * fy - proj * proj
    if (perpSq >= rSum * rSum) continue
    const t = proj - Math.sqrt(rSum * rSum - perpSq)
    if (t > 0 && t < bestT) {
      bestT = t
      hitBall = b
    }
  }

  if (hitBall) {
    const gx = cue.x + dx * bestT
    const gy = cue.y + dy * bestT
    const nx = (hitBall.x - gx) / rSum
    const ny = (hitBall.y - gy) / rSum
    return {
      ghostX: gx,
      ghostY: gy,
      hitBallId: hitBall.id,
      targetDirX: nx,
      targetDirY: ny
    }
  }

  // Raycast to cushions
  let tWall = maxDist
  if (dx > 0.0001) tWall = Math.min(tWall, (TABLE_W - BALL_R - cue.x) / dx)
  else if (dx < -0.0001) tWall = Math.min(tWall, (BALL_R - cue.x) / dx)
  if (dy > 0.0001) tWall = Math.min(tWall, (TABLE_H - BALL_R - cue.y) / dy)
  else if (dy < -0.0001) tWall = Math.min(tWall, (BALL_R - cue.y) / dy)
  tWall = Math.max(0, tWall)
  return {
    ghostX: cue.x + dx * tWall,
    ghostY: cue.y + dy * tWall,
    hitBallId: null,
    targetDirX: 0,
    targetDirY: 0
  }
}

function segmentBlocked(balls, ax, ay, bx, by, ignoreIds = []) {
  const dx = bx - ax
  const dy = by - ay
  const len = Math.hypot(dx, dy)
  if (len < 0.001) return false
  const ux = dx / len
  const uy = dy / len
  const rSum = BALL_R * 2 - 1
  for (const b of balls) {
    if (b.pocketed || ignoreIds.includes(b.id)) continue
    const fx = b.x - ax
    const fy = b.y - ay
    const proj = fx * ux + fy * uy
    if (proj <= 0 || proj >= len) continue
    const perpSq = fx * fx + fy * fy - proj * proj
    if (perpSq < rSum * rSum) return true
  }
  return false
}

export function chooseBotShot(state, level = 'medium') {
  if (isCarom(state)) return caromShot(state, level)
  const balls = state.balls
  let cue = getBall(balls, 0)
  if (!cue) return { angle: 0, power: 16, calledPocket: null, placeCue: null }

  const myGroup = state.groups[state.turn]
  const onEight = myGroup !== null && remainingInGroup(balls, myGroup).length === 0
  let targets
  if (isNine(state)) {
    targets = balls.filter(b => b.id === lowestBall(balls))
  } else if (onEight) {
    targets = balls.filter(b => b.id === 8 && !b.pocketed)
  } else if (myGroup) {
    targets = balls.filter(b => !b.pocketed && groupOf(b.id) === myGroup)
  } else {
    targets = balls.filter(b => !b.pocketed && b.id !== 0 && b.id !== 8)
  }
  if (!targets.length) targets = balls.filter(b => !b.pocketed && b.id !== 0)

  let placeCue = null
  if (state.ballInHand) {
    // Đặt trong vạch thì ưu tiên bi nằm ngoài vạch.
    if (state.ballInHand === 'kitchen' && targets.some(b => b.x >= HEAD_X)) targets = targets.filter(b => b.x >= HEAD_X)
    const t = targets[0]
    const zone = state.ballInHand === 'kitchen' ? 'kitchen' : 'anywhere'
    const tx = zone === 'kitchen' ? Math.min(HEAD_X - 20, 200) : Math.max(BALL_R + 40, t.x - 160)
    placeCue = clampCueBall(balls, tx, t.y, zone)
    cue = { ...cue, x: placeCue.x, y: placeCue.y }
  }

  let best = null
  let bestScore = -Infinity

  for (const t of targets) {
    for (const p of POCKETS) {
      const pdx = p.x - t.x
      const pdy = p.y - t.y
      const pDist = Math.hypot(pdx, pdy)
      if (pDist < 1) continue
      const ux = pdx / pDist
      const uy = pdy / pDist
      const gx = t.x - ux * (BALL_R * 2)
      const gy = t.y - uy * (BALL_R * 2)

      const cdx = gx - cue.x
      const cdy = gy - cue.y
      const cDist = Math.hypot(cdx, cdy)
      if (cDist < 1) continue
      const cosCut = (cdx / cDist) * ux + (cdy / cDist) * uy
      if (cosCut < 0.25) continue

      if (segmentBlocked(balls, t.x, t.y, p.x, p.y, [0, t.id])) continue
      if (segmentBlocked(balls, cue.x, cue.y, gx, gy, [0, t.id])) continue

      const score = cosCut * 100 - (cDist + pDist) * 0.08
      if (score > bestScore) {
        bestScore = score
        best = {
          angle: Math.atan2(cdy, cdx),
          power: Math.min(MAX_POWER, Math.max(10, 9 + (cDist + pDist) * 0.014)),
          calledPocket: p.id,
          placeCue
        }
      }
    }
  }

  if (!best) {
    const t = targets[0]
    best = {
      angle: Math.atan2(t.y - cue.y, t.x - cue.x),
      power: 14,
      calledPocket: 0,
      placeCue
    }
  }

  const noise = level === 'easy' ? 0.14 : level === 'hard' ? 0.012 : 0.05
  const jitter = (Math.random() - 0.5) * 2 * noise
  return {
    angle: best.angle + jitter,
    power: state.isBreak ? BREAK_POWER : best.power,
    calledPocket: onEight || state.callPocket === 'all' ? best.calledPocket : null,
    placeCue
  }
}

// Các bi ngay lúc cơ chạm bi cái. Chạy stepPhysics từ đây là ra đúng đường lăn của cú đánh.
export function launchShot(state, { angle, power, spinX = 0, spinY = 0, placeCue = null }) {
  const balls = state.balls.map(b => ({ ...b }))
  const cue = getBall(balls, 0)
  if (!cue) return balls

  if (state.ballInHand && (placeCue || state.ballInHand === 'kitchen')) {
    const zone = state.ballInHand === 'kitchen' ? 'kitchen' : 'anywhere'
    const spot = placeCue || cue
    const pos = clampCueBall(balls, spot.x, spot.y, zone)
    cue.x = pos.x
    cue.y = pos.y
  }

  const p = Math.max(1, Math.min(MAX_POWER, Number(power) || 1))
  const a = Number(angle) || 0
  const speed = cueSpeed(state, p)
  cue.vx = Math.cos(a) * speed
  cue.vy = Math.sin(a) * speed
  cue.spinX = Math.max(-1, Math.min(1, Number(spinX) || 0))
  cue.spinY = Math.max(-1, Math.min(1, Number(spinY) || 0))
  return balls
}

export function simulateShot(state, shot) {
  const balls = launchShot(state, shot)
  const calledPocket = shot.calledPocket ?? null
  const events = createShotEvents()
  for (let i = 0; i < 1500; i++) {
    stepPhysics(balls, 1, events)
    if (!isMoving(balls)) break
  }

  return evaluateShot(
    {
      ...state,
      balls,
      pushing: Boolean(state.pushing || shot.push),
      calledPocket: calledPocket !== null ? calledPocket : state.calledPocket
    },
    events
  )
}

