// Leo cột mỡ: giữ để leo và tốn sức, buông để nghỉ nhưng sẽ tuột dần.
export const HEIGHT = 10
export const LEVELS = { easy: { slide: 0.35, drain: 20, rest: 34, time: 60 }, hard: { slide: 0.45, drain: 25, rest: 40, time: 50 } }
// Các đoạn phết nhiều mỡ: [từ, tới] mét. Ở đó tuột nhanh gấp ba.
export const GREASE = [[2.5, 3.5], [5.5, 6.5], [8, 9]]
export const greasy = h => GREASE.some(([a, b]) => h >= a && h < b)
export const createClimb = () => ({ height: 0, stamina: 100, time: 0, tired: false, status: 'playing' })

export function step(state, holding, dt, level) {
  if (state.status !== 'playing') return state
  const rule = LEVELS[level]
  let { height, stamina, tired } = state
  if (holding && !tired) {
    stamina -= rule.drain * dt
    height += (greasy(height) ? 0.7 : 1.15) * dt
    if (stamina <= 0) { stamina = 0; tired = true }
  } else if (!holding) {
    stamina = Math.min(100, stamina + rule.rest * dt)
    height -= rule.slide * (greasy(height) ? 3 : 1) * (tired ? 2 : 1) * dt
    if (tired && stamina >= 40) tired = false
  } else {
    // Kiệt sức mà vẫn ghì thì không hồi sức, chỉ tuột.
    height -= rule.slide * (greasy(height) ? 3 : 1) * 2 * dt
  }
  height = Math.max(0, height)
  const time = state.time + dt
  const status = height >= HEIGHT ? 'won' : time >= rule.time ? 'lost' : 'playing'
  return { height: Math.min(HEIGHT, height), stamina, time, tired, status }
}
