// Bầu cua nhiều người, luật thuần dùng chung cho máy chủ và giao diện.
import { MASCOT_IDS, PICKS, ROUNDS, botPicks, countDice, emptyPicks, rollDice, scorePicks, totalPicks } from './rules.mjs'

export const SEATS = 6
export const PICK_TIME = 25000, SHOW_TIME = 7500, SHAKE_TIME = 1500
export const OPTIONS = { rounds: ROUNDS, size: [4, 2, 3, 5, 6] }
const LOG = 12

function deal(g, now, rng) {
  g.phase = 'pick'; g.until = now + PICK_TIME
  g.players.forEach((p, i) => {
    const bot = g.bots.includes(i)
    Object.assign(p, { net: 0, done: bot, picks: bot ? botPicks(rng) : emptyPicks() })
  })
}

export function start(count, { rounds }, bots, now, rng = Math.random) {
  const g = { rounds, bots, round: 1, dice: null, log: [], players: Array.from({ length: count }, () => ({ score: 0 })) }
  deal(g, now, rng)
  return g
}

function open(g, now, rng) {
  g.dice = rollDice(rng)
  const counts = countDice(g.dice)
  for (const p of g.players) {
    p.net = scorePicks(p.picks, counts)
    p.score += p.net
  }
  g.log = [g.dice, ...g.log].slice(0, LOG)
  g.phase = 'show'; g.until = now + SHOW_TIME
}

export function tick(g, now, rng = Math.random) {
  if (g.phase === 'pick') {
    if (now < g.until && !g.players.every((p, i) => p.done || g.bots.includes(i))) return false
    open(g, now, rng)
    return true
  }
  if (g.phase !== 'show' || now < g.until) return false
  if (g.round >= g.rounds) { g.phase = 'end'; g.until = 0 }
  else { g.round++; deal(g, now, rng) }
  return true
}

// Mỗi lần gửi là toàn bộ lượt đoán của ghế đó, nên gửi lại hay gửi trùng cũng không sai.
export function play(g, i, { picks, done }) {
  const p = g.players[i]
  if (g.phase !== 'pick' || p.done) return false
  if (picks) {
    const next = emptyPicks()
    for (const id of MASCOT_IDS) {
      const value = picks[id] ?? 0
      if (!Number.isInteger(value) || value < 0) return false
      next[id] = value
    }
    if (totalPicks(next) > PICKS) return false
    p.picks = next
  }
  p.done = done === true
  return true
}

export function winners(g) {
  const best = Math.max(...g.players.map(p => p.score))
  const list = g.players.flatMap((p, i) => p.score === best ? [i] : [])
  return list.length === g.players.length ? [] : list
}
