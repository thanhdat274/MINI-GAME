export const levels = [
  {id:'easy',name:'Dễ',long:6,short:6,seconds:120},
  {id:'normal',name:'Vừa',long:8,short:8,seconds:240},
  {id:'hard',name:'Khó',long:12,short:8,seconds:360}
]
export const icons = [
  ['🍎','táo'],['🍌','chuối'],['🍇','nho'],['🍉','dưa hấu'],['🍍','dứa'],['🥕','cà rốt'],
  ['🌽','ngô'],['🍄','nấm'],['🍩','bánh vòng'],['🍦','kem'],['🐸','ếch'],['🐷','heo'],
  ['🐼','gấu trúc'],['🦊','cáo'],['🐙','bạch tuộc'],['🐢','rùa'],['🦋','bướm'],['🐥','gà con'],
  ['🚗','ô tô'],['🚀','tên lửa'],['⚽','bóng đá'],['🎈','bóng bay'],['🌻','hoa hướng dương'],['⭐','ngôi sao']
]
const COMBO = 5000

function mix(items){
  const list = [...items]
  for(let i=list.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1))
    ;[list[i],list[j]] = [list[j],list[i]]
  }
  return list
}

// Tìm theo từng đoạn thẳng nên đường đầu tiên chạm đích luôn ít lần rẽ nhất.
// Tọa độ trả về tính cả viền trống: ô đầu tiên của bàn là [1,1].
export function findPath({cells,cols,rows},from,to){
  if(from===to) return null
  const w = cols+2, h = rows+2
  const pad = i=>(Math.floor(i/cols)+1)*w+i%cols+1
  const start = pad(from), goal = pad(to)
  const empty = (x,y)=>x===0 || y===0 || x===w-1 || y===h-1 || cells[(y-1)*cols+x-1]===null
  const parent = new Map([[start,null]])
  let points = [start]
  for(let segment=0;segment<3;segment++){
    const next = []
    for(const p of points) for(const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1]]){
      let x = p%w+dx, y = Math.floor(p/w)+dy
      for(;x>=0 && y>=0 && x<w && y<h;x+=dx,y+=dy){
        const q = y*w+x
        if(q===goal){
          const path = [[x,y]]
          for(let i=p;i!==null;i=parent.get(i)) path.unshift([i%w,Math.floor(i/w)])
          return path
        }
        if(!empty(x,y)) break
        if(!parent.has(q)){
          parent.set(q,p)
          next.push(q)
        }
      }
    }
    points = next
  }
  return null
}

function pairs(board,accept){
  const {cells} = board
  for(let a=0;a<cells.length;a++) if(cells[a]!==null)
    for(let b=a+1;b<cells.length;b++)
      if(cells[b]!==null && accept(cells[a],cells[b]) && findPath(board,a,b)) return [a,b]
  return null
}
export const findPair = board=>pairs(board,(a,b)=>a===b)

// Giữ nguyên các chỗ trống và bảo đảm luôn có ít nhất một cặp nối được.
export function rearrange(board){
  const values = mix(board.cells.filter(v=>v!==null))
  const cells = board.cells.map(v=>v===null?null:values.pop())
  const next = {...board,cells}
  if(cells.some(v=>v!==null) && !findPair(next)){
    const [a,b] = pairs(next,()=>true)
    const twin = cells.findIndex((v,i)=>i!==a && v===cells[a])
    ;[cells[b],cells[twin]] = [cells[twin],cells[b]]
  }
  return next
}

export function fresh(level,tall=false){
  const size = level.long*level.short
  const kinds = mix(icons.map((_,i)=>i)).slice(0,size/4)
  return rearrange({
    level,cols:tall?level.short:level.long,rows:tall?level.long:level.short,
    cells:kinds.flatMap(k=>[k,k,k,k]),
    status:'ready',left:level.seconds*1000,score:0,combo:0,comboLeft:0,
    hints:3,shuffles:3,selected:null,hint:null,trail:null,event:null,turn:0
  })
}

const live = g=>g.status==='ready' || g.status==='playing'

export function choose(game,i){
  if(!live(game) || game.cells[i]===null) return game
  const g = {...game,status:'playing',turn:game.turn+1,event:'select'}
  if(game.selected===i) return {...g,selected:null}
  if(game.selected===null) return {...g,selected:i}
  const a = game.selected
  // Chọn hình khác loại chỉ là đổi lựa chọn, không tính lỗi.
  if(game.cells[a]!==game.cells[i]) return {...g,selected:i}
  const path = findPath(game,a,i)
  if(!path) return {...g,selected:i,event:'blocked'}
  const cells = game.cells.slice()
  cells[a] = cells[i] = null
  const combo = game.comboLeft>0 ? game.combo+1 : 1
  const next = {...g,cells,selected:null,hint:null,combo,comboLeft:COMBO,event:'match',
    score:game.score+10*Math.min(5,combo),trail:{path,ends:[a,i],kind:game.cells[i],id:g.turn}}
  if(cells.every(v=>v===null))
    return {...next,status:'won',event:'won',score:next.score+5*Math.ceil(game.left/1000)}
  return findPair(next) ? next : {...rearrange(next),event:'stuck'}
}

export function takeHint(game){
  if(!live(game) || !game.hints || game.hint) return game
  return {...game,status:'playing',hints:game.hints-1,hint:findPair(game),selected:null,event:'hint',turn:game.turn+1}
}

export function takeShuffle(game){
  if(!live(game) || !game.shuffles) return game
  return {...rearrange(game),status:'playing',shuffles:game.shuffles-1,selected:null,hint:null,event:'shuffle',turn:game.turn+1}
}

export function tick(game,ms){
  if(game.status!=='playing') return game
  const left = Math.max(0,game.left-ms)
  const next = {...game,left,comboLeft:Math.max(0,game.comboLeft-ms)}
  return left ? next : {...next,status:'lost',event:'lost',selected:null,hint:null,turn:game.turn+1}
}

export function pause(game){
  if(game.status==='playing') return {...game,status:'paused'}
  return game.status==='paused' ? {...game,status:'playing'} : game
}
