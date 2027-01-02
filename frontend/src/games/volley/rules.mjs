export const stages=['Biển ngọc','Hoàng hôn','Đêm hội']
export const colors=['#1682ff','#ff6128','#215ce7','#ff8832','#00b7ff','#ee4432']
export const size=n=>[2,4,6].includes(n)?n:2
// Điểm để thắng trận. Phải hơn ít nhất 2 điểm, nên 20–20 đánh tiếp tới 22–20, 23–21…
export const goals=[7,15,21]
export const goalOf=n=>goals.includes(n)?n:7
const sign=i=>i%2?1:-1
const clamp=(x,max)=>Math.max(-max,Math.min(max,x))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const gravity=12
export function height(p,time){
 const u=(time-p.jump)/780
 return u>0&&u<1?4.9*u*(1-u):0
}
function reset(g,team){
 const count=g.people.length/2
 g.server=team+2*(g.scores[team]%count)
 g.people.forEach((p,i)=>{
  const row=Math.floor(i/2)
  p.homeX=sign(i)*(count===3&&row===2?1.8:4.5)
  p.homeZ=count===1||row===2?0:row===0?-1.9:1.9
  Object.assign(p,{x:p.homeX,z:p.homeZ,dx:0,dz:0,jump:-2000,pass:0,arm:0})
 })
 const p=g.people[g.server]
 p.x=sign(team)*7.45;p.z=0
 g.ball={x:p.x,y:1.65,z:p.z,vx:0,vy:0,vz:0}
 g.serve=g.time+3200;g.ready=g.time+650;g.touches=0;g.last=-1;g.rally=0;g.target=null
}
export function start(id,n,now,match=1,count=2,seed=Math.random()*6.28,goal=7){
 const total=Math.max(size(count),Math.ceil(n/2)*2)
 const people=Array.from({length:total},(_,i)=>({bot:i>=n,last:now}))
 const g={id,seed,match,people,time:now,goal:goalOf(goal),phase:'play',winner:-1,scores:[0,0],hits:0,note:''}
 reset(g,0)
 return g
}
function point(g,team,note){
 g.scores[team]++;g.note=note;g.pointAt=g.time
 if(g.scores[team]>=goalOf(g.goal)&&g.scores[team]-g.scores[1-team]>=2){g.winner=team;g.phase='end'}
 else reset(g,team)
}
// Solve the vertical launch speed from the requested flight time and landing height.
function strike(g,i,serve=false,block=false){
 const p=g.people[i],b=g.ball,team=i%2,t=g.time
 const same=g.last>=0&&team===g.last%2
 g.touches=same?g.touches+1:1
 const mate=g.people[(i+2)%g.people.length]
 const passing=!serve&&!block&&mate!==p&&g.touches<3&&(t<p.pass||p.bot&&g.touches===1&&g.hits%3===0)
 const smash=!serve&&!passing&&height(p,t)>.45
 const spin=Math.sin(g.hits*2.37+g.seed)
 const aim=p.bot||Math.abs(p.dz)<.15?spin:p.dz
 const x=passing?sign(i)*Math.max(1.6,Math.abs(mate.x)):-sign(i)*(block?2.1:serve?4.6:5.25+Math.cos(g.hits*1.6)*1.9)
 const z=passing?mate.z:clamp(aim*3.7,3.72)
 const y=passing?1.58:.24
 const duration=passing?.99:serve?1.62:block?.77:smash?.88:1.55
 b.y=Math.max(b.y,smash?2.95:1.54)
 b.vx=(x-b.x)/duration;b.vz=(z-b.z)/duration
 b.vy=(y-b.y)/duration+gravity*duration/2
 g.target={x,z,team:passing?team:1-team,at:t+duration*1000,passing,smash}
 g.note=serve?'Giao bóng':passing?'Chuyền bóng':block?'Chắn bóng':smash?'Đập bóng':'Đỡ bóng'
 g.hits++;g.rally++;g.last=i;g.contact=t;g.serve=0;p.arm=t+270;p.pass=0
}
export function control(g,i,d,now){
 const p=g.people[i]
 if(!p||p.bot||g.phase!=='play'||g.match!==d.match)return
 if(d.action==='leave'){p.bot=true;return}
 p.dx=Number.isFinite(d.x)?clamp(d.x,1):0
 p.dz=Number.isFinite(d.z)?clamp(d.z,1):0
 p.last=now
 if(d.action==='jump'){
  if(g.serve&&i===g.server){if(now>=g.ready)strike(g,i,true)}
  else if(!g.serve&&now-p.jump>=850)p.jump=now
 }
 if(d.action==='pass'&&g.people.length>2)p.pass=now+1400
}
function step(g,dt){
 const t=g.time,b=g.ball,target=g.target
 let receiver=-1,best=Infinity
 if(target){
  g.people.forEach((p,i)=>{
   if(i%2!==target.team||i===g.last)return
   const d=distance(p,target)
   if(d<best){best=d;receiver=i}
  })
 }
 g.people.forEach((p,i)=>{
  if(g.serve&&i===g.server)return
  if(p.bot){
   const delay=220+Math.min(g.rally*28,280)
   const active=i===receiver&&t-g.contact>delay
   const error=active&&!target.passing?Math.sin(5.4*g.hits+i*2.1+g.seed)*Math.min(2.35,(target.smash?1.45:.3)+g.rally*.21):0
   const x=active?target.x:p.homeX,z=active?target.z+error:p.homeZ
   const len=Math.max(.25,Math.hypot(x-p.x,z-p.z))
   p.dx=(x-p.x)/len;p.dz=(z-p.z)/len
   if(active&&best<2&&target.at-t<650&&t-p.jump>880&&g.hits%3!==1)p.jump=t
  }else if(t-p.last>500){p.dx=p.dz=0}
  const v=(p.bot?3.65:6.7)*dt/Math.max(1,Math.hypot(p.dx,p.dz))
  p.x=sign(i)*Math.max(.42,Math.min(7.7,(p.x+p.dx*v)*sign(i)))
  p.z=clamp(p.z+p.dz*v,3.92)
 })
 if(g.serve){
  if(t>=g.serve||(g.people[g.server].bot&&t>=g.ready+670))strike(g,g.server,true)
  return
 }
 const before=b.x
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt-gravity*dt*dt/2;b.vy-=gravity*dt
 if(before*b.x<=0&&b.y<2.34){point(g,1-g.last%2,'Vướng lưới');return}
 if(b.y<=.24){
  const out=Math.abs(b.x)>8||Math.abs(b.z)>4
  point(g,out?1-g.last%2:b.x>0?0:1,out?'Bóng ngoài':'Bóng chạm cát')
  return
 }
 if(t-g.contact<220)return
 let hitter=-1,closest=Infinity,blocked=false
 g.people.forEach((p,i)=>{
  if(i%2!==target.team||i===g.last||b.x*sign(i)<0)return
  const h=height(p,t),d=distance(p,b)
  const block=h>.55&&Math.abs(p.x)<1.35&&!target.passing
  if(!block&&b.vy>0)return
  if(b.y>2.04+h||d>(p.bot?1.22:1.52)||d>=closest)return
  hitter=i;closest=d;blocked=block
 })
 if(hitter>=0)strike(g,hitter,false,blocked)
}
export function advance(g,now){
 while(g.phase==='play'&&g.time<now){
  const ms=Math.min(25,now-g.time)
  g.time+=ms;step(g,ms/1000)
 }
}
