import {hardMove,forcedWin} from './hard.mjs'

export const width = 15
// `block`: luật chặn hai đầu, đúng 5 quân mà bị đối thủ chặn cả hai đầu thì chưa thắng.
export const emptyGame = (block = false) => ({
  cells: Array(width * width).fill(''), turn: 'X', last: -1, line: [], done: false, block
})

const directions = [[1,0],[0,1],[1,1],[1,-1]]
function ray(cells, index, mark, dx, dy) {
  let x = index % width + dx, y = Math.floor(index / width) + dy
  const indices = []
  while (x >= 0 && x < width && y >= 0 && y < width && cells[y*width+x] === mark) {
    indices.push(y*width+x)
    x += dx
    y += dy
  }
  const next = x >= 0 && x < width && y >= 0 && y < width ? cells[y*width+x] : null
  return { indices, open: next === '', shut: !!next } // Mép bàn không tính là bị chặn.
}

function lines(cells, index, mark) {
  return directions.map(([dx,dy]) => {
    const left = ray(cells,index,mark,-dx,-dy)
    const right = ray(cells,index,mark,dx,dy)
    return { run:[...left.indices.reverse(), index, ...right.indices], ends:Number(left.open)+Number(right.open), shut:left.shut && right.shut }
  })
}

const five = ({run,shut},block) => run.length > 5 || run.length === 5 && !(block && shut)

export function place(game, index) {
  if (game.done || !Number.isInteger(index) || game.cells[index] !== '') return null
  const cells = [...game.cells]
  cells[index] = game.turn
  const line = lines(cells,index,game.turn).find(l => five(l,game.block))?.run || []
  return { cells, last:index, line, done:line.length > 0 || !cells.includes(''), turn:game.turn === 'X' ? 'O' : 'X', block:game.block }
}

function strength(cells,i,mark,block) {
  return lines(cells,i,mark).reduce((total,l) => {
    const {run,ends} = l
    return total + (five(l,block) ? 1e7 : ends && run.length < 5 ? [0,1,15,300,15000][run.length] * (ends === 2 ? 6 : 1) : 0)
  }, 0)
}

export function computerMove(game, level='medium', seed) {
  if (game.done) return -1
  // Reproduce the same tie breaks when the server replays a finished game.
  let state = parseInt(seed?.slice(0,8),16) ^ game.last
  const random = seed ? () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    return state / 4294967296
  } : Math.random
  if (level === 'hard') return hardMove(game.cells,random,game.block)
  const options = []
  game.cells.forEach((cell,i) => {
    if (cell) return
    const attack = strength(game.cells,i,'O',game.block)
    const defend = strength(game.cells,i,'X',game.block)
    const distance = Math.hypot(i % width - 7, Math.floor(i / width) - 7)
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

export const hint = game => game.done ? -1 : hardMove(seenBy(game,game.turn),()=>0,game.block)

// Nước quyết định của bên thua: từ sau nước đó, bên thắng luôn có chuỗi bốn quân ép thắng.
// `at` là số thứ tự nước đi (bắt đầu từ 1), `better` là nước nên đi thay, -1 nếu thế cờ đã thua sẵn.
export function losingMove(history) {
  const end = history.at(-1)
  if (!end.done || !end.line.length) return null
  const winner = end.cells[end.last]
  let at = -1
  for (let n = history.length-2; n > 0 && forcedWin(seenBy(history[n],winner),end.block); n -= 2) at = n
  if (at < 0) return null
  const before = history[at-1], better = hint(before)
  const saved = place(before,better)
  const lost = better === history[at].last || !saved?.done && forcedWin(seenBy(saved,winner),end.block)
  return {at, better:lost ? -1 : better}
}
