import {hardMove,forcedWin} from './hard.mjs'
import {forbidden} from './renju.mjs'

export const width = 15
export const SIZES = [12, 15, 19]
export const sideOf = game => game?.size || Math.round(Math.sqrt(game?.cells?.length || width * width)) || width

// `block`: luật chặn hai đầu, đúng 5 quân mà bị đối thủ chặn cả hai đầu thì chưa thắng.
// `exact`: luật đúng 5 quân, 6 quân trở lên (overline) không tính thắng.
export const emptyGame = (block = false, { size = width, exact = false, renju = false, swap2 = false } = {}) => {
  if (renju) { size = width; exact = block = false }
  const side = SIZES.includes(size) ? size : width
  return {
    cells: Array(side * side).fill(''), turn: 'X', last: -1, line: [], done: false, block, exact: Boolean(exact), size: side,
    ...(renju && { renju: true }),
    ...(swap2 && { swap2: true, swapStage: 'open3', swapCount: 0, swapped: false })
  }
}

const directions = [[1,0],[0,1],[1,1],[1,-1]]
function ray(cells, index, mark, dx, dy, side) {
  let x = index % side + dx, y = Math.floor(index / side) + dy
  const indices = []
  while (x >= 0 && x < side && y >= 0 && y < side && cells[y*side+x] === mark) {
    indices.push(y*side+x)
    x += dx
    y += dy
  }
  const next = x >= 0 && x < side && y >= 0 && y < side ? cells[y*side+x] : null
  return { indices, open: next === '', shut: !!next } // Mép bàn không tính là bị chặn.
}

function lines(cells, index, mark, side) {
  return directions.map(([dx,dy]) => {
    const left = ray(cells,index,mark,-dx,-dy,side)
    const right = ray(cells,index,mark,dx,dy,side)
    return { run:[...left.indices.reverse(), index, ...right.indices], ends:Number(left.open)+Number(right.open), shut:left.shut && right.shut }
  })
}

const five = ({run,shut},block,exact=false) => (exact ? run.length === 5 : run.length >= 5) && !(run.length === 5 && block && shut)

// Luật Renju: X chỉ thắng khi đúng 5 quân, O thắng từ 5 quân trở lên.
const exactFor = (game,mark) => game.exact || Boolean(game.renju) && mark === 'X'
export const isForbidden = (game,index) => Boolean(game.renju) && !game.done && game.turn === 'X' && forbidden(game.cells,index,sideOf(game))
export const forbiddenCells = game => game.renju && !game.done && game.turn === 'X' ?
  game.cells.flatMap((_,i) => isForbidden(game,i) ? [i] : []) : []

export function swapChoice(game, action) {
  if (!game?.swap2 || (game.swapStage !== 'choose' && game.swapStage !== 'choose2')) return null
  if (action === 'keep') return { ...game, swapStage: 'play' }
  if (action === 'swap') return { ...game, swapStage: 'play', swapped: !game.swapped }
  if (action === 'add2' && game.swapStage === 'choose') return { ...game, swapStage: 'open2', swapCount: 0 }
  return null
}

export function place(game, index) {
  const side = sideOf(game)
  if (game.done || game.swapStage === 'choose' || game.swapStage === 'choose2' || !Number.isInteger(index) || index < 0 || index >= side * side || game.cells[index] !== '' || isForbidden(game,index)) return null
  const cells = [...game.cells]
  cells[index] = game.turn
  const line = lines(cells,index,game.turn,side).find(l => five(l,game.block,exactFor(game,game.turn)))?.run || []
  const next = { cells, last:index, line, done:line.length > 0 || !cells.includes(''), turn:game.turn === 'X' ? 'O' : 'X', block:game.block, exact:Boolean(game.exact), size:side, ...(game.renju && { renju:true }), ...(game.swap2 && { swap2:true, swapStage:game.swapStage, swapCount:game.swapCount||0, swapped:Boolean(game.swapped) }) }
  if (next.swap2 && !next.done) {
    if (next.swapStage === 'open3') {
      next.swapCount++
      if (next.swapCount >= 3) next.swapStage = 'choose'
    } else if (next.swapStage === 'open2') {
      next.swapCount++
      if (next.swapCount >= 2) next.swapStage = 'choose2'
    }
  }
  // Renju: X chỉ còn toàn ô cấm thì hòa.
  if (next.renju && !next.done && next.turn === 'X' && cells.every((cell,i) => cell || isForbidden(next,i))) next.done = true
  return next
}

function strength(cells,i,mark,block,side,exact) {
  return lines(cells,i,mark,side).reduce((total,l) => {
    const {run,ends} = l
    return total + (five(l,block,exact) ? 1e7 : ends && run.length < 5 ? [0,1,15,300,15000][run.length] * (ends === 2 ? 6 : 1) : 0)
  }, 0)
}

export function computerMove(game, level='medium', seed) {
  if (game.done) return -1
  const side = sideOf(game), center = (side - 1) / 2
  // Reproduce the same tie breaks when the server replays a finished game.
  let state = parseInt(seed?.slice(0,8),16) ^ game.last
  const random = seed ? () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    return state / 4294967296
  } : Math.random
  if (level === 'hard') return hardMove(game.cells,random,game.block,side,Boolean(game.exact),game.renju ? 1 : -1)
  const options = []
  game.cells.forEach((cell,i) => {
    if (cell) return
    const attack = strength(game.cells,i,'O',game.block,side,exactFor(game,'O'))
    const defend = strength(game.cells,i,'X',game.block,side,exactFor(game,'X'))
    const distance = Math.hypot(i % side - center, Math.floor(i / side) - center)
    const score = attack * 1.2 + defend + random() - distance / 10
    options.push({i,attack,defend,score})
  })
  options.sort((a,b)=>b.score-a.score)
  const win = options.find(o=>o.attack >= 1e7)
  if (win) return win.i
  if (level === 'easy') return options[Math.floor(random()*Math.min(9,options.length))].i
  const block = options.find(o=>o.defend >= 1e7)
  if (block) return block.i
  return options[0].i
}

const swap = cells => cells.map(mark => mark === 'X' ? 'O' : mark === 'O' ? 'X' : '')
// hard.mjs luôn nghĩ cho quân O, nên đổi màu quân khi cần nghĩ cho X.
const seenBy = (game,mark) => mark === 'O' ? game.cells : swap(game.cells)

// Chỗ ngồi của quân X khi nhìn từ `mark` (hard.mjs: 0 là bên đang nghĩ); -1 là không chơi luật Renju.
const blackSeat = (game,mark) => !game.renju ? -1 : mark === 'X' ? 0 : 1

export const hint = game => game.done ? -1 : hardMove(seenBy(game,game.turn),()=>0,game.block,sideOf(game),Boolean(game.exact),blackSeat(game,game.turn))

// Nước quyết định của bên thua: từ sau nước đó, bên thắng luôn có chuỗi bốn quân ép thắng.
// `at` là số thứ tự nước đi (bắt đầu từ 1), `better` là nước nên đi thay, -1 nếu thế cờ đã thua sẵn.
export function losingMove(history) {
  const end = history.at(-1)
  if (!end.done || !end.line.length) return null
  const side = sideOf(end), winner = end.cells[end.last]
  let at = -1
  for (let n = history.length-2; n > 0 && forcedWin(seenBy(history[n],winner),end.block,side,Boolean(end.exact),blackSeat(end,winner)); n -= 2) at = n
  if (at < 0) return null
  const before = history[at-1], better = hint(before)
  const saved = place(before,better)
  const lost = better === history[at].last || !saved?.done && forcedWin(seenBy(saved,winner),end.block,side,Boolean(end.exact),blackSeat(end,winner))
  return {at, better:lost ? -1 : better}
}
