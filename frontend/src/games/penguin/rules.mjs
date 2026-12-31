export const R=210, size=15, frames=156, duration=2600
export const ARENAS=[['classic','Băng tròn','Sân băng cổ điển'],['donut','Lỗ băng','Có hố nước nguy hiểm ở giữa'],['bumper','Cột băng','4 cột băng nảy cực mạnh'],
 ['crack','Băng nứt','Ô băng nứt sẽ vỡ thành hố cuối vòng'],['drift','Băng trôi','Mỗi vòng băng trôi đẩy cả đàn một hướng']]
export const BREAK=120 // Từ khung hình này băng nứt vỡ ra và mép băng bắt đầu tan.
export const HOLE=42, BUMPERS=[[78,78],[-78,78],[78,-78],[-78,-78]], BUMPER_R=16
// Sân băng rộng theo số người: ít người thì sân nhỏ để va nhau sớm, đông thì sân lớn cho đỡ chen.
export const sizeFor=n=>n<4?180:n<7?R:n<11?250:290
export const full=g=>g.full||R
export const hole=g=>HOLE*full(g)/R
export const bumpers=g=>BUMPERS.map(p=>p.map(v=>v*full(g)/R))
const REACH=2.6 // Một điểm lực trượt được chừng này trên băng trống.
const DRIFT=100 // Băng trôi đẩy chim trong bấy nhiêu khung hình đầu.
export const live=g=>g.pieces.filter(p=>!p.out)
export const nextRadius=g=>Math.max(0,g.radius-Math.round(full(g)*16/R))
// Báo trước vòng sắp đấu: ô băng nào sẽ vỡ, băng trôi về đâu. Lưu trong ván để máy chủ và màn hình tính giống nhau.
function omens(g){
 const k=full(g)/R
 if(g.arena==='drift'){
  const a=Math.random()*2*Math.PI,far=(34+Math.random()*22)*k
  g.drift={x:Math.cos(a)*far,y:Math.sin(a)*far}
 }
 if(g.arena==='crack'){
  g.holes=[...g.holes||[],...g.cracks||[]].filter(h=>Math.hypot(h.x,h.y)-h.r<g.radius)
  g.cracks=[]
  const n=g.pieces.length,r=Math.round(27*k)
  for(let tries=0;tries<60&&g.cracks.length<(n<5?1:n<11?2:3);tries++){
   const a=Math.random()*2*Math.PI,d=Math.sqrt(Math.random())*Math.max(0,nextRadius(g)-r)
   const c={x:Math.round(d*Math.cos(a)),y:Math.round(d*Math.sin(a)),r}
   if([...g.holes,...g.cracks].every(h=>Math.hypot(h.x-c.x,h.y-c.y)>r*1.6))g.cracks.push(c)
  }
 }
 return g
}
export function start(n,now,match=1,arena='classic'){
 if(!Number.isInteger(n)||n<2||n>16)throw Error('Cần từ 2 đến 16 người.')
 const size=sizeFor(n)
 const pieces=Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n+Math.PI/2
  return {i,x:(size-65)*Math.cos(a),y:(size-65)*Math.sin(a)}
 })
 return omens({pieces,match,arena,full:size,radius:size,round:1,phase:'aim',until:now+20000,moves:{}})
}
export function move(g,i,a,p){
 if(g.phase!=='aim'||!g.pieces[i]||g.pieces[i].out||g.moves[i]||!Number.isFinite(a)||Math.abs(a)>7||!Number.isInteger(p)||p<0||p>100)throw Error('Lượt hoặc lực không hợp lệ.')
 g.moves[i]={a,p}
}
export function bot(g,i){
 const b=g.pieces[i],d=Math.hypot(b.x,b.y)
 const targets=live(g).filter(t=>t.i!==i)
 const dist=t=>Math.hypot(t.x-b.x,t.y-b.y)
 const donut=g.arena==='donut'
 // On the donut a straight slide must keep clear of the hole.
 const clear=(x,y)=>{
  const k=Math.max(0,Math.min(1,-(b.x*(x-b.x)+b.y*(y-b.y))/((x-b.x)**2+(y-b.y)**2||1)))
  return Math.hypot(b.x+k*(x-b.x),b.y+k*(y-b.y))>hole(g)+12
 }
 const t=targets.sort((a,c)=>dist(a)-dist(c)).find(t=>!donut||clear(t.x,t.y))
 const center=!t||d>g.radius*.75||Math.random()<.25
 const x=center?0:t.x,y=center?0:t.y
 const home=donut?Math.max(0,d-(hole(g)+nextRadius(g))/2):d
 let power=Math.min(100,Math.round((center?home:dist(t)+58)/2.45)),a=Math.atan2(y-b.y,x-b.x)
 // Aim jitter and follow-through may still reach the hole: ease off until they do not.
 a+=(Math.random()-.5)*.38
 while(donut&&power&&!clear(b.x+Math.cos(a)*power*2.55,b.y+Math.sin(a)*power*2.55))power--
 if(g.cracks||g.drift)[a,power]=safest(g,b,a,power)
 move(g,i,a,power)
}
// Tránh hố, băng nứt và mép băng khi còn đường: giữ điểm đến gần ý định nhất.
function safest(g,b,a,power){
 const by=g.drift||{x:0,y:0}
 const end=(a,p)=>[b.x+Math.cos(a)*p*REACH+by.x,b.y+Math.sin(a)*p*REACH+by.y]
 const safe=([x,y])=>{
  if(Math.hypot(x,y)>nextRadius(g)-8)return false
  const dx=x-b.x,dy=y-b.y
  return (g.cracks||[]).every(h=>Math.hypot(x-h.x,y-h.y)>h.r+8)&&(g.holes||[]).every(h=>{
   const k=Math.max(0,Math.min(1,((h.x-b.x)*dx+(h.y-b.y)*dy)/(dx*dx+dy*dy||1)))
   return Math.hypot(b.x+k*dx-h.x,b.y+k*dy-h.y)>h.r+8
  })
 }
 // Trừ phần băng tự trôi để vẫn tới đúng mục tiêu.
 const wx=Math.cos(a)*power*REACH-by.x,wy=Math.sin(a)*power*REACH-by.y
 const first=[Math.atan2(wy,wx),Math.min(100,Math.round(Math.hypot(wx,wy)/REACH))],goal=end(...first)
 if(safe(goal))return first
 let best=first,near=Infinity
 for(let t=0;t<24;t++)for(let p=0;p<=100;p+=10){
  const spot=end(t*Math.PI/12,p),far=Math.hypot(spot[0]-goal[0],spot[1]-goal[1])
  if(far<near&&safe(spot)){near=far;best=[t*Math.PI/12,p]}
 }
 return best
}
// Same fixed time steps on the server and in the replay.
export function simulate(g,record=false){
 const list=g.pieces.map(b=>{
  const {a,p}=g.moves[b.i]||{a:0,p:0}
  return {...b,vx:Math.cos(a)*p*.076,vy:Math.sin(a)*p*.076}
 })
 const film=[],pit=hole(g),posts=bumpers(g),drift=g.drift
 const sunk=(b,f)=>[...g.holes||[],...f>=BREAK&&g.cracks||[]].some(h=>Math.hypot(b.x-h.x,b.y-h.y)<h.r)
 for(let f=1;f<=frames;f++){
  const radius=g.radius-(g.radius-nextRadius(g))*Math.max(0,(f-BREAK)/36)
  for(const b of list)if(!b.out){
   b.x+=b.vx;b.y+=b.vy;b.vx*=.971;b.vy*=.971
   if(drift&&f<=DRIFT){b.x+=drift.x/DRIFT;b.y+=drift.y/DRIFT}
  }
  for(let i=0;i<list.length;i++){
   const b=list[i]
   if(b.out)continue
   for(const c of list.slice(i+1)){
    if(c.out)continue
    const dx=c.x-b.x,dy=c.y-b.y,d=Math.hypot(dx,dy)
    if(d>=2*size)continue
    const nx=d?dx/d:1,ny=d?dy/d:0,sep=(2*size-d)/2
    b.x-=nx*sep;b.y-=ny*sep;c.x+=nx*sep;c.y+=ny*sep
    const impulse=.96*Math.max(0,(b.vx-c.vx)*nx+(b.vy-c.vy)*ny)
    b.vx-=nx*impulse;b.vy-=ny*impulse;c.vx+=nx*impulse;c.vy+=ny*impulse
   }
  }
  if(g.arena==='bumper'){
   for(const b of list)if(!b.out)for(const [bx,by] of posts){
    const dx=b.x-bx,dy=b.y-by,d=Math.hypot(dx,dy),min=size+BUMPER_R
    if(d>=min)continue
    const nx=d?dx/d:1,ny=d?dy/d:0
    b.x=bx+nx*min;b.y=by+ny*min
    const vn=b.vx*nx+b.vy*ny
    if(vn<0){b.vx-=2.25*vn*nx;b.vy-=2.25*vn*ny}
   }
  }
  for(const b of list)if(!b.out&&(radius<=0||Math.hypot(b.x,b.y)>radius||(g.arena==='donut'&&Math.hypot(b.x,b.y)<pit)||sunk(b,f))){
   b.out=g.round;b.fell=f
  }
  if(record)film.push({radius,pieces:list.map(b=>({...b}))})
  if(list.filter(b=>!b.out).length<=1)break
 }
 return {film,pieces:list.map(({i,x,y,out})=>({i,x,y,out}))}
}
export function tick(g,now){
 if(g.phase==='aim'&&(now>=g.until||live(g).every(b=>g.moves[b.i]))){
  g.phase='slide';g.until=now+duration
  return true
 }
 if(g.phase==='slide'&&now>=g.until){
  g.pieces=simulate(g).pieces;g.moves={};g.radius=nextRadius(g)
  const left=live(g)
  if(left.length<2){g.phase='end';g.winner=left[0]?.i??-1}
  else{g.phase='aim';g.round++;g.until=now+20000;omens(g)}
  return true
 }
 return false
}
