export const width = 15
export const emptyGame = () => ({
  cells: Array(width * width).fill(''), turn: 'X', last: -1, line: [], done: false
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
  return { indices, open: x >= 0 && x < width && y >= 0 && y < width && !cells[y*width+x] }
}

function lines(cells, index, mark) {
  return directions.map(([dx,dy]) => {
    const left = ray(cells,index,mark,-dx,-dy)
    const right = ray(cells,index,mark,dx,dy)
    return { run:[...left.indices.reverse(), index, ...right.indices], ends:Number(left.open)+Number(right.open) }
  })
}

export function place(game, index) {
  if (game.done || !Number.isInteger(index) || game.cells[index] !== '') return null
  const cells = [...game.cells]
  cells[index] = game.turn
  const line = lines(cells,index,game.turn).find(l => l.run.length >= 5)?.run || []
  return { cells, last:index, line, done:line.length > 0 || !cells.includes(''), turn:game.turn === 'X' ? 'O' : 'X' }
}

function strength(cells,i,mark) {
  return lines(cells,i,mark).reduce((total,{run,ends}) =>
    total + (run.length >= 5 ? 1e7 : ends ? [0,1,15,300,15000][run.length] * (ends === 2 ? 6 : 1) : 0), 0)
}

export function computerMove(game, level='medium', seed) {
  if (game.done) return -1
  // Reproduce the same tie breaks when the server replays a finished game.
  let state = parseInt(seed?.slice(0,8),16) ^ game.last
  const random = seed ? () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    return state / 4294967296
  } : Math.random
  const options = []
  game.cells.forEach((cell,i) => {
    if (cell) return
    const attack = strength(game.cells,i,'O')
    const defend = strength(game.cells,i,'X')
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
  if (level === 'medium') return options[0].i

  // Compare promising moves against the opponent's strongest reply.
  const candidates = options.slice(0,12)
  for (const move of candidates) {
    const cells = [...game.cells]
    cells[move.i] = 'O'
    let threat = 0, winningReplies = 0
    for (const {i} of options) {
      if (i === move.i) continue
      threat = Math.max(threat,strength(cells,i,'X'))
      if (strength(cells,i,'O') >= 1e7) winningReplies++
    }
    move.score += (winningReplies >= 2 ? 1e6 : winningReplies * 5000) - threat * 1.4
  }
  return candidates.sort((a,b)=>b.score-a.score)[0].i
}
