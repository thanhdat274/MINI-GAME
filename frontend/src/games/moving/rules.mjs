// map: mặt bằng gốc 1–5. kinds: món đồ theo chỗ đặt. rain: sân trơn, wind: gió đẩy đồ ngoài sân,
// night: trời tối, tender: đồ dễ vỡ va nhẹ cũng hỏng.
const usual=[0,1,2,3,4,5,6]
const levels=[
 {name:'Nhà vườn',map:1,n:3},{name:'Biệt thự ven hồ',map:2,n:4},{name:'Kho băng',map:3,n:5},{name:'Xưởng đóng gói',map:4,n:6},{name:'Chung cư trên mây',map:5,n:7},
 {name:'Nhà vườn mùa mưa',map:1,n:5,rain:true},
 {name:'Biệt thự nửa đêm',map:2,n:6,night:true},
 {name:'Cửa hàng gốm sứ',map:1,n:6,tender:true,kinds:[2,1,2,3,4,6,2]},
 {name:'Kho băng gió lớn',map:3,n:6,wind:true},
 {name:'Xưởng ca đêm',map:4,n:7,night:true},
 {name:'Chung cư ngày mưa',map:5,n:7,rain:true},
 {name:'Phòng tranh bên hồ',map:2,n:7,rain:true,tender:true,kinds:[3,1,2,3,4,6,6]},
 {name:'Kho băng nửa đêm',map:3,n:7,night:true,kinds:[6,1,2,3,4,2,6]},
 {name:'Xưởng đồ sứ',map:4,n:7,tender:true,kinds:[2,1,2,2,4,2,6]},
 {name:'Dọn nhà trong bão',map:5,n:7,night:true,rain:true,wind:true}]
export const stages=levels.map(l=>l.name)
export const level=id=>levels[id-1]
export const notes=id=>{const l=level(id);return [l.rain&&'🌧 Sân ướt, đồ và người dễ trượt',l.wind&&'💨 Gió đẩy đồ ngoài sân',l.night&&'🌙 Trời tối, chỉ sáng quanh bạn và xe',l.tender&&'🏺 Đồ dễ vỡ, va nhẹ cũng hỏng'].filter(Boolean).join(' · ')}
export const gust=(g,o)=>level(g.id).wind&&o.x>1&&o.x<5?Math.sin(g.time/1500)*1.5:0
export const cargo=['Thùng sách','Sofa','Bình sứ','Ti vi','Bàn ăn','Chậu cây','Đèn bàn']
export const colors=['#ff633e','#2587ef','#b455eb','#08ac85']
const sizes=[[.94,.94,1,1],[3,1,3,1.12],[.68,.68,.72,1],[1.55,.52,1.4,1.08],[2.45,1.28,2.6,.87],[.86,.86,1.2,1.4],[.65,.65,.8,1.22]]
export const fragile=k=>[2,3,6].includes(k)
export const lift=t=>Math.max(0,Math.sin(t*Math.PI/4000))*1.4
export function layout(stage){
 const id=level(stage).map
 const half=[1.65,1.28,1.36,1.24,1.19][id-1]
 const walls=[[1,-(5+half)/2,.32,5-half],[1,(half+2.3)/2,.32,2.3-half],[1,4.55,.32,.9],[1,3.2,.32,1.8,.86],
 [-8.14,0,.28,10],[8.14,0,.28,10],[0,-5.14,16,.28],[0,5.14,16,.28],
 [6.48,-1.96,3.04,.25],[6.48,1.96,3.04,.25]]
 if(id>1)walls.push([-3.3,-3.48,.26,3.04],[-3.3,3.48,.26,3.04])
 if(id>=4)walls.push([-6.7,1.52,2.6,.26])
 return walls.map(([x,z,w,d,h=5])=>({x,z,w,d,h,a:0,y:0,v:0,u:0,spin:0,inv:0}))
}
function body(k,x,z,a=0){
 const [w,d,m,h]=sizes[k]
 return {x,z,a,w,d,m,h,k,y:0,v:0,u:0,vy:0,spin:0,inv:1/m,home:[x,z,a],loaded:false,damage:false}
}
export function start(id,n,now,match=1){
 const items=[body(0,-1.5,0),body(1,-6.25,-.4,Math.PI/2),body(2,-1.5,3.25),body(3,-1.7,-3.35),body(4,-5.8,3.45),body(5,-6.4,-3.7),body(6,-4.35,-3.45)]
 const {n:count,kinds=usual}=level(id)
 items.forEach((b,i)=>{if(kinds[i]!==i)items[i]=body(kinds[i],b.x,b.z,b.a)})
 return {phase:'play',match,id,begin:now,time:now,until:now+1000*(id<6?100+id*32:36+count*32),stars:0,
 items:items.slice(0,count),people:Array.from({length:n},(_,i)=>({
 x:-2.55-Math.floor(i/2)*1.5,z:i%2?-.94:.04,w:.59,d:.59,h:1.32,y:0,a:0,inv:1,v:0,u:0,spin:0,
 face:0,hold:-1,down:0,cmd:{},last:0}))}
}
export const holders=(g,j)=>g.people.filter(p=>p.hold===j)
export function nearest(g,p){
 let dist=1.22,index=-1
 g.items.forEach((b,i)=>{
  if(b.loaded||b.y>1.7||holders(g,i).length>=2)return
  const dx=p.x-b.x,dz=p.z-b.z,c=Math.cos(b.a),s=Math.sin(b.a)
  const d=Math.hypot(Math.max(0,Math.abs(dx*c+dz*s)-b.w/2),Math.max(0,Math.abs(dz*c-dx*s)-b.d/2))
  if(d<dist){
   // A solid partition must not be bypassed by grabbing from the other side.
   const blocked=layout(g.id).some(w=>{
    const t=Math.abs(dx)>Math.abs(dz)?(w.x-b.x)/dx:(w.z-b.z)/dz
    return t>0&&t<1&&Math.abs(b.x+t*dx-w.x)<=w.w/2&&Math.abs(b.z+t*dz-w.z)<=w.d/2
   })
   if(!blocked){dist=d;index=i}
  }
 })
 return index
}
export function control(g,i,d,now){
 const p=g.people[i]
 if(!p||p.gone||g.phase!=='play'||d.match!==g.match)return
 const axis=x=>Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0
 p.cmd={x:axis(d.x),z:axis(d.z),r:axis(d.r)};p.last=now
 if(d.action==='leave'){p.hold=-1;p.gone=true;return}
 if(p.down>now)return
 if(p.cmd.x||p.cmd.z)p.face=Math.atan2(p.cmd.z,p.cmd.x)
 if(d.action==='grab'&&p.hold<0){
  p.hold=nearest(g,p)
 }else if(p.hold>=0&&(d.action==='grab'||d.action==='throw')){
  const b=g.items[p.hold],throwing=d.action==='throw'
  p.hold=-1
  if(throwing&&!holders(g,g.items.indexOf(b)).length){
   const speed=9/Math.sqrt(b.m)
   b.v=Math.cos(p.face)*speed;b.u=Math.sin(p.face)*speed;b.vy=3.7;b.spin=1.6/b.m
   b.y=Math.max(1.3,b.y)
   p.v=-b.v*.24;p.u=-b.u*.24
  }
 }
}
// Separating axes of the two oriented rectangles. Resolve penetration,
// then apply the contact impulse including angular momentum at the edge.
function contact(a,b){
 if(a.y>=b.y+b.h||b.y>=a.y+a.h)return 0
 const dx=b.x-a.x,dz=b.z-a.z
 if(Math.abs(dx)>(a.w+a.d+b.w+b.d)/2||Math.abs(dz)>(a.w+a.d+b.w+b.d)/2)return 0
 const axes=o=>{const c=Math.cos(o.a),s=Math.sin(o.a);return [[c,s,o.w/2],[-s,c,o.d/2]]}
 const A=axes(a),B=axes(b)
 let depth=Infinity,nx,nz
 for(const [x,z] of [...A,...B]){
  const radius=axes=>axes.reduce((r,[u,v,h])=>r+h*Math.abs(x*u+z*v),0)
  const dot=dx*x+dz*z,gap=radius(A)+radius(B)-Math.abs(dot)
  if(gap<=0)return 0
  if(gap<depth){depth=gap;nx=dot<0?-x:x;nz=dot<0?-z:z}
 }
 const mass=a.inv+b.inv
 a.x-=nx*depth*a.inv/mass;a.z-=nz*depth*a.inv/mass
 b.x+=nx*depth*b.inv/mass;b.z+=nz*depth*b.inv/mass
 const arm=axes=>axes.reduce((r,[x,z,h])=>{
  const k=x*nx+z*nz
  return r+(Math.abs(k)<.02?0:Math.sign(k)*h*(x*nz-z*nx))
 },0)
 const ra=arm(A),rb=-arm(B)
 const ia=a.m?12*a.inv/(a.w*a.w+a.d*a.d):0,ib=b.m?12*b.inv/(b.w*b.w+b.d*b.d):0
 const speed=(a.v-b.v)*nx+(a.u-b.u)*nz+a.spin*ra-b.spin*rb
 if(speed<=0)return 0
 const j=1.18*speed/(mass+ra*ra*ia+rb*rb*ib)
 a.v-=j*nx*a.inv;a.u-=j*nz*a.inv;a.spin-=ra*j*ia
 b.v+=j*nx*b.inv;b.u+=j*nz*b.inv;b.spin+=rb*j*ib
 return speed
}
const ice=(g,o)=>level(g.id).map===3&&o.x>1&&o.x<5
const wet=(g,o)=>level(g.id).rain&&o.x>1&&o.x<5
const belt=(g,o)=>level(g.id).map===4&&o.x>1&&o.x<5&&Math.abs(o.z)<1
function step(g,walls,dt){
 const now=g.time
 for(const p of g.people){
  if(p.gone)continue
  if(now-p.last>340||now<p.down)p.cmd={}
  if(now-p.last>2200)p.hold=-1
  if(p.hold>=0)continue
  const {x=0,z=0}=p.cmd,speed=4.85/Math.max(1,Math.hypot(x,z))
  const drag=Math.min(1,dt*(ice(g,p)?3.4:wet(g,p)?7:19))
  p.v+=(x*speed+(belt(g,p)?1.7:0)-p.v)*drag;p.u+=(z*speed+gust(g,p)-p.u)*drag
  p.x+=p.v*dt;p.z+=p.u*dt
  for(const w of walls)contact(p,w)
 }
 for(const [i,b] of g.items.entries()){
  if(b.loaded)continue
  const crew=holders(g,i)
  if(crew.length){
   let x=0,z=0,r=0
   for(const p of crew){x+=p.cmd.x||0;z+=p.cmd.z||0;r+=p.cmd.r||0}
   const speed=4.25/(1+.37*b.m/crew.length)/Math.max(1,Math.hypot(x,z))
   const grip=Math.min(1,dt*(ice(g,b)?3:wet(g,b)?7:17)/Math.sqrt(b.m))
   b.v+=(speed*x+(belt(g,b)?1.7:0)-b.v)*grip;b.u+=(speed*z+gust(g,b)-b.u)*grip
   b.spin+=(Math.sign(r)*2.65-b.spin)*grip
   b.y=Math.min(.69,b.y+dt*4);b.vy=0
  }else{
   b.vy-=13*dt;b.y+=b.vy*dt
   if(b.y<=0){
    if(b.vy< -5.1&&fragile(b.k))b.damage=true
    b.y=0;b.vy=b.vy< -2?-b.vy*.18:0
    const f=Math.exp(-dt*(ice(g,b)?.72:wet(g,b)?2:5))
    b.v=b.v*f+(belt(g,b)?2.4*(1-f):0);b.u*=f;b.spin*=f
   }
  }
  b.x+=b.v*dt;b.z+=b.u*dt;b.a+=b.spin*dt
  const {tender}=level(g.id)
  for(const w of walls)if(contact(b,w)>(tender?3.9:5)&&fragile(b.k))b.damage=true
  for(const other of g.items.slice(0,i))if(!other.loaded&&contact(b,other)>(tender?3.7:4.8)){
   if(fragile(b.k))b.damage=true
   if(fragile(other.k))other.damage=true
  }
  for(const p of g.people)if(!p.gone&&p.hold<0&&b.y<1.28&&contact(p,b)>5.6){
   p.down=now+650
  }
  for(const w of walls)contact(b,w)
  crew.forEach((p,j)=>{
   const side=crew.length===1?0:(j?1:-1)*b.w*.38
   p.x=b.x+Math.cos(b.a)*side;p.z=b.z+Math.sin(b.a)*side
   p.v=b.v;p.u=b.u
  })
  if(b.x>=5.42&&Math.abs(b.z)<1.65&&b.y<1.3&&(level(g.id).map!==5||lift(now-g.begin)<.28)){
   b.loaded=true;b.y=0;b.spin=b.v=b.u=0
   for(const p of crew)p.hold=-1
  }
 }
 if(g.items.every(b=>b.loaded)||now>=g.until){
  g.phase='end'
  if(g.items.every(b=>b.loaded))g.stars=1+Number(!g.items.some(b=>b.damage))+Number(now-g.begin<(g.until-g.begin)*.65)
 }
}
export function advance(g,to){
 if(g.phase!=='play'||to<=g.time)return
 const walls=layout(g.id)
 // Input expires after a disconnect. Skip inactive time after motion has settled.
 to=Math.min(to,g.until)
 if(to-g.time>5000)g.time=to-5000
 while(g.time<to&&g.phase==='play'){
  const ms=Math.min(1000/60,to-g.time)
  g.time+=ms;step(g,walls,ms/1000)
 }
}
