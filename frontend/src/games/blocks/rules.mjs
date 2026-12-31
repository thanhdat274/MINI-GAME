export const modes={
 classic:['Cổ điển','Bảng 10×20 · 7 khối chuẩn'],
 sprint:['Sprint 40','Xóa 40 hàng nhanh nhất'],
 twist:['Biến tấu','Bảng 9×16 · Khối lạ, có vật phẩm'],
 free:['Tự do','Kéo thả 3 khối · Bảng 8×8'],
 rush:['Siêu tốc','Ghi điểm trong 120 giây'],
 quest:['Vượt ải','Chinh phục 8 thử thách'],
 duo:['Đối kháng 1v1','Hai người chung máy'],
 online:['Online','Mời bạn qua mã phòng'],
 bot:['Đấu máy','Ba mức độ khó']
}
export const shapes=['111','11/11','111/010','10/10/11','011/110','11/10','1111','101/111','11/01/01','1','111/111','1/1/1/1','111/100/100',
 '0000/1111/0000/0000','11/11','010/111/000','011/110/000','110/011/000','100/111/000','001/111/000'].map(s=>s.split('/').map(row=>[...row].map(Number)))
// Bộ chuẩn I O T S Z J L nằm từ vị trí 13, khối bàn Tự do và Biến tấu nằm trước đó.
const first=13,line=13
export const junk=21
export const level=b=>1+Math.floor(b.lines/10)
// Bảng đẩy tường SRS khi xoay theo chiều kim đồng hồ, y dương là hướng xuống.
const kicks=[[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],[[0,0],[1,0],[1,1],[0,-2],[1,-2]],[[0,0],[1,0],[1,-1],[0,2],[1,2]],[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]]]
const long=[[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],[[0,0],[-1,0],[2,0],[-1,-2],[2,1]],[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],[[0,0],[1,0],[-2,0],[1,2],[-2,-1]]]
export const rotate=m=>m[0].map((_,i)=>m.map(r=>r[i]).reverse())
export const rotateCCW=m=>m[0].map((_,i)=>m.map(r=>r[r.length-1-i]))
export const quests=[['lines',2],['score',650],['multi',1],['lines',6],['score',1800],['multi',2],['lines',12],['score',3500]]
export const labels={lines:'Hàng',score:'Điểm',multi:'Lần xóa nhiều hàng'}
export const commands=['left','right','turn','down','drop','hold']
const row=w=>Array(w).fill(0)
function rand(b,n){
 b.seed=(Math.imul(1664525,b.seed)+1013904223)>>>0
 return Math.floor(b.seed/4294967296*n)
}
export function cells(m,fn){
 m.forEach((r,y)=>r.forEach((v,x)=>{if(v)fn(x,y)}))
}
export function fits(b,m,x,y){
 return Number.isInteger(x)&&Number.isInteger(y)&&m.every((r,j)=>r.every((v,i)=>!v||b.grid[y+j]?.[x+i]===0))
}
function spawn(b,k){
 b.k=k;b.m=shapes[k];b.x=Math.floor((b.grid[0].length-b.m[0].length)/2);b.y=b.std&&k===line?-1:0;b.elapsed=0
 b.turns=0;b.rest=0;b.moves=0
 if(!fits(b,b.m,b.x,b.y))b.end=true
}
function refill(b){b.tray=Array.from({length:3},()=>rand(b,first))}
function fill(b){
 while(b.queue.length<7){
  const bag=[0,1,2,3,4,5,6]
  while(bag.length)b.queue.push(first+bag.splice(rand(b,bag.length),1)[0])
 }
 b.next=b.queue[0]
}
function pull(b){
 if(!b.std){const k=b.next;b.next=rand(b,9);return k}
 const k=b.queue.shift()
 fill(b)
 return k
}
function board(free,seed,std){
 const b={seed,grid:Array.from({length:free?8:std?20:16},()=>row(free?8:std?10:9)),lines:0,score:0,multi:0,combo:0,b2b:false,hold:null,used:false,items:{hammer:1,bomb:1,swap:1},end:false,flash:0}
 if(std){b.std=true;b.items={};b.queue=[];fill(b);spawn(b,pull(b))}
 else if(free)refill(b)
 else{spawn(b,rand(b,9));b.next=rand(b,9)}
 return b
}
export function create(mode,level=1,std=['classic','sprint','online'].includes(mode)){
 const seed=Math.floor(Math.random()*2**32)
 const boards=[board(mode==='free',seed,std)]
 if(['bot','duo','online'].includes(mode))boards.push(board(false,seed,std))
 return {mode,boards,level,time:0,botTime:0,end:false,winner:null}
}
export function landing(b,m=b.m,x=b.x,y=b.y){
 while(fits(b,m,x,y+1))y++
 return y
}
function award(b,n){
 b.combo=n?b.combo+1:0
 b.lines+=n
 if(n>1)b.multi++
 if(n){
  const isB2B=b.std&&n===4&&b.b2b
  const base=b.std?([0,100,300,500,800][n]*(isB2B?1.5:1)+50*(b.combo-1))*level({lines:b.lines-n}):100*n*n+50*(b.combo-1)
  b.score+=Math.round(base)
  if(b.std)b.b2b=n===4
  b.flash=.48
 }
}
export function finish(g){
 if(g.end)return
 const [a,b]=g.boards
 if(g.mode==='sprint'&&a.lines>=40){g.end=true;g.winner=0;return}
 if(g.mode==='quest'){
  const [key,goal]=quests[g.level-1]
  if(a[key]>=goal){g.end=true;g.winner=0;return}
 }
 if(a.end||b?.end||g.mode==='rush'&&g.time>=120){
  g.end=true
  if(b)g.winner=a.end===b.end?null:a.end?1:0
 }
}
function lock(g,i){
 const b=g.boards[i],other=g.boards[1-i]
 cells(b.m,(x,y)=>b.grid[b.y+y][b.x+x]=b.k+1)
 if(!b.std)b.score+=10
 const wide=b.grid[0].length,high=b.grid.length
 const removed=b.grid.flatMap((r,j)=>r.every(Boolean)?[j]:[])
 if(removed.length)b.burst={rows:removed,cols:[]}
 b.grid=b.grid.filter(r=>!r.every(Boolean))
 const n=high-b.grid.length
 while(b.grid.length<high)b.grid.unshift(row(wide))
 award(b,n)
 if(other&&n>=2){
  const hole=rand(other,wide)
  for(let j=b.std&&n===4?0:1;j<n;j++){
   if(other.grid.shift().some(Boolean))other.end=true
   const dirt=row(wide).fill(junk);dirt[hole]=0;other.grid.push(dirt)
   if(!fits(other,other.m,other.x,other.y)){
    other.y--
    if(!fits(other,other.m,other.x,other.y))other.end=true
   }
  }
 }
 spawn(b,pull(b));b.used=false
 finish(g)
}
// Mỗi lần dịch hoặc xoay khi khối đã chạm đáy được thêm thời gian, tối đa 15 lần.
function settle(b){
 if(b.std&&b.rest&&b.moves<15){b.rest=0;b.moves++}
}
export function action(g,i,key){
 if(g.end||g.mode==='free')return
 const b=g.boards[i]
 if(key==='drop'){
  const y=landing(b)
  if(b.std)b.score+=2*(y-b.y)
  b.y=y;lock(g,i)
 }
 if(key==='down'){
  if(fits(b,b.m,b.x,b.y+1)){
   b.y++;b.elapsed=0
   if(b.std){b.score++;b.rest=0}
  }else if(!b.std)lock(g,i)
 }
 if(key==='left'||key==='right'){
  const x=b.x+(key==='left'?-1:1)
  if(fits(b,b.m,x,b.y)){b.x=x;settle(b)}
 }
 if(key==='turn'||key==='turnCCW'){
  const ccw=key==='turnCCW',m=ccw?rotateCCW(b.m):rotate(b.m)
  if(b.std){
   const prev=(b.turns+3)%4,table=(b.k===line?long:kicks)[ccw?prev:b.turns]
   for(const [kx,ky] of table){
    const dx=ccw?-kx:kx,dy=ccw?-ky:ky
    if(fits(b,m,b.x+dx,b.y+dy)){
     b.m=m;b.x+=dx;b.y+=dy;b.turns=ccw?prev:(b.turns+1)%4;settle(b);break
    }
   }
  }else for(const d of [0,-1,1,-2,2,-3,3])if(fits(b,m,b.x+d,b.y)){b.m=m;b.x+=d;break}
 }
 if(key==='hold'&&!b.used){
  const k=b.hold;b.hold=b.k;b.used=true
  spawn(b,k??pull(b))
 }
 finish(g)
}
function possible(b){
 return b.tray.some(k=>k!==null&&b.grid.some((r,y)=>r.some((_,x)=>fits(b,shapes[k],x,y))))
}
export function place(g,index,x,y){
 const b=g.boards[0],k=b.tray?.[index],m=shapes[k]
 if(g.end||!m||!fits(b,m,x,y))return false
 cells(m,(i,j)=>{b.grid[y+j][x+i]=k+1;b.score+=5})
 b.tray[index]=null
 const rows=b.grid.map(r=>r.every(Boolean)),cols=row(8).map((_,i)=>b.grid.every(r=>r[i]))
 const indices=list=>list.flatMap((v,j)=>v?[j]:[])
 if(rows.some(Boolean)||cols.some(Boolean))b.burst={rows:indices(rows),cols:indices(cols)}
 b.grid.forEach((r,j)=>r.forEach((_,i)=>{if(rows[j]||cols[i])r[i]=0}))
 award(b,rows.filter(Boolean).length+cols.filter(Boolean).length)
 if(b.tray.every(k=>k===null))refill(b)
 if(!possible(b))b.end=true
 finish(g)
 return true
}
export function tool(g,key,x,y){
 const b=g.boards[0]
 if(g.end||g.boards.length>1||!Object.hasOwn(b.items,key)||!b.items[key])return false
 if(key==='swap'){
  if(b.tray)refill(b)
  else b.next=(b.next+1+rand(b,8))%9
 }else{
  if(!b.grid[y]?.[x])return false
  const d=key==='bomb'?1:0
  b.grid.forEach((r,j)=>r.forEach((_,i)=>{if(Math.abs(x-i)<=d&&Math.abs(y-j)<=d)r[i]=0}))
 }
 b.items[key]--
 if(b.tray&&!possible(b))b.end=true
 finish(g)
 return true
}
function bot(g){
 const b=g.boards[1]
 let best=-Infinity,choice,m=b.m
 const w=b.grid[0].length,tall=b.grid.length
 for(let t=0;t<4;t++,m=rotate(m)){
  for(let x=-2;x<w;x++){
   const top=Math.max(0,b.y)
   if(!fits(b,m,x,top))continue
   const y=landing(b,m,x,top),grid=b.grid.map(r=>r.slice())
   cells(m,(i,j)=>grid[y+j][x+i]=1)
   let cost=0,prev=0
   for(let i=0;i<w;i++){
    const top=grid.findIndex(r=>r[i])
    const h=top<0?0:tall-top
    cost+=h+(i?Math.abs(h-prev)*.6:0)
    if(h)cost+=grid.slice(top).filter(r=>!r[i]).length*5
    prev=h
   }
   const value=grid.filter(r=>r.every(Boolean)).length*12-cost+Math.random()*[0,25,7,1][g.level]
   if(value>best){choice={m,x,y};best=value}
  }
 }
 if(choice){if(b.std)b.score+=2*Math.max(0,choice.y-b.y);Object.assign(b,choice);lock(g,1)}
 else{b.end=true;finish(g)}
}
export function advance(g,seconds){
 while(seconds>0&&!g.end){
  const dt=Math.min(seconds,.05)
  seconds-=dt;g.time+=dt
  for(const [i,b] of g.boards.entries()){
   b.flash=Math.max(0,b.flash-dt)
   if(g.mode==='free'||g.end)continue
   if(i===1&&g.mode==='bot'){
    g.botTime+=dt
    if(g.botTime>=[0,3.8,2.4,1.35][g.level]){g.botTime=0;bot(g)}
    continue
   }
   b.elapsed+=dt
   if(b.std){
    const n=level(b)+(g.mode==='rush'?4:0),pause=Math.max(.05,(.8-.007*(n-1))**(n-1))
    if(fits(b,b.m,b.x,b.y+1)){
     if(b.elapsed>=pause){b.elapsed-=pause;b.y++;b.rest=0}
    }else{
     b.elapsed=0;b.rest+=dt
     if(b.rest>=.5)lock(g,i)
    }
    continue
   }
   const interval=Math.max(.13,(g.mode==='rush'?.41:.82)-.065*Math.floor(b.lines/5)-(g.mode==='quest'?.04*g.level:0))
   if(b.elapsed>=interval){b.elapsed-=interval;action(g,i,'down')}
  }
  finish(g)
 }
}
