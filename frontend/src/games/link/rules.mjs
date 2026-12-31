export const levels = [
  {id:'easy',name:'Dễ',long:6,short:6,seconds:120},
  {id:'normal',name:'Vừa',long:8,short:8,seconds:240},
  {id:'hard',name:'Khó',long:12,short:8,seconds:360}
]
// Qua màn. shift: hướng các hình dồn về sau mỗi cặp. locks, ice: số hình bị khóa và đóng băng.
export const stages = [
  [6,4,90],[6,6,120],[6,6,115,'down'],[8,6,170,'','4'],[8,6,165,'left'],
  [8,6,175,'','',6],[8,8,235,'down'],[8,8,230,'','8'],[8,8,225,'up'],[8,8,235,'right','',6],
  [10,8,290,'down','6'],[10,8,290,'','6',6],[10,8,275,'left','',8],[10,8,275,'split'],[10,8,285,'up','8',6],
  [12,8,345,'down'],[12,8,345,'left','10'],[12,8,350,'split','',10],[12,8,345,'right','10',8],[12,8,335,'split','12',10],
  [10,8,215,'','8',0,'ring'],[10,8,190,'','',8,'diamond'],[12,8,230,'','8',6,'cross'],[12,8,215,'','6',8,'bow'],[12,8,270,'','12',10,'ring']
].map(([long,short,seconds,shift='',locks=0,ice=0,shape='full'],i)=>({id:'man-'+(i+1),stage:i+1,name:'Màn '+(i+1),long,short,seconds,shift,locks:Number(locks),ice,shape}))
// Kiểu bàn: ô nào nằm ngoài hình thì để trống ngay từ đầu. u, v là khoảng cách tới tâm, từ 0 tới 1.
// Bàn có số hàng, số cột chẵn và hình đối xứng nên số ô luôn chia hết cho 4.
export const shapes = {
  full:['Chữ nhật','Kín cả bàn'],
  diamond:['Kim cương','Thu dần về bốn góc',(u,v)=>u+v<=1.15],
  ring:['Vòng khuyên','Trống ở giữa',(u,v)=>Math.max(u,v)>.55],
  cross:['Chữ thập','Khuyết bốn góc',(u,v)=>Math.min(u,v)<.4],
  bow:['Cái nơ','Thắt ở giữa',(u,v)=>v<=u+.1]
}
export function mask(shape,cols,rows){
  const inside = shapes[shape]?.[2]
  return Array.from({length:cols*rows},(_,i)=>!inside ||
    inside(Math.abs(i%cols*2+1-cols)/cols,Math.abs(Math.floor(i/cols)*2+1-rows)/rows))
}
// Mỗi kiểu bàn ở mỗi độ khó là một mức riêng, có kỷ lục riêng. Bàn ít hình hơn thì ít giờ hơn.
export const boards = Object.keys(shapes).flatMap(shape=>levels.map(l=>shape==='full'?{...l,shape}:{
  ...l,shape,id:l.id+'-'+shape,name:l.name+' · '+shapes[shape][0],
  seconds:Math.ceil(l.seconds*mask(shape,l.long,l.short).filter(Boolean).length/l.long/l.short/10)*10
}))
export const shifts = {down:'Dồn xuống',up:'Dồn lên',left:'Dồn trái',right:'Dồn phải',split:'Tách hai bên'}
export const rulesOf = l=>[l.stage&&l.shape!=='full'&&'Bàn '+shapes[l.shape][0].toLowerCase(),shifts[l.shift],l.locks>0&&l.locks+' hình khóa',l.ice>0&&l.ice+' hình băng'].filter(Boolean)

export const icons = [
  ['🍎','táo'],['🍌','chuối'],['🍇','nho'],['🍉','dưa hấu'],['🍍','dứa'],['🥕','cà rốt'],
  ['🌽','ngô'],['🍄','nấm'],['🍩','bánh vòng'],['🍦','kem'],['🐸','ếch'],['🐷','heo'],
  ['🐼','gấu trúc'],['🦊','cáo'],['🐙','bạch tuộc'],['🐢','rùa'],['🦋','bướm'],['🐥','gà con'],
  ['🚗','ô tô'],['🚀','tên lửa'],['⚽','bóng đá'],['🎈','bóng bay'],['🌻','hoa hướng dương'],['⭐','ngôi sao']
]
export const COMBO = 5000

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
  const free = i=>cells[i]!==null && board.marks?.[i]!=='lock'
  for(let a=0;a<cells.length;a++) if(free(a))
    for(let b=a+1;b<cells.length;b++)
      if(free(b) && accept(cells[a],cells[b]) && findPath(board,a,b)) return [a,b]
  return null
}
export const findPair = board=>pairs(board,(a,b)=>a===b)

// Giữ nguyên các chỗ trống và bảo đảm luôn có ít nhất một cặp nối được.
export function rearrange(board){
  const values = mix(board.cells.filter(v=>v!==null))
  const cells = board.cells.map(v=>v===null?null:values.pop())
  const next = {...board,cells}
  if(cells.some(v=>v!==null) && !findPair(next)){
    let near = pairs(next,()=>true)
    if(!near){ // Chỉ còn hình bị khóa vây kín: mở khóa hết để ván không bị kẹt.
      next.marks = board.marks.map(m=>m==='lock'?null:m)
      if(findPair(next)) return next
      near = pairs(next,()=>true)
    }
    const [a,b] = near
    const twin = cells.findIndex((v,i)=>i!==a && v===cells[a])
    ;[cells[b],cells[twin]] = [cells[twin],cells[b]]
  }
  return next
}

const around = (i,cols,size)=>[i-cols,i+cols,i%cols?i-1:-1,(i+1)%cols?i+1:-1].filter(j=>j>=0 && j<size)

// Dồn hình cùng dấu khóa, băng của nó về một phía. split: nửa trái dồn sang trái, nửa phải dồn sang phải.
export function slide(board,dir){
  if(!dir) return board
  const {cols,rows} = board
  const cells = Array(cols*rows).fill(null), marks = [...cells]
  const vertical = dir==='up' || dir==='down'
  const half = Math.floor(cols/2)
  const lines = vertical ? Array.from({length:cols},(_,x)=>Array.from({length:rows},(_,y)=>y*cols+x)) :
    Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>y*cols+x))
      .flatMap(line=>dir==='split'?[line.slice(0,half),line.slice(half).reverse()]:[line])
  for(const line of lines){
    if(dir==='down' || dir==='right') line.reverse()
    line.filter(i=>board.cells[i]!==null).forEach((from,n)=>{
      cells[line[n]] = board.cells[from]
      marks[line[n]] = board.marks?.[from] ?? null
    })
  }
  return {...board,cells,marks}
}

export function fresh(level,tall=false){
  const cols = tall?level.short:level.long, rows = tall?level.long:level.short
  const spots = mask(level.shape,cols,rows).flatMap((on,i)=>on?[i]:[]), size = spots.length
  const kinds = mix(icons.map((_,i)=>i)).slice(0,size/4)
  const marks = Array(cols*rows).fill(null), cells = [...marks]
  kinds.flatMap(k=>[k,k,k,k]).forEach((k,n)=>{cells[spots[n]]=k})
  mix(spots).slice(0,(level.locks||0)+(level.ice||0)).forEach((i,n)=>{marks[i]=n<(level.locks||0)?'lock':'ice'})
  return rearrange({
    marks,level,cols,rows,cells,
    status:'ready',left:level.seconds*1000,score:0,combo:0,comboLeft:0,
    hints:3,shuffles:3,selected:null,hint:null,trail:null,event:null,turn:0
  })
}

const live = g=>g.status==='ready' || g.status==='playing'

export function choose(game,i){
  if(!live(game) || game.cells[i]===null) return game
  if(game.marks?.[i]==='lock') return {...game,status:'playing',turn:game.turn+1,event:'locked'}
  const g = {...game,status:'playing',turn:game.turn+1,event:'select'}
  if(game.selected===i) return {...g,selected:null}
  if(game.selected===null) return {...g,selected:i}
  const a = game.selected
  // Chọn hình khác loại chỉ là đổi lựa chọn, không tính lỗi.
  if(game.cells[a]!==game.cells[i]) return {...g,selected:i}
  const path = findPath(game,a,i)
  if(!path) return {...g,selected:i,event:'blocked'}
  const cells = game.cells.slice(), marks = game.marks?.slice() ?? cells.map(()=>null)
  // Có hình đóng băng thì lần nối này chỉ làm tan băng.
  const thaw = marks[a]==='ice' || marks[i]==='ice'
  marks[a] = marks[i] = null
  if(!thaw){
    cells[a] = cells[i] = null
    for(const j of [a,i].flatMap(k=>around(k,game.cols,cells.length))) if(marks[j]==='lock') marks[j] = null
  }
  const combo = game.comboLeft>0 ? game.combo+1 : 1
  const next = {...g,...slide({...g,cells,marks},thaw?'':game.level.shift),selected:null,hint:null,combo,comboLeft:COMBO,event:thaw?'thaw':'match',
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
