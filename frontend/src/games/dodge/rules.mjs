export const stages=['Sân trường','Phố đêm','Sàn băng']
export const colors=Array.from({length:12},(_,i)=>i%2?'#ff6231':'#2182ff')
export const size=n=>[2,4,6,8,10,12].includes(n)?n:6
const sign=i=>i%2?1:-1
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(x,m)=>Math.min(m,Math.max(-m,x))
function spawn(g,p,i){
 const k=Math.floor(i/2),n=g.people.length/2
 const rows=n>3?Math.ceil(n/2):n
 const row=k%rows,amount=k>=rows?n-rows:rows
 Object.assign(p,{x:sign(i)*(n<=3?5:k<rows?3.4:6.5),z:(row-(amount-1)/2)*2.65,
  dx:0,dz:0,vx:0,vz:0,out:0,aim:-1,shield:g.time+700,throwAt:g.time+500,
  catchAt:0,dashAt:0,grip:0,dash:0,swing:0,open:g.time+2450+Math.abs(Math.sin(g.seed+i*2.3+g.round*4))*1450,think:g.time+1800,last:g.time})
}
function round(g){
 g.round++;g.balls=[];g.people.forEach((p,i)=>spawn(g,p,i))
 g.ready=g.time+1700;g.until=g.ready+40000
 g.note='';g.noteUntil=0
}
export function start(id,n,now,match=1,count=6,seed=Math.random()*1000){
 const total=Math.max(size(count),Math.ceil(n/2)*2)
 const people=Array.from({length:total},(_,i)=>({bot:i>=n,kos:0,saves:0,catches:0}))
 const g={id,match,seed,people,time:now,phase:'play',winner:-1,scores:[0,0],hits:0,round:0}
 round(g)
 return g
}
export function target(g,i){
 const p=g.people[i]
 let best=Infinity,index=-1
 g.people.forEach((q,j)=>{
  if(q.out||j%2===i%2)return
  const d=dist(p,q)+Math.abs(q.z-p.z)*.4
  if(d<best){best=d;index=j}
 })
 return index
}
function action(g,i,cmd){
 const p=g.people[i],t=g.time
 if(p.out||t<g.ready||p.dash>t||p.grip>t)return
 if(cmd==='catch'&&t>=p.catchAt){
  p.grip=t+450;p.catchAt=t+2400
 }else if(cmd==='dash'&&t>=p.dashAt){
  const len=Math.hypot(p.dx,p.dz)
  p.sx=len?p.dx/len:0;p.sz=len?p.dz/len:p.z>0?-1:1
  p.dash=t+275;p.dashAt=t+2900
 }else if(cmd==='throw'&&t>=p.throwAt){
  const j=target(g,i)
  if(j<0)return
  const q=g.people[j],lead=p.bot?.1:.21
  const x=q.x-p.x+q.vx*lead,z=q.z-p.z+q.vz*lead
  const v=(g.id===2?13:11)/Math.hypot(x,z)
  if(!Number.isFinite(v))return
  g.balls.push({x:p.x,z:p.z,dx:x*v,dz:z*v,i,born:t})
  p.throwAt=t+(p.bot?2200:1350);p.swing=t+260;p.aim=j;g.hits++
 }
}
export function control(g,i,d,now){
 const p=g.people[i]
 if(!p||p.bot||g.phase!=='play'||d.match!==g.match)return
 if(d.action==='leave'){p.bot=true;return}
 if(p.out)return
 p.dx=Number.isFinite(d.x)?clamp(d.x,1):0
 p.dz=Number.isFinite(d.z)?clamp(d.z,1):0
 p.last=now
 action(g,i,d.action)
}
// Lệnh không đổi gì: phòng đông không cần ghi lại. Đang chạy thì vẫn phải báo trước hạn 450ms trong step.
export function idle(g,i,d,now){
 const p=g.people[i]
 if(!p||p.bot||p.out||d.match!==g.match)return true
 const x=Number.isFinite(d.x)?clamp(d.x,1):0,z=Number.isFinite(d.z)?clamp(d.z,1):0
 if(d.action)return false
 if(!x&&!z)return !p.dx&&!p.dz
 return Math.hypot(p.dx-x,p.dz-z)<.25&&now-p.last<250
}
function bot(g,p,i){
 const t=g.time,phase=g.seed+t*.002+i*2.71
 p.dz=clamp((Math.sin(phase)*3.2-p.z)*.7,1)
 p.dx=clamp(sign(i)*(4.6+Math.cos(phase*.4)*2)-p.x,1)
 if(t<p.think)return
 p.think=t+180
 const danger=g.balls.find(b=>b.i%2!==i%2&&dist(b,p)<3.4&&b.dx*(p.x-b.x)>0&&Math.abs(b.z-p.z)<1.7)
 if(danger&&Math.cos(phase*3)>.15)action(g,i,p.catchAt<=t?'catch':'dash')
 else if(t>=p.open)action(g,i,'throw')
}
function impact(g,b,j){
 const p=g.people[j],sender=g.people[b.i]
 if(g.time<p.grip){
  p.catches++;p.grip=0;p.throwAt=g.time
  if(!sender.out){sender.out=g.time;p.kos++}
  let first=-1
  g.people.forEach((q,k)=>{
   if(k%2===j%2&&q.out&&(first<0||q.out<g.people[first].out))first=k
  })
  if(first>=0){spawn(g,g.people[first],first);p.saves++}
  g.note=first>=0?'Bắt bóng cứu đồng đội!':'Bắt bóng thành công!'
 }else{
  p.out=g.time;sender.kos++;g.note='Ném trúng!'
 }
 g.eventSide=p.out?b.i%2:j%2;g.noteUntil=g.time+950
}
export function remaining(g){
 const n=[0,0]
 g.people.forEach((p,i)=>{if(!p.out)n[i%2]++})
 return n
}
function step(g,dt){
 const t=g.time
 if(t<g.ready)return
 g.people.forEach((p,i)=>{
  if(p.out)return
  if(p.bot)bot(g,p,i)
  else if(t-p.last>450)p.dx=p.dz=0
  const v=(p.bot?3.2:5.3)/Math.max(1,Math.hypot(p.dx,p.dz))
  const blend=g.id===3?Math.min(1,dt*6):1
  p.vx=p.dash>t?p.sx*11:p.vx+(p.dx*v-p.vx)*blend
  p.vz=p.dash>t?p.sz*11:p.vz+(p.dz*v-p.vz)*blend
  for(let j=0;j<g.people.length;j++){
   const q=g.people[j]
   if(i===j||i%2!==j%2||q.out)continue
   const gap=dist(p,q)
   if(gap<.82){
    const force=Math.min(.45,dt*10)*(.82-gap)
    p.x+=gap?(p.x-q.x)*force/gap:0
    p.z+=gap?(p.z-q.z)*force/gap:(i<j?-force:force)
   }
  }
  p.x=sign(i)*Math.max(.66,Math.min(7.65,(p.x+p.vx*dt)*sign(i)))
  p.z=clamp(p.z+p.vz*dt,4)
 })
 g.balls=g.balls.filter(b=>{
  b.x+=b.dx*dt;b.z+=b.dz*dt
  if(Math.abs(b.x)>8.3||Math.abs(b.z)>4.55||t-b.born>2200)return false
  const j=g.people.findIndex((p,k)=>k%2!==b.i%2&&!p.out&&p.dash<=t&&p.shield<=t&&dist(p,b)<(p.grip>t?1.02:.66))
  if(j<0)return true
  impact(g,b,j);return false
 })
 const [blue,orange]=remaining(g)
 if(blue&&orange&&t<g.until)return
 if(blue!==orange)g.scores[Number(orange>blue)]++
 if(g.round===3||g.scores.includes(2)){
  g.phase='end';g.winner=g.scores[0]===g.scores[1]?-1:Number(g.scores[1]>g.scores[0])
 }else round(g)
}
export function advance(g,now){
 while(g.phase==='play'&&g.time<now){
  const ms=Math.min(25,now-g.time,g.until-g.time)
  g.time+=ms;step(g,ms/1000)
 }
}
