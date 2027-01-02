export const stages=['Lõi neon','Xưởng dung nham','Trạm băng']
export const colors=['#ff5946','#429bff','#80ed57','#ffce29','#bd80ff','#17efd8','#ff77bd','#fff5cc']
export const frames=['Cân bằng','Tia chớp','Thiết giáp']
export const guns=['Liên thanh','Pháo nặng','Súng chùm']
export const hp=[110,82,148],speed=[4,5.3,3.1]
const layouts=[
 [[-3,0],[3,0],[0,-2.3],[0,2.3]],
 [[-4,-1.6],[-4,1.6],[4,-1.6],[4,1.6]],
 [[-3,-1.4],[3,1.4],[-1.6,1.9],[1.6,-1.9]]
]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(v,max)=>Math.max(-max,Math.min(max,v))
export const kit=v=>Number.isInteger(v)&&v>=0&&v<9?v:0
export const size=v=>Number.isInteger(v)&&v>=2&&v<=8?v:2
function spawn(p,i,n,t){
 const angle=Math.PI/2+i*2*Math.PI/n
 Object.assign(p,{x:7*Math.cos(angle),z:4.25*Math.sin(angle),face:angle+Math.PI,hp:hp[p.frame],down:0,shield:t+1000,guard:t+1000,shot:t+500,dx:0,dz:0,fire:false})
}
export function start(id,n,now,match=1,count=4,kits=[]){
 const total=Math.max(n,size(count))
 const people=Array.from({length:total},(_,i)=>{
  const k=i<n?kit(kits[i]):(i*5+id)%9
  const p={frame:Math.floor(k/3),gun:k%3,bot:i>=n,score:0,last:now,hit:0}
  spawn(p,i,total,now)
  return p
 })
 return {id,match,people,time:now,until:now+90000,phase:'play',winner:-1,shots:[],heal:now+6000,
  walls:layouts[id-1].map(([x,z])=>({x,z}))}
}
function guard(p,t){
 if(t>=p.guard){p.shield=t+1500;p.guard=t+7000}
}
export function control(g,i,d,now){
 const p=g.people[i]
 if(!p||p.bot||g.phase!=='play'||d.match!==g.match)return
 if(d.action==='leave'){p.bot=true;return}
 if(p.down)return
 p.dx=Number.isFinite(d.x)?clamp(d.x,1):0
 p.dz=Number.isFinite(d.z)?clamp(d.z,1):0
 p.last=now;p.fire=d.fire===true
 if(d.action==='fire')p.tap=now+160
 if(d.action==='guard')guard(p,now)
}
function clear(g,a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 return !g.walls.some(w=>{
  const u=Math.max(0,Math.min(1,((w.x-a.x)*dx+(w.z-a.z)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(w.x-a.x-u*dx,w.z-a.z-u*dz)<.91
 })
}
function collide(p,q,r){
 const d=dist(p,q)
 if(d>=r)return
 if(d<.0001){p.x+=r;return}
 p.x+=(p.x-q.x)*(r-d)/d;p.z+=(p.z-q.z)*(r-d)/d
}
function step(g,dt){
 const t=g.time
 g.people.forEach((p,i)=>{
  if(p.down){
   if(p.down>t)return
   spawn(p,i,g.people.length,t)
  }
  const enemies=g.people.filter(q=>q!==p&&!q.down).sort((a,b)=>dist(p,a)-dist(p,b))
  const aim=enemies.find(q=>clear(g,p,q)),target=aim||enemies[0]
  p.blocked=!!target&&!aim
  if(p.bot){
   p.fire=!!aim
   if(target){
    const a=Math.atan2(target.z-p.z,target.x-p.x)
    const d=dist(p,target)
    const steer=aim?clamp((d-(p.gun===2?1.7:3.8))*.6,1):1
    const strafe=Math.sin(t*.002+i*3)>.1?.64:-.64
    p.dx=.72*(steer*Math.cos(a)-strafe*Math.sin(a))
    p.dz=.72*(steer*Math.sin(a)+strafe*Math.cos(a))
    if(p.hit&&t-p.hit<450&&p.hp<hp[p.frame]*.65)guard(p,t)
   }else p.dx=p.dz=0
  }else if(t-p.last>450){p.dx=p.dz=0;p.fire=false}
  const v=speed[p.frame]*dt/Math.max(1,Math.hypot(p.dx,p.dz))
  p.x+=p.dx*v;p.z+=p.dz*v
  for(const q of g.people)if(q!==p&&!q.down)collide(p,q,1.03)
  for(const wall of g.walls)collide(p,wall,1.32)
  p.x=clamp(p.x,7.5);p.z=clamp(p.z,4.55)
  if(t>=g.heal&&Math.hypot(p.x,p.z)<.93&&p.hp<hp[p.frame]){
   p.hp=Math.min(hp[p.frame],p.hp+38);g.heal=t+12000
  }
  if(target)p.face=Math.atan2(target.z-p.z,target.x-p.x)
  if(!aim||(!p.fire&&!(p.tap>t))||t<p.shot)return
  p.tap=0
  const gun=p.gun
  p.shot=t+[165,940,730][gun]*(p.bot?1.25:1)
  for(const offset of gun===2?[-.21,0,.21]:[0]){
   const a=p.face+offset,velocity=[16,11,14][gun]
   g.shots.push({i,x:p.x,z:p.z,dx:velocity*Math.cos(a),dz:velocity*Math.sin(a),expire:t+(gun===2?440:1700),damage:[9,42,16][gun]})
  }
 })
 g.shots=g.shots.filter(b=>{
  b.x+=b.dx*dt;b.z+=b.dz*dt
  if(t>=b.expire||Math.abs(b.x)>8||Math.abs(b.z)>5.1||g.walls.some(w=>dist(w,b)<.91))return false
  const victim=g.people.find((q,j)=>j!==b.i&&!q.down&&dist(b,q)<.63)
  if(!victim)return true
  if(t>=victim.shield){
   victim.hit=t;victim.hp=Math.max(0,victim.hp-b.damage)
   if(!victim.hp){victim.down=t+2000;g.people[b.i].score++}
  }
  return false
 })
 const scores=g.people.map(p=>p.score),max=Math.max(...scores)
 if(max>=5||t>=g.until){
  g.phase='end';g.winner=scores.indexOf(max)===scores.lastIndexOf(max)?scores.indexOf(max):-1
 }
}
export function advance(g,now){
 while(g.phase==='play'&&g.time<now){
  const ms=Math.min(32,now-g.time,g.until-g.time)
  g.time+=ms;step(g,ms/1000)
 }
}
