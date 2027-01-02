// Cờ thế: X đi trước, mỗi nước phải tạo bốn quân để ép O chặn, thắng trong tối đa 3 nước của X.
import {emptyGame, place} from './rules.mjs'

export const N = 15
export const MOVES = 3

const count = (cells,i,mark,dx,dy) => {
  let x = i%N+dx, y = Math.floor(i/N)+dy, n = 0
  while (x>=0 && x<N && y>=0 && y<N && cells[y*N+x]===mark) { n++; x+=dx; y+=dy }
  return n
}
export const makesFive = (cells,i,mark) => [[1,0],[0,1],[1,1],[1,-1]].some(([dx,dy]) => 1+count(cells,i,mark,dx,dy)+count(cells,i,mark,-dx,-dy)>=5)
// Các ô trống mà đặt vào là đủ 5.
export const threats = (cells,mark) => cells.flatMap((c,i) => !c && makesFive(cells,i,mark) ? [i] : [])

// Nước đầu thắng được trong `left` nước, hoặc -1.
export function solve(cells,left=MOVES) {
  const now = threats(cells,'X')
  if (now.length) return now[0]
  if (left<2) return -1
  const danger = threats(cells,'O')
  if (danger.length>1) return -1
  for (let i=0;i<cells.length;i++) {
    if (cells[i] || danger.length && i!==danger[0]) continue
    if (answer(cells,i,left)) return i
  }
  return -1
}

// X đi ở i: trả về null nếu không còn ép thắng được, không thì thế cờ sau khi O chặn.
export function answer(cells,i,left) {
  const next = [...cells]
  next[i] = 'X'
  const fours = threats(next,'X')
  if (!fours.length || threats(next,'O').length) return null
  next[fours[0]] = 'O'
  if (fours.length>1) return left>1 ? {cells:next,reply:fours[0]} : null
  return solve(next,left-1)>=0 ? {cells:next,reply:fours[0]} : null
}

export function toGame([xs,os]) {
  const cells = emptyGame(false,{size:N}).cells
  for (const i of xs) cells[i] = 'X'
  for (const i of os) cells[i] = 'O'
  return {...emptyGame(false,{size:N}), cells}
}
export {place}
