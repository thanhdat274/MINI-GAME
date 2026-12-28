import { moves, newGame, play, turned } from './rules.mjs'

export function puzzle(day) {
  let seed = day
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  let game = newGame()
  for (let i = 0; i < 48; i++) {
    const options = moves(game)
    game = play(game, ...options[Math.floor(random() * options.length)])
    if (game.done) { game = newGame(); continue }
    if (game.turns < 4) continue
    const view = turned(game, game.turn)
    const values = moves(view).map(move => {
      const frames = []
      play(view, ...move, frames)
      return gain(frames)
    })
    const target = Math.max(...values)
    if (target >= 5 && values.some(n => n < target)) return { game: view, target }
  }
  return { game: newGame(), target: 6 }
}

export const gain = frames => frames.reduce((sum, f) => sum + (f.gain || 0), 0)
export const goals = [
  ['puzzle', 'Giải thế cờ hôm nay', 2],
  ['finish', 'Chơi hết một ván đấu máy', 1],
  ['win', 'Thắng máy một ván', 2],
  ['online', 'Hoàn tất một ván online tính điểm', 2]
]
export const styles = [
  ['clay', 'Sân gạch', 0, 'Tập sự'],
  ['bamboo', 'Tre xanh', 2, 'Kỳ thủ'],
  ['river', 'Sỏi suối', 6, 'Cao thủ'],
  ['gold', 'Gấm vàng', 14, 'Trạng nguyên']
]
export function today(state, day) {
  const base = { stars: 0, streak: 0, best: 0, style: 'clay', ...state }
  return base.day === day ? base : { ...base, day, done: [] }
}
export function award(state, event) {
  const next = { ...state, done: [...state.done] }
  if (['win', 'finish'].includes(event)) {
    next.streak = event === 'win' ? next.streak + 1 : 0
    next.best = Math.max(next.best, next.streak)
  }
  for (const [key, , stars] of goals) {
    if ((key === event || (event === 'win' && key === 'finish')) && !next.done.includes(key)) {
      next.done.push(key)
      next.stars += stars
    }
  }
  return next
}
