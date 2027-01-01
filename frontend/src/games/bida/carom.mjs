// Bi-a carom: bàn không lỗ, ba bi. Bi cái phải chạm đủ hai bi kia mới được điểm.
// Ở chế độ băng, trước khi chạm bi thứ hai bi cái phải chạm đủ số băng đã chọn.
// Bi 0 luôn là bi cái của người đang đánh, bi 1 là bi cái của đối thủ, bi 2 là bi đỏ.
import { BALL_R, createShotEvents, getBall, isMoving, launchShot, stepPhysics } from './rules.mjs'

export const RAILS = [3, 1, 0]
export const TARGETS = [3, 5, 10]
export const RED = '#dc2626'
export const CUES = ['#f8f9fa', '#f5c518'] // Người 1 cầm bi trắng, người 2 cầm bi vàng.
export const isCarom = state => state?.kind === 'carom'
export const railsName = n => n ? n + ' băng' : 'Tự do'
// Màu bi trên bàn: bi cái của người đang đánh luôn mang số 0.
export const caromColor = (id, turn) => id === 2 ? RED : CUES[id === 0 ? turn : 1 - turn]

const ball = (id, x, y) => ({ id, x, y, vx: 0, vy: 0, pocketed: false, spinX: 0, spinY: 0 })
export const caromRack = () => [ball(0, 250, 318), ball(1, 250, 250), ball(2, 750, 250)]

export const caromFields = ({ rails, target } = {}) => ({
  rails: RAILS.includes(rails) ? rails : 3, target: TARGETS.includes(target) ? target : 5, points: [0, 0], run: 0, best: 0
})
const swap = balls => balls.map(b => b.id < 2 ? { ...b, id: 1 - b.id } : b)

export const scored = (state, events) => events.hits.length === 2 && events.cueRails >= state.rails && !(state.isBreak && events.hits[0] !== 2)

export function evaluateCarom(state, events) {
  const { turn, rails, target } = state, name = n => n === 2 ? 'bi đỏ' : 'bi còn lại'
  const base = { ...state, balls: state.balls.map(b => ({ ...b })), isBreak: false, ballInHand: null, calledPocket: null, foul: null, shots: state.shots + 1 }
  if (scored(state, events)) {
    const points = state.points.map((n, i) => i === turn ? n + 1 : n), run = state.run + 1, best = Math.max(state.best, run)
    const done = state.mode !== 'practice' && points[turn] >= target
    return { ...base, points, run, best, winner: done ? turn : null, winReason: done ? 'carom' : null,
      lastEvent: done ? `Đủ ${target} điểm.` : `Được 1 điểm${rails ? `, chạm ${events.cueRails} băng` : ''}! ${run > 1 ? `Chuỗi ${run}. ` : ''}Đánh tiếp.` }
  }
  const why = !events.hits.length ? 'Không chạm bi nào.'
    : state.isBreak && events.hits[0] !== 2 ? 'Cú mở màn phải chạm bi đỏ trước.'
      : events.hits.length < 2 ? `Mới chạm ${name(events.hits[0])}.` : `Đủ hai bi nhưng mới ${events.cueRails}/${rails} băng.`
  const stay = state.mode === 'practice'
  return { ...base, run: 0, turn: stay ? turn : 1 - turn, balls: stay ? base.balls : swap(base.balls), lastEvent: why + (stay ? ' Thử lại nhé.' : ' Chuyển lượt.') }
}

// Chạy thử một cú trong đầu. Dừng ngay khi biết kết quả.
export function trial(state, shot) {
  const balls = launchShot(state, shot), events = createShotEvents()
  for (let i = 0; i < 900 && isMoving(balls) && events.hits.length < 2; i++) {
    stepPhysics(balls, 1, events)
    const cue = balls[0].id ? getBall(balls, 0) : balls[0]
    if (!cue.vx && !cue.vy) break
  }
  return scored(state, events)
}

const TRIES = { easy: 40, medium: 140, hard: 420 }, NOISE = { easy: 0.02, medium: 0.008, hard: 0.0025 }
// Máy thử nhiều cú ngẫu nhiên nhắm vào hai bi, lấy cú ăn điểm đầu tiên rồi đánh lệch đi theo trình độ.
export function caromShot(state, level = 'medium', random = Math.random) {
  const cue = getBall(state.balls, 0), others = state.balls.filter(b => b.id)
  let shot = null
  for (let i = 0; i < TRIES[level]; i++) {
    const t = state.isBreak ? getBall(state.balls, 2) : others[i % 2], dx = t.x - cue.x, dy = t.y - cue.y
    const wide = Math.asin(Math.min(1, BALL_R * 2 / Math.max(BALL_R * 2, Math.hypot(dx, dy))))
    // Một phần ba số cú đánh băng trước rồi mới tới bi.
    const angle = state.rails && i % 3 === 2 && !state.isBreak ? random() * Math.PI * 2 : Math.atan2(dy, dx) + (random() * 2 - 1) * wide * 0.96
    const next = { angle, power: state.rails ? 15 + random() * 9 : 9 + random() * 10, spinX: Math.round((random() * 1.6 - 0.8) * 10) / 10, spinY: Math.round((random() * 1.6 - 0.8) * 10) / 10 }
    shot ||= next
    if (trial(state, next)) { shot = next; break }
  }
  return { ...shot, angle: shot.angle + (random() * 2 - 1) * NOISE[level], calledPocket: null, placeCue: null }
}
