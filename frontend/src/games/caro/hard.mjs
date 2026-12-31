// Máy caro mức Khó: tìm chuỗi nước bốn ép thắng, rồi alpha-beta trên ít nước hứa hẹn nhất.
// Máy chủ đi lại cả ván để kiểm tra, nên giới hạn bằng số nút, không bằng thời gian.
import {forbidden} from './renju.mjs'

const WIN = 1e8
const worth = [0,1,12,110,900,0] // Giá trị một dải 5 ô theo số quân, khi chỉ một bên có quân.
const gain = [1,8,60,500,50000]  // Điểm xếp thứ tự khi thêm một quân vào dải đó.
const gridCache = new Map()

function tablesFor(width) {
  let cached = gridCache.get(width)
  if (cached) return cached
  const windows = [], through = Array.from({length:width*width},()=>[])
  const beside = Array.from({length:width*width},()=>[]) // Các dải nhận ô này làm ô chặn đầu.
  for (let y=0;y<width;y++) for (let x=0;x<width;x++) for (const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]) {
    const endX = x+dx*4, endY = y+dy*4
    if (endX<0 || endX>=width || endY>=width) continue
    const cells = Array.from({length:5},(_,n)=>(y+dy*n)*width+x+dx*n)
    for (const cell of cells) through[cell].push(windows.length)
    for (const step of [-1,5]) {
      const cx = x+dx*step, cy = y+dy*step
      if (cx>=0 && cx<width && cy>=0 && cy<width) beside[cy*width+cx].push(windows.length)
    }
    windows.push(cells)
  }
  cached = { windows, through, beside }
  gridCache.set(width, cached)
  return cached
}

// Bên 0 là máy (O), bên 1 là người (X). `block` là luật chặn hai đầu, `exact` là đúng 5 quân.
// `black` là bên chịu luật cấm Renju, -1 nếu không dùng.
export const hardMove = (marks, random, block, width = Math.round(Math.sqrt(marks.length)), exact = false, black = -1) => think(marks,random,block,width,exact,black)
// Bên O đang tới lượt có chuỗi bốn quân ép thắng không.
export const forcedWin = (marks, block, width = Math.round(Math.sqrt(marks.length)), exact = false, black = -1) => think(marks,null,block,width,exact,black)

function think(marks, random, shutRule, width, exactRule, black) {
  const { windows, through, beside } = tablesFor(width)
  const board = Int8Array.from(marks,mark=>mark==='O' ? 0 : mark==='X' ? 1 : -1)
  const counts = [new Int8Array(windows.length),new Int8Array(windows.length)]
  const ends = [new Int8Array(windows.length),new Int8Array(windows.length)]
  // Dải này còn thành 5 thắng được cho `side` không.
  const alive = (w,side) => !counts[1-side][w] && !(shutRule && ends[1-side][w]===2) && !((exactRule || side===black) && ends[side][w]>0)
  const banned = (cell,side) => side===black && forbidden(board,cell,width,side,-1)
  const total = [0,0], fours = [0,0]
  let budget = 0

  function tally(w,sign) {
    for (let side=0;side<2;side++) if (alive(w,side)) {
      total[side] += sign*worth[counts[side][w]]
      if (counts[side][w]===4) fours[side] += sign
    }
  }
  function change(cell,side,step) {
    board[cell] = step>0 ? side : -1
    for (const w of through[cell]) {
      tally(w,-1)
      counts[side][w] += step
      tally(w,1)
    }
    if (shutRule || exactRule || black>=0) for (const w of beside[cell]) {
      tally(w,-1)
      ends[side][w] += step
      tally(w,1)
    }
  }
  const put = (cell,side) => change(cell,side,1), undo = (cell,side) => change(cell,side,-1)

  // Các ô hoàn thành 5 quân ngay lập tức; chỉ cần biết tối đa hai ô.
  function fives(side) {
    const found = []
    if (!fours[side]) return found
    for (let w=0;w<windows.length && found.length<2;w++) if (counts[side][w]===4 && alive(w,side)) {
      const cell = windows[w].find(c=>board[c]<0)
      if (!found.includes(cell)) found.push(cell)
    }
    return found
  }

  // Liên tục tạo bốn quân để ép đối thủ chặn, tới khi có hai chỗ thắng. Trả về nước đầu hoặc -1.
  function force(side,depth) {
    const now = fives(side)
    if (now.length) return now[0]
    if (!depth || budget<=0) return -1
    const danger = fives(1-side)
    if (danger.length>1) return -1
    const tried = new Set()
    for (let w=0;w<windows.length;w++) if (counts[side][w]===3 && alive(w,side))
      for (const cell of windows[w]) if (board[cell]<0 && (!danger.length || cell===danger[0])) tried.add(cell)
    for (const cell of tried) {
      if (--budget<0) return -1
      if (banned(cell,side)) continue
      put(cell,side)
      const next = fives(side)
      let won = next.length>1
      if (next.length===1 && banned(next[0],1-side)) won = true // Đối thủ không được chặn vào ô cấm.
      else if (next.length===1) {
        put(next[0],1-side)
        won = force(side,depth-1)>=0
        undo(next[0],1-side)
      }
      undo(cell,side)
      if (won) return cell
    }
    return -1
  }

  function moves(side,limit) {
    const list = []
    for (let cell=0;cell<board.length;cell++) if (board[cell]<0) {
      let score = 0
      for (const w of through[cell]) {
        const own = counts[side][w], other = counts[1-side][w]
        if (alive(w,side)) score += gain[own]*5
        if (other && alive(w,1-side)) score += gain[other]*4
      }
      list.push({cell,score})
    }
    return list.sort((a,b)=>b.score-a.score || a.cell-b.cell).slice(0,limit)
  }

  function search(side,depth,alpha,beta) {
    if (fours[side]) return WIN+depth
    const danger = fives(1-side)
    if (danger.length>1) return -WIN-depth
    if (depth<=0 && !danger.length) return total[side]*3-total[1-side]*2
    const options = danger.length ? [{cell:danger[0]}] : moves(side,9)
    if (!options.length) return 0
    let best = -Infinity
    for (const {cell} of options) {
      put(cell,side)
      // Nước chặn bắt buộc không tính vào độ sâu, nhưng có đáy để luôn dừng.
      const score = -search(1-side,danger.length && depth>-4 ? depth-.5 : depth-1,-beta,-alpha)
      undo(cell,side)
      if (score>best) best = score
      if (best>alpha) alpha = best
      if (alpha>=beta) break
    }
    return best
  }

  marks.forEach((mark,cell)=>{ if (mark) { board[cell] = -1; put(cell,mark==='O' ? 0 : 1) } })
  if (!random) { budget = 1500; return force(0,10)>=0 }
  const win = fives(0)
  if (win.length) return win[0]
  const block = fives(1)
  budget = 3000
  const forced = force(0,10)
  if (forced>=0) return forced
  const legal = block.find(cell=>!banned(cell,0))
  if (legal!==undefined) return legal

  let options = moves(0,14)
  if (black===0) {
    options = options.filter(o=>!banned(o.cell,0))
    if (!options.length) options = moves(0,board.length).filter(o=>!banned(o.cell,0)).slice(0,14)
  }
  let best = options[0].cell, top = -Infinity
  for (const {cell} of options) {
    const luck = Math.floor(random()*12) // Đổi nước giữa các lựa chọn gần ngang nhau.
    put(cell,0)
    let score = luck-search(1,3,-Infinity,luck-top)
    // Chỉ kiểm tra chuỗi ép thắng của người chơi với nước sắp được chọn.
    if (score>top && score>-WIN/2) {
      budget = 600
      if (!fours[0] && force(1,8)>=0) score = -WIN/2
    }
    undo(cell,0)
    if (score>top) { top = score; best = cell }
  }
  return best
}
