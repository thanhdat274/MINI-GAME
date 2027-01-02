export const stages=['Chung cư','Trường học','Siêu thị','Nhà máy','Khách sạn','Biệt thự']
export const colors=['#ff4939','#459cff','#83e74e','#ffc32e','#bd77ff','#25ded4','#ff74be','#fff5cb']
export const cell=(x,z)=>Math.round(z)*13+Math.round(x)
export const pos=k=>({x:k%13,z:Math.floor(k/13)})
export const base=110
const distance=(p,k)=>Math.hypot(p.x-k%13,p.z-Math.floor(k/13))
const links=k=>[k-13,k+13,k-1,k+1].filter(j=>j>=0&&j<117&&Math.abs(j%13-k%13)<=1)
const layouts=[
 [3,16,29,55,68,9,22,35,61,74,44,45,46],
 [26,27,29,30,32,33,35,36,38,65,66,68,69,71,72,74,75,77],
 [15,28,41,67,80,18,31,44,70,83,20,33,46,72,85,23,36,49,75,88],
 [14,15,27,28,23,24,36,37,42,43,45,47,48,68,69,71,73,74,79,89],
 [2,15,28,54,67,80,5,18,31,57,70,83,7,20,33,59,72,85,10,23,36,62,75,88],
 [13,14,16,17,19,21,22,24,25,39,41,43,45,47,49,51,67,68,69,71,73,74,75,81,87,94,100]
]
export function start(id,n,now,match=1){
 const walls=layouts[id-1]
 const spots=[0,12,6,78,90,4,8,52,64,40,50,32,56,60,1,11,26,38,34,66,76,97].filter(k=>!walls.includes(k))
 const victims=spots.splice(0,2+Math.floor(id/2)+Math.floor(n/4)).map(k=>({k,by:-1}))
 const fire={}
 for(const k of spots.slice(0,3+id+n))fire[k]=2.8
 const people=Array.from({length:Math.max(3,n)},(_,i)=>({x:6+(i%2?1:-1)*Math.ceil(i/2)*.85,z:8,bot:i>=n,water:100,heat:0,hold:-1,dx:0,dz:0,last:now,jet:-1}))
 return {id,match,phase:'play',begin:now,time:now,until:now+120000,spread:now+8000,walls,fire,victims,people,stars:0,hits:0}
}
function clear(g,p,k){
 const q=pos(k)
 for(let i=1;i<10;i++)if(g.walls.includes(cell(p.x+(q.x-p.x)*i/10,p.z+(q.z-p.z)*i/10)))return false
 return true
}
function nearest(g,p,keys,range){
 let best=-1
 for(const k of keys){
  const d=distance(p,k)
  if(d<range&&clear(g,p,k)){best=k;range=d}
 }
 return best
}
export const near=(g,p)=>nearest(g,p,g.victims.filter(v=>v.by===-1).map(v=>v.k),1.14)
function grab(g,p,i){
 if(p.hold>=0){
  const v=g.victims[p.hold]
  v.k=cell(p.x,p.z);v.by=-1;p.hold=-1
 }else{
  const k=near(g,p)
  const j=g.victims.findIndex(v=>v.by===-1&&v.k===k)
  if(j>=0){p.hold=j;g.victims[j].by=i}
 }
}
export function control(g,i,d,now){
 const p=g.people[i]
 if(!p||p.bot||g.phase!=='play'||d.match!==g.match)return
 if(d.action==='leave'){p.bot=true;return}
 const axis=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0
 p.dx=axis(d.x);p.dz=axis(d.z);p.spray=d.spray===true;p.last=now
 if(d.action==='grab')grab(g,p,i)
}
// Breadth-first search gives bots a route through doorways, even around U-shaped walls.
function route(g,p,targets){
 const origin=cell(p.x,p.z),queue=[origin],first=new Map([[origin,origin]])
 for(const k of queue){
  if(targets.includes(k))return first.get(k)
  for(const j of links(k))if(!first.has(j)&&!g.walls.includes(j)){
   first.set(j,k===origin?j:first.get(k));queue.push(j)
  }
 }
 return origin
}
function bot(g,p,i,fires){
 p.dx=p.dz=0;p.spray=false
 if(p.hold<0&&p.water<10)p.refill=true
 if(p.water>=99)p.refill=false
 const waiting=g.victims.filter(v=>v.by===-1).map(v=>v.k)
 let goals=[base]
 if(p.hold<0&&!p.refill){
  if(fires.length&&(i%2||!waiting.length)){
   if(nearest(g,p,fires,2.9)>=0){p.spray=true;return}
   goals=fires
  }else if(waiting.length){
   if(near(g,p)>=0){grab(g,p,i);return}
   goals=waiting
  }else return
 }
 const k=cell(p.x,p.z)
 const q=pos(distance(p,k)>.1&&p.goal===k?k:route(g,p,goals))
 p.goal=cell(q.x,q.z)
 p.dx=q.x-p.x;p.dz=q.z-p.z
 const len=Math.hypot(p.dx,p.dz)
 if(len>.05){p.dx/=len;p.dz/=len}
}
function step(g,dt){
 const fires=Object.keys(g.fire).map(Number)
 g.people.forEach((p,i)=>{
  if(p.bot)bot(g,p,i,fires.filter(k=>g.fire[k]))
  else if(g.time-p.last>450){p.dx=p.dz=0;p.spray=false}
  const speed=(p.bot?1.28:3.25)*(p.hold>=0?.72:1)*dt/Math.max(1,Math.hypot(p.dx,p.dz))
  for(const [a,d,max] of [['x',p.dx,12],['z',p.dz,8]]){
   const old=p[a]
   p[a]=Math.max(0,Math.min(max,old+d*speed))
   if(g.walls.includes(cell(p.x,p.z)))p[a]=old
  }
  if(distance(p,base)<1.45){
   p.water=Math.min(100,p.water+dt*65)
   if(p.hold>=0){g.victims[p.hold].by=-2;p.hold=-1}
  }
  p.jet=p.spray&&p.water>0&&p.hold<0?nearest(g,p,fires.filter(k=>g.fire[k]),2.95):-1
  if(p.jet>=0){
   p.water=Math.max(0,p.water-dt*9)
   g.fire[p.jet]-=dt*(p.bot?.68:1.65)
   if(g.fire[p.jet]<=0)delete g.fire[p.jet]
  }
  p.heat=Math.max(0,p.heat+dt*(g.fire[cell(p.x,p.z)]?31:-19))
  if(p.heat>=100){
   if(p.hold>=0)grab(g,p,i)
   p.x=6;p.z=8;p.heat=0;g.hits++
  }
 })
 const left=Object.keys(g.fire).map(Number)
 if(left.length&&g.time>=g.spread){
  g.spread=g.time+8500-g.id*650
  const choices=left.flatMap(links).filter(k=>!g.walls.includes(k)&&!g.fire[k]&&distance(pos(k),base)>2)
  if(choices.length)g.fire[choices[Math.floor(g.time/100)%choices.length]]=2.2
 }
 if(!left.length&&g.victims.every(v=>v.by===-2)){
  g.stars=1+Number(!g.hits)+Number(g.until-g.time>=40000);g.phase='end'
 }else if(g.time>=g.until)g.phase='end'
}
export function advance(g,now){
 while(g.phase==='play'&&g.time<now){
  const ms=Math.min(50,now-g.time,g.until-g.time)
  g.time+=ms;step(g,ms/1000)
 }
}
