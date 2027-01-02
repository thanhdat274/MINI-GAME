// Bầu cua nhiều người, luật thuần dùng chung cho máy chủ và giao diện.
import { MASCOT_IDS, TABLES, countDice, emptyBets, evaluateBets, rollDice, totalBet } from './rules.mjs'

export const SEATS = 6
export const BET_TIME = 25000, SHOW_TIME = 7500, SHAKE_TIME = 1500
export const OPTIONS = { banker: ['house', 'turn'], table: ['thuong', 'vip'], rounds: [6, 10, 15], size: [4, 2, 3, 5, 6] }
export const BANKERS = [['house', 'Nhà cái máy'], ['turn', 'Xoay vòng làm cái']]
const LOG = 12

const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]
export const scoreOf = p => p.coins - p.debt
// Tiền đặt chỉ trừ lúc mở bát, nên số còn đặt được là vốn trừ phần đang nằm trên bàn.
export const spare = p => p.coins - totalBet(p.bets)

function botBets(coins, chips, rng) {
  const bets = emptyBets()
  for (let n = 1 + Math.floor(rng() * 3); n > 0; n--) {
    const can = chips.filter(chip => chip <= coins)
    if (!can.length) break
    const chip = pick(can, rng)
    bets[pick(MASCOT_IDS, rng)] += chip
    coins -= chip
  }
  return bets
}

// Hết xu thì được ứng lì xì để chơi tiếp, phần ứng bị trừ lại khi xếp hạng.
function deal(g, now, rng) {
  const { chips, startingCoins } = TABLES[g.table]
  g.phase = 'bet'; g.until = now + BET_TIME
  g.bank = g.banker === 'turn' ? (g.round - 1) % g.players.length : -1
  g.players.forEach((p, i) => {
    while (p.coins < chips[0]) { p.coins += startingCoins; p.debt += startingCoins }
    const bot = g.bots.includes(i)
    Object.assign(p, { net: 0, done: bot, bets: bot && i !== g.bank ? botBets(p.coins, chips, rng) : emptyBets() })
  })
}

export function start(count, { banker, table, rounds }, bots, now, rng = Math.random) {
  const { startingCoins } = TABLES[table]
  const g = { banker, table, rounds, bots, round: 1, dice: null, log: [],
    players: Array.from({ length: count }, () => ({ coins: startingCoins, debt: 0 })) }
  deal(g, now, rng)
  return g
}

function open(g, now, rng) {
  g.dice = rollDice(rng)
  const counts = countDice(g.dice)
  let paid = 0
  g.players.forEach((p, i) => {
    if (i === g.bank) return
    p.net = evaluateBets(p.bets, counts).net
    p.coins += p.net
    paid += p.net
  })
  if (g.bank >= 0) { g.players[g.bank].net = -paid; g.players[g.bank].coins -= paid }
  g.log = [g.dice, ...g.log].slice(0, LOG)
  g.phase = 'show'; g.until = now + SHOW_TIME
}

export function tick(g, now, rng = Math.random) {
  if (g.phase === 'bet') {
    if (now < g.until && !g.players.every((p, i) => p.done || g.bots.includes(i))) return false
    open(g, now, rng)
    return true
  }
  if (g.phase !== 'show' || now < g.until) return false
  if (g.round >= g.rounds) { g.phase = 'end'; g.until = 0 }
  else { g.round++; deal(g, now, rng) }
  return true
}

// Mỗi lần gửi là toàn bộ tiền đặt của ghế đó, nên gửi lại hay gửi trùng cũng không sai.
export function play(g, i, { bets, done }) {
  const p = g.players[i]
  if (g.phase !== 'bet' || p.done) return false
  if (i !== g.bank && bets) {
    const unit = g.table === 'vip' ? 50 : 5, next = emptyBets()
    for (const id of MASCOT_IDS) {
      const value = bets[id] ?? 0
      if (!Number.isInteger(value) || value < 0 || value % unit) return false
      next[id] = value
    }
    if (totalBet(next) > p.coins) return false
    p.bets = next
  }
  p.done = done === true
  return true
}

export function winners(g) {
  const best = Math.max(...g.players.map(scoreOf))
  const list = g.players.flatMap((p, i) => scoreOf(p) === best ? [i] : [])
  return list.length === g.players.length ? [] : list
}
