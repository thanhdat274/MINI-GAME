export const levels = [
  { name:'Dễ', cols:9, rows:9, mines:10 },
  { name:'Trung bình', cols:16, rows:16, mines:40 },
  { name:'Khó', cols:30, rows:16, mines:99 }
]

// Bàn tự chọn: giữ cỡ và số mìn trong khoảng chơi được. Bàn không cần đoán mà quá dày mìn thì xếp rất lâu.
export const limits = {cols:[6,30],rows:[6,24]}
export const mostMines = ({cols,rows},fair) => Math.floor(cols*rows*(fair?.22:.4))
export function custom({cols,rows,mines,hex},fair) {
  const fit=(v,a,b)=>Math.max(a,Math.min(b,Math.round(Number(v)||a)))
  const size={cols:fit(cols,...limits.cols),rows:fit(rows,...limits.rows)}
  return {name:'Tùy chỉnh',...size,mines:fit(mines,3,mostMines(size,fair)),...hex===true&&{hex:true}}
}

// fair: bàn luôn giải được bằng suy luận, không phải đoán.
export function fresh(level, fair=false) {
  const {cols,rows} = level
  return {level, fair, hints:0, status:'ready', cells:Array.from({length:cols*rows},()=>({count:0}))}
}

// Ô vuông có 8 ô kề, ô lục giác có 6. Bàn lục giác thì hàng lẻ lệch sang phải nửa ô.
export function around({cols,rows,hex}, i) {
  const x=i%cols, y=Math.floor(i/cols), result=[]
  if(hex) {
    for(const [dx,dy] of [[y%2-1,-1],[y%2,-1],[-1,0],[1,0],[y%2-1,1],[y%2,1]])
      if(x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows) result.push((y+dy)*cols+x+dx)
    return result
  }
  for(let r=Math.max(0,y-1);r<=Math.min(rows-1,y+1);r++)
    for(let c=Math.max(0,x-1);c<=Math.min(cols-1,x+1);c++)
      if(r*cols+c!==i) result.push(r*cols+c)
  return result
}

function plant(cells,level,first,random) {
  const safe=new Set([first,...around(level,first)])
  const pool=cells.map((_,i)=>i).filter(i=>!safe.has(i))
  for(let n=0;n<level.mines;n++) {
    const k=Math.floor(random()*pool.length)
    const index=pool[k]
    pool[k]=pool[pool.length-1]
    pool.pop()
    put(cells,level,index,1)
  }
}
function put(cells,level,index,step) {
  cells[index].mine=step>0
  for(const j of around(level,index)) cells[j].count+=step
}
function flood(cells,level,first) {
  const stack=[first]
  while(stack.length) {
    const j=stack.pop(), cell=cells[j]
    if(cell.open||cell.flag) continue
    cell.open=true
    if(!cell.count) stack.push(...around(level,j))
  }
}

// Suy luận chỉ từ các số đang mở. `known` là các ô đã chắc chắn có mìn.
// Trả về ô an toàn, ô có mìn và lý do, hoặc null nếu phải đoán.
export function deduce(cells,level,known=new Set()) {
  const rules=new Map()
  for(let i=0;i<cells.length;i++) {
    if(!cells[i].open||!cells[i].count) continue
    const near=around(level,i).filter(j=>!cells[j].open), hidden=near.filter(j=>!known.has(j))
    if(!hidden.length) continue
    const left=cells[i].count-(near.length-hidden.length)
    if(!left) return {safe:hidden,mines:[],why:'full',from:[i]}
    if(left===hidden.length) return {safe:[],mines:hidden,why:'all',from:[i]}
    rules.set(i,{hidden,left})
  }
  // So hai số gần nhau: phần mìn chênh lệch lấp đầy phần ô riêng của một bên thì bên kia an toàn.
  for(const [i,a] of rules) for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) {
    const x=i%level.cols+dx, b=x>=0&&x<level.cols&&rules.get(i+dy*level.cols+dx)
    if(!b||b===a) continue
    const mines=b.hidden.filter(j=>!a.hidden.includes(j))
    if(b.left-a.left!==mines.length) continue
    const safe=a.hidden.filter(j=>!b.hidden.includes(j))
    if(safe.length||mines.length) return {safe,mines,why:'pair',from:[i,i+dy*level.cols+dx]}
  }
  const rest=cells.map((_,i)=>i).filter(i=>!cells[i].open&&!known.has(i))
  if(rest.length&&known.size===level.mines) return {safe:rest,mines:[],why:'count',from:[]}
  return null
}

// Giải thử cả bàn. Chỗ nào kẹt thì dời bớt mìn ở đó ra xa rồi giải lại.
function untangle(cells,level,first,random) {
  for(let turn=0;turn<400;turn++) {
    const board=cells.map(c=>({...c,open:false,flag:false})), known=new Set()
    flood(board,level,first)
    for(let step; (step=deduce(board,level,known));) {
      step.mines.forEach(i=>known.add(i))
      step.safe.forEach(i=>flood(board,level,i))
    }
    const hidden=board.map((_,i)=>i).filter(i=>!board[i].open&&!known.has(i))
    if(!hidden.length) return true
    const edge=i=>around(level,i).some(j=>board[j].open)
    const pick=list=>list[Math.floor(random()*list.length)]
    const mines=hidden.filter(i=>board[i].mine), clear=hidden.filter(i=>!board[i].mine)
    const from=pick(mines.filter(edge).length?mines.filter(edge):mines)
    const near=new Set([first,...around(level,first)])
    const far=clear.filter(i=>!edge(i))
    const to=pick(far.length?far:board.map((_,i)=>i).filter(i=>!board[i].mine&&!near.has(i)))
    if(from===undefined||to===undefined) return false
    put(cells,level,from,-1)
    put(cells,level,to,1)
  }
  return false
}
function deal(cells,level,first,fair,random) {
  for(let turn=0;turn<20;turn++) {
    for(const c of cells) { c.count=0; c.mine=false }
    plant(cells,level,first,random)
    if(!fair||untangle(cells,level,first,random)) return
  }
}

// Gợi ý một ô chắc chắn an toàn kèm lý do. Không dựa vào vị trí mìn thật.
export function hint(game) {
  const {level,cells}=game, known=new Set()
  if(game.status!=='playing') return null
  for(let step; (step=deduce(cells,level,known));) {
    const wrong=step.safe.find(i=>cells[i].flag)
    if(step.safe.length) return {...step,cell:wrong??step.safe[0],flagged:wrong!==undefined}
    step.mines.forEach(i=>known.add(i))
  }
  return null
}

export function move(game,i,flag=false,now=Date.now(),random=Math.random,allowQuestion=false) {
  const {level,status}=game
  const target=game.cells[i]
  if(status==='won'||status==='lost'||(!flag&&target.flag)) return game
  if(target.open) return flag?game:chord(game,i,now)
  const cells=game.cells.map(c=>({...c}))
  if(flag) {
    if(allowQuestion) {
      if(!target.flag&&!target.question) { cells[i].flag=true; cells[i].question=false }
      else if(target.flag) { cells[i].flag=false; cells[i].question=true }
      else { cells[i].flag=false; cells[i].question=false }
    } else {
      cells[i].flag=!target.flag
      cells[i].question=false
    }
    return {...game,cells}
  }
  cells[i].question=false
  if(status==='ready') deal(cells,level,i,game.fair,random)
  const next={...game,cells,start:game.start??now,status:'playing'}
  return reveal(next,[i],now)
}

// Bấm vào số đã đủ cờ quanh nó: mở nhanh các ô còn lại.
function chord(game,i,now) {
  const {cells,level}=game, near=around(level,i).filter(j=>!cells[j].open), rest=near.filter(j=>!cells[j].flag)
  if(!cells[i].count||!rest.length||near.length-rest.length!==cells[i].count) return game
  return reveal({...game,cells:cells.map(c=>({...c}))},rest,now)
}

function reveal(next,list,now) {
  const {cells,level}=next, hits=list.filter(i=>cells[i].mine)
  if(hits.length) {
    for(const i of hits) cells[i].hit=true
    return {...next,status:'lost',end:now}
  }
  for(const i of list) flood(cells,level,i)
  if(cells.every(c=>c.mine||c.open)) {
    for(const c of cells) if(c.mine) c.flag=true
    return {...next,status:'won',end:now}
  }
  return next
}
