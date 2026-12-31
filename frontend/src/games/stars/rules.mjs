export const directions = ['left','up','down','right']

// seconds: chơi đến hết giờ. limit: phải đạt đích trong số lượt cho trước.
export const modes = [
  {id:'std',name:'Cổ điển 4×4',note:'Bàn 4×4 chuẩn, đích 2048',cols:4,rows:4,goal:2048},
  {id:'classic',name:'4×5 Mở rộng',note:'Bàn 4×5, đích 2048',cols:4,rows:5,goal:2048},
  {id:'big',name:'Bàn 5×5',note:'Rộng hơn, đích 4096',cols:5,rows:5,goal:4096},
  {id:'time',name:'3 phút',note:'Ghi điểm, đạt 512 là thắng',cols:4,rows:5,goal:512,seconds:180},
  {id:'moves',name:'Đếm lượt',note:'Đạt đích khi còn lượt',cols:4,rows:5}
]
export const targets = [{goal:128,limit:95},{goal:256,limit:190},{goal:512,limit:370}]
export const modeOf = id=>modes.find(m=>m.id===id) || modes[1]

export function validSave(game,id='classic'){
  const mode = modeOf(id)
  const nonnegative = n=>Number.isSafeInteger(n) && n>=0
  function validTurn(g){
    return Array.isArray(g?.cells) && g.cells.length===mode.cols*mode.rows && g.cells.some(Boolean) &&
      g.cells.every(n=>n===0 || (nonnegative(n) && n>=2 && Number.isInteger(Math.log2(n)))) &&
      [g.score,g.best,g.moves,g.stars].every(nonnegative) && g.stars<=3 &&
      (g.flash===undefined || Array.isArray(g.flash))
  }
  if(mode.seconds && !nonnegative(game?.left)) return false
  if(mode.id==='moves' && !targets.some(t=>t.goal===game?.goal)) return false
  return validTurn(game) && (!game.previous || validTurn(game.previous))
}

// from[i]: ô xa nhất mà số ở ô i vừa trượt tới từ đó, dùng để vẽ chuyển động.
export function slide(board,dir,cols=4){
  const rows = board.length/cols
  const vertical = dir==='up'||dir==='down'
  const reverse = dir==='right'||dir==='down'
  const cells = Array(board.length).fill(0), merged = [], from = []
  let gain = 0
  for(let line=0;line<(vertical?cols:rows);line++){
    const indices = Array.from({length:vertical?rows:cols},(_,i)=>vertical?line+i*cols:line*cols+i)
    if(reverse) indices.reverse()
    const taken = indices.filter(i=>board[i]), values = taken.map(i=>board[i])
    for(let i=0,j=0;i<values.length;i++,j++){
      let value = values[i]
      if(value===values[i+1]){
        value *= 2
        gain += value
        merged.push(indices[j])
        i++
      }
      cells[indices[j]] = value
      from[indices[j]] = taken[i]
    }
  }
  return cells.some((v,i)=>board[i]!==v) ? {cells,gain,merged,from} : null
}

function spawn(cells){
  const empty = cells.flatMap((v,i)=>v?[]:[i])
  const index = empty[Math.floor(Math.random()*empty.length)]
  cells[index] = Math.random()<.9?2:4
  return index
}

export function start(best=0,id='classic',goal){
  const mode = modeOf(id), cells = Array(mode.cols*mode.rows).fill(0)
  spawn(cells)
  spawn(cells)
  return {cells,score:0,best,stars:0,moves:0,...mode.seconds && {left:mode.seconds*1000},...goal && {goal}}
}

// Có ô trống cạnh vùng có số, hoặc hai ô cùng giá trị kề nhau.
export function canMove(cells,cols){
  if(cells.includes(0)) return cells.some(Boolean)
  return cells.some((n,i)=>(i%cols!==0 && n===cells[i-1]) || n===cells[i+cols])
}

// null khi còn chơi được, ngược lại là 'won' hoặc 'over'.
export function outcome(game,id='classic'){
  const mode = modeOf(id), top = Math.max(...game.cells), goal = game.goal ?? mode.goal
  const stuck = game.stars<3 && !canMove(game.cells,mode.cols)
  if(mode.seconds) return game.left>0 && !stuck ? null : top>=goal ? 'won' : 'over'
  if(top>=goal && !game.continued) return 'won'
  const limit = mode.id==='moves' && targets.find(t=>t.goal===goal).limit
  return stuck || limit && game.moves>=limit ? 'over' : null
}

export function advance(state,dir,cols=4){
  const {previous,...last} = state
  if(dir==='undo') return previous ? {...previous,best:state.best} : state
  if(dir==='star'){
    if(state.stars<3) return state
    const cells = state.cells.slice()
    cells[cells.indexOf(Math.min(...cells.filter(Boolean)))] = 0
    return {...last,cells,stars:0,previous:last,flash:[]}
  }
  const result = slide(state.cells,dir,cols)
  if(!result) return state
  const {cells,gain,merged} = result
  const score = state.score+gain
  return {...last,cells,score,best:Math.max(state.best,score),moves:state.moves+1,
    stars:Math.min(3,state.stars+Number(merged.length>=2)),
    previous:last,flash:[...merged,spawn(cells)]}
}
