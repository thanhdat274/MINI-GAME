export const directions = ['left','up','down','right']

export function validSave(game){
  const nonnegative = n=>Number.isSafeInteger(n) && n>=0
  function validTurn(g){
    return Array.isArray(g?.cells) && g.cells.length===20 && g.cells.some(Boolean) &&
      g.cells.every(n=>n===0 || (nonnegative(n) && n>=2 && Number.isInteger(Math.log2(n)))) &&
      [g.score,g.best,g.moves,g.stars].every(nonnegative) && g.stars<=3 &&
      (g.flash===undefined || Array.isArray(g.flash))
  }
  return validTurn(game) && (!game.previous || validTurn(game.previous))
}

export function slide(board,dir){
  const vertical = dir==='up'||dir==='down'
  const reverse = dir==='right'||dir==='down'
  const cells = Array(20).fill(0), merged = []
  let gain = 0
  for(let line=0;line<(vertical?4:5);line++){
    const indices = Array.from({length:vertical?5:4},(_,i)=>vertical?line+i*4:line*4+i)
    if(reverse) indices.reverse()
    const values = indices.map(i=>board[i]).filter(Boolean)
    for(let i=0,j=0;i<values.length;i++,j++){
      let value = values[i]
      if(value===values[i+1]){
        value *= 2
        gain += value
        merged.push(indices[j])
        i++
      }
      cells[indices[j]] = value
    }
  }
  return cells.some((v,i)=>board[i]!==v) ? {cells,gain,merged} : null
}

function spawn(cells){
  const empty = cells.flatMap((v,i)=>v?[]:[i])
  const index = empty[Math.floor(Math.random()*empty.length)]
  cells[index] = Math.random()<.9?2:4
  return index
}

export function start(best=0){
  const cells = Array(20).fill(0)
  spawn(cells)
  spawn(cells)
  return {cells,score:0,best,stars:0,moves:0}
}

export function advance(state,dir){
  const {previous,...last} = state
  if(dir==='undo') return previous ? {...previous,best:state.best} : state
  if(dir==='star'){
    if(state.stars<3) return state
    const cells = state.cells.slice()
    cells[cells.indexOf(Math.min(...cells.filter(Boolean)))] = 0
    return {...last,cells,stars:0,previous:last,flash:[]}
  }
  const result = slide(state.cells,dir)
  if(!result) return state
  const {cells,gain,merged} = result
  const score = state.score+gain
  return {...last,cells,score,best:Math.max(state.best,score),moves:state.moves+1,
    stars:Math.min(3,state.stars+Number(merged.length>=2)),
    previous:last,flash:[...merged,spawn(cells)]}
}
