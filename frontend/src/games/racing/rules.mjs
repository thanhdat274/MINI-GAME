export const tracks=[
 ['Thành phố neon','Cua vuông · Dải tăng tốc','#10214a','#203259','#68f6fb'],
 ['Sa mạc đỏ','Cua rộng · Hố cát lún','#ffc480','#d99454','#ffea98'],
 ['Đỉnh băng','Đường trơn · Ít hộp né','#94d5ff','#d9eeff','#46a3ff'],
 ['Miệng núi lửa','Khúc chữ S · Vũng dung nham','#702849','#392336','#ff6831'],
 ['Rừng mưa','Ngoằn ngoèo · Vũng bùn','#7fb8a4','#2f6a45','#b6ff7a'],
 ['Bờ biển','Đường nhanh · Nhiều dải tăng tốc','#7fdcff','#f3d99a','#ff7fb0'],
 ['Đèo núi','Cua tay áo · Đá lở','#ffb48a','#5b6b4a','#ffd23d'],
 ['Sân bay đêm','Đường băng dài · Gió phản lực','#0b1230','#26324a','#5ab8ff'],
 // Số cuối là kiểu cảnh vật mượn của đường khác.
 ['Hang pha lê','Hình chữ thập · Đường hơi trơn','#3b2a66','#5b4b8a','#7ef0ff',2],
 ['Đồng hoa','Lượn sóng mềm · Nhiều đà','#bfe3ff','#79b356','#ff9ecb',4]
]
// Mỗi đường: các góc [x, z, bán kính cua], số vòng, vật trên đường [vị trí theo phần vòng, x, loại], độ bám.
// Loại vật trên đường: 0 dải tăng tốc, 1 lún, 2 dung nham, 3 đá lở, 4 gió phản lực đẩy ngang.
const maps=[
 {path:[[-130,-90,26],[130,-90,26],[130,90,26],[45,90,26],[45,-10,26],[-45,-10,26],[-45,90,26],[-130,90,26]],laps:3,
  spots:[[.09,3,0],[.24,-3,0],[.5,0,0],[.72,3,0],[.93,-3,0]]},
 {path:[[-140,-70,45],[0,-110,60],[145,-60,40],[60,10,35],[140,100,34],[-20,110,60],[-60,30,40],[-145,60,30]],laps:3,
  spots:[[.12,-3.5,1],[.2,3,1],[.33,0,0],[.45,3.5,1],[.62,-2,1],[.7,3,0],[.86,2.5,1]]},
 {path:[[-150,-75,60],[150,-75,60],[150,80,60],[55,80,40],[0,20,40],[-55,80,40],[-150,80,60]],laps:3,spots:[[.08,0,0],[.55,-3,0]],grip:5},
 {path:[[-140,-100,28],[140,-100,28],[140,-40,28],[-60,-40,28],[-60,20,28],[140,20,28],[140,90,30],[-140,90,30]],laps:2,
  spots:[[.05,-3,2],[.13,3,2],[.18,0,0],[.31,-3.5,2],[.36,3,2],[.5,0,2],[.55,-4,0],[.72,3,2],[.8,-3,2],[.9,0,0]]},
 {path:[[-150,-80,30],[-70,-110,30],[-20,-30,28],[50,-110,28],[145,-85,30],[105,0,30],[145,95,28],[45,55,30],[-25,110,30],[-70,25,28],[-150,85,28]],laps:3,
  spots:[[.09,3,1],[.21,-3,1],[.34,0,0],[.47,3,1],[.6,-3,1],[.73,2,0],[.88,-2.5,1]]},
 {path:[[-160,-60,50],[0,-105,95],[160,-60,50],[160,65,50],[0,25,95],[-160,65,50]],laps:3,
  spots:[[.05,-3.5,0],[.17,3.5,0],[.3,0,0],[.44,-3.5,0],[.58,3.5,0],[.7,0,0],[.82,-3.5,0],[.93,3.5,0]]},
 {path:[[-150,110,30],[-150,-100,30],[-90,-110,29],[-90,40,29],[-30,55,29],[-30,-95,29],[30,-110,29],[30,40,29],[90,55,29],[90,-100,29],[150,-110,29],[150,110,30]],laps:2,
  spots:[[.05,0,0],[.15,3,3],[.24,-3.5,3],[.32,3,3],[.4,0,0],[.49,-3,3],[.58,3.5,3],[.67,-3,3],[.78,0,0],[.9,3,3]]},
 {path:[[-155,-130,45],[155,-130,45],[155,-40,30],[10,20,30],[155,80,30],[155,140,28],[-155,140,45],[-85,5,60]],laps:2,
  spots:[[.04,-3,0],[.08,3,0],[.12,-3,0],[.24,0,4],[.38,0,4],[.5,-3,0],[.55,3,0],[.6,-3,0],[.76,0,4],[.9,0,0]]},
 {path:[[-55,-140,28],[55,-140,28],[55,-55,28],[150,-55,28],[150,55,28],[55,55,28],[55,140,28],[-55,140,28],[-55,55,28],[-150,55,28],[-150,-55,28],[-55,-55,28]],laps:3,
  spots:[[.06,0,0],[.2,3,0],[.35,-3,0],[.52,0,0],[.68,3,0],[.86,-3,0]],grip:6},
 {path:[[0,-145,50],[75,-95,50],[150,-50,45],[105,30,50],[100,125,45],[0,95,50],[-100,125,45],[-105,30,50],[-150,-50,45],[-75,-95,50]],laps:3,
  spots:[[.04,-3,0],[.15,3,0],[.27,0,0],[.41,-3,1],[.55,3,0],[.7,0,0],[.84,-3,0],[.94,3,0]]}
]
export const cars=[
 ['Sóng xanh','#24ddee',0,44,22,1],
 ['Nắng hạ','#ffce35',0,42,27,1.12],
 ['Báo đỏ','#ff466a',2,47,19,.96],
 ['Cực quang','#9df85a',5,45,24,1.15],
 ['Tinh vân','#c491ff',9,48,22,1.03],
 ['Bóng đêm','#6277ff',14,49,20,1.08]
]
export const items=['Tên lửa','Vệt dầu','Khiên','Bình Nitro']
export const points=[25,18,15,12,10,8,6,4]
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const paths=new Map()
// Đường tự vẽ nằm ở số OWN, không có trong `tracks`. Phòng online gửi kèm mã bản vẽ; cùng mã thì khỏi dựng lại.
export const OWN=tracks.length
export const themeOf=id=>id===OWN?maps[OWN].theme:id
export const trackOf=id=>id===OWN?[maps[OWN].name,...tracks[themeOf(id)].slice(1)]:tracks[id]
let laid=''
export function setOwn({name,theme,path,marks},code=''){
 if(code&&code===laid)return
 laid=code
 maps[OWN]={name,theme,path,grip:maps[theme].grip,laps:1,spots:[]}
 paths.delete(OWN)
 const list=road(OWN),xs=path.map(p=>p[0]),zs=path.map(p=>p[1])
 const mx=(Math.min(...xs)+Math.max(...xs))/2,mz=(Math.min(...zs)+Math.max(...zs))/2
 maps[OWN].laps=clamp(Math.round(1400/list.length),1,4)
 maps[OWN].spots=marks.map(([x,z,side,kind])=>{
  const far=list.map(p=>Math.hypot(p.x-x+mx,p.z-z+mz))
  return [far.indexOf(Math.min(...far))/list.length,side,kind]
 })
}
// Nối các góc bằng đoạn thẳng và cung tròn rồi chia đều từng mét.
function build(id){
 const {path}=maps[id],n=path.length,pts=[]
 const xs=path.map(p=>p[0]),zs=path.map(p=>p[1])
 const mx=(Math.min(...xs)+Math.max(...xs))/2,mz=(Math.min(...zs)+Math.max(...zs))/2
 const unit=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
 const start=[(path[0][0]+path[1][0])/2,(path[0][1]+path[1][1])/2]
 pts.push(start)
 for(let k=1;k<=n;k++){
  const c=path[k%n],u=unit(path[k-1],c),v=unit(c,path[(k+1)%n])
  const angle=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]),cut=c[2]*Math.tan(Math.abs(angle)/2)
  for(let j=0;j<=24;j++){
   const f=j/24,w=Math.abs(angle)*f,s=Math.sign(angle),along=c[2]*Math.sin(w),side=c[2]*(1-Math.cos(w))*s
   pts.push([c[0]-u[0]*cut+u[0]*along-u[1]*side,c[1]-u[1]*cut+u[1]*along+u[0]*side])
  }
 }
 pts.push(start)
 const len=[0]
 for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
 const lap=Math.round(len.at(-1)),scale=lap/len.at(-1)
 let j=1
 return Array.from({length:lap},(_,d)=>{
  while(len[j]*scale<=d&&j<pts.length-1)j++
  const f=(d/scale-len[j-1])/(len[j]-len[j-1]),p=pts[j-1],q=pts[j]
  return {x:(p[0]+(q[0]-p[0])*f-mx)*scale,z:(p[1]+(q[1]-p[1])*f-mz)*scale}
 })
}
function road(id){
 if(!paths.has(id))paths.set(id,build(id))
 return paths.get(id)
}
export const lapOf=id=>road(id).length
export const lapsOf=id=>maps[id].laps
export const finishOf=id=>lapOf(id)*lapsOf(id)
export const spots=id=>maps[id].spots.map(([f,x,kind])=>({d:Math.round(f*lapOf(id)),x,kind}))
export function track(id,d,offset=0){
 const list=road(id),lap=list.length,s=((d%lap)+lap)%lap,i=Math.floor(s),a=list[i],b=list[(i+1)%lap]
 const dx=b.x-a.x,dz=b.z-a.z
 return {x:a.x+(s-i)*dx-offset*dz,z:a.z+(s-i)*dz+offset*dx,dx,dz}
}
// Khoảng cách từ một điểm tới tim đường gần nhất, để cây và nhà không mọc giữa đường.
export function away(id,x,z){
 return Math.sqrt(road(id).reduce((n,p,i)=>i%5?n:Math.min(n,(p.x-x)**2+(p.z-z)**2),Infinity))
}
export function bend(id,d){
 const a=track(id,d-6),b=track(id,d+6)
 return a.dx*b.dz-a.dz*b.dx
}
export function create(id,users,skill=2){
 const lap=lapOf(id),rows=Math.round(lap/110)
 const drivers=users.map(({name,car,bot},i)=>({name,car,bot:!!bot,id:i,d:-Math.floor(i/2)*5,x:i%2?2:-2,v:0,side:0,nitro:45,boost:0,shield:0,spin:0,item:null,done:0,drift:false,driftTime:0,launchReady:false,notice:'',ttl:0}))
 return {id,drivers,time:-3,skill,end:false,oil:[],missiles:[],boxes:Array.from({length:rows},(_,i)=>({d:Math.round(lap*(i+.55)/rows),x:[-3,0,3,0][i%4],cool:0,turn:0})),limit:Math.round(finishOf(id)/24)}
}
export function race(id,car,skill){
 return create(id,[{name:'Bạn',car},...['Mây','Cam','Sóc','Bơ','Gió','Sấm','Nắng'].map((name,i)=>({name,car:(i+1+car)%cars.length,bot:true}))],skill)
}
// Chạy một mình tính giờ, không có vật phẩm.
export function trial(id,car){
 const g=create(id,[{name:'Bạn',car}])
 return {...g,boxes:[],trial:true}
}
export function order(g){
 return g.drivers.slice().sort((a,b)=>Number(!!a.left)-Number(!!b.left)||(a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:b.d-a.d))
}
// Xe chưa về đích được ghi số âm và không có điểm.
export const placing=g=>order(g).map(p=>p.done?p.id:-1-p.id)
export function cupTable(results){
 const scores=Array(8).fill(0)
 results.forEach(ids=>ids.forEach((id,i)=>{if(id>=0)scores[id]+=points[i]}))
 const last=results.at(-1).map(id=>id<0?-1-id:id)
 return scores.map((score,id)=>({score,id})).sort((a,b)=>b.score-a.score||last.indexOf(a.id)-last.indexOf(b.id))
}
function notice(p,text){p.notice=text;p.ttl=1.45}
function strike(p){
 if(p.shield>0){p.shield=0;notice(p,'Khiên đã chặn!');return}
 p.v*=.44;p.spin=.82;p.boost=0;notice(p,'Trượt bánh!')
}
function use(g,p){
 if(p.item===null)return
 if(p.item===0){
  const target=order(g).reverse().find(q=>q.id!==p.id&&!q.done&&!q.left&&q.d>=p.d)
  if(!target){notice(p,'Chưa có xe phía trước');return}
  g.missiles.push({target:target.id,d:p.d+2,x:p.x})
 }else if(p.item===1)g.oil.push({d:p.d-3,x:p.x,life:10,owner:p.id})
 else if(p.item===2)p.shield=5
 else p.nitro=100
 notice(p,items[p.item]);p.item=null
}
function drive(g,p,key,dt){
 if(p.done||p.left)return
 const [, , ,max,acc,grip]=cars[p.car],curve=bend(g.id,p.d),lap=lapOf(g.id),here=((p.d%lap)+lap)%lap,marks=spots(g.id)
 const lane=clamp(curve*1.9,-2.8,2.8)
 if(p.bot){
  const box=g.boxes.find(o=>!o.cool&&o.d-here>0&&o.d-here<38)
  const spot=marks.find(o=>o.kind!==4&&o.d-here>-2&&o.d-here<32)
  const ahead=Math.abs(bend(g.id,p.d+16))
  const line=spot?spot.kind?spot.x>0?spot.x-4.6:spot.x+4.6:spot.x:box&&p.item===null?box.x:lane+Math.sin(p.d*.032+p.id)*2.2
  key={dir:clamp((line-p.x)*.65,-1,1),drift:Math.abs(curve)>.23,brake:p.v>24&&ahead*p.v*.52>12.5*grip,boost:p.nitro>75&&ahead<.2,item:p.item!==null}
 }
 for(const k of ['spin','shield','boost','ttl'])p[k]=Math.max(0,p[k]-dt)
 if(key.item&&!p.spin)use(g,p)
 if(key.boost&&p.nitro>=25&&!p.spin&&!p.boost){p.nitro-=25;p.boost=1.25}
 const steer=p.spin?0:key.dir||0
 const wasDrift=p.drift
 p.drift=!!(key.drift&&steer&&p.v>18&&!p.spin)
 if(p.drift)p.driftTime=(p.driftTime||0)+dt
 else if(wasDrift&&p.driftTime>0){
  if(p.driftTime>=1.6){p.boost=Math.max(p.boost,1.35);notice(p,'🔥 Siêu Mini-Turbo!')}
  else if(p.driftTime>=.75){p.boost=Math.max(p.boost,.75);notice(p,'⚡ Mini-Turbo!')}
  p.driftTime=0
 }
 const target=steer*11*grip*(p.drift?1.25:1)-curve*p.v*.52
 p.side+=(target-p.side)*dt*(p.drift?4:maps[g.id].grip||10)
 p.x=clamp(p.x+p.side*dt,-7.5,7.5)
 if(p.drift)p.nitro=Math.min(100,p.nitro+dt*(8+Math.abs(curve)*32))
 const limit=max*(p.bot?[0,.71,.87,1][g.skill]*(.97+.01*p.id):1)*(p.boost?1.44:1)*(p.drift?.94:1)*(Math.abs(p.x)>6.7?.54:1)*(marks[p.on]?.kind===1?.5:1)
 p.v=clamp(p.v+dt*(key.brake?-44:p.v>limit?-38:acc*(p.boost?2:1)),0,75)
 p.d+=p.v*dt
 const on=marks.findIndex(o=>Math.abs(here-o.d)<3.2&&Math.abs(p.x-o.x)<(o.kind===4?8:2.5))
 if(on>=0&&on!==p.on){
  const kind=marks[on].kind
  if(!kind){p.boost=Math.max(p.boost,.9);notice(p,'Tăng tốc!')}
  else if(kind===1)notice(p,'Lún bánh!')
  else if(kind===4){p.side+=on%2?17:-17;notice(p,'Gió phản lực!')}
  else strike(p)
 }
 p.on=on
 for(const [i,box] of g.boxes.entries()){
  if(!box.cool&&p.item===null&&Math.abs(p.d%lap-box.d)<1.7&&Math.abs(p.x-box.x)<2.25){
   p.item=(box.turn++ + p.id+i+g.id)%4
   box.cool=2;notice(p,'+ '+items[p.item])
  }
 }
 for(const o of g.oil){
  const gap=Math.abs(p.d-o.d)%lap
  if(o.life>0&&p.id!==o.owner&&Math.min(gap,lap-gap)<1.7&&Math.abs(p.x-o.x)<2){strike(p);o.life=0}
 }
 if(p.d>=finishOf(g.id)){p.done=g.time;p.d=finishOf(g.id);p.v=0;g.limit=Math.min(g.limit,g.time+18)}
}
function tick(g,keys,dt){
 const prev=g.time
 g.time+=dt
 if(g.time<0){
  // Boost Start: bấm Space/Nitro đúng nhịp 0.55s cuối trước khi xuất phát.
  for(const p of g.drivers){
   const k=keys[p.id]||{}
   if(!p.bot&&(k.drift||k.boost)&&g.time>=-.55)p.launchReady=true
  }
  return
 }
 if(prev<0){
  for(const p of g.drivers)if(p.launchReady){
   p.launchReady=false;p.boost=Math.max(p.boost,1.15);p.v=20;notice(p,'⚡ Xuất phát hoàn hảo!')
  }
 }
 for(const b of g.boxes)b.cool=Math.max(0,b.cool-dt)
 for(const p of g.drivers)drive(g,p,keys[p.id]||{},dt)
 for(const a of g.drivers)for(const b of g.drivers){
  if(a.id>=b.id||a.left||b.left||a.done||b.done)continue
  const lap=lapOf(g.id),gap=Math.abs(a.d-b.d)%lap
  if(Math.min(gap,lap-gap)>3.75||Math.abs(a.x-b.x)>=2.2)continue
  const sign=a.x<b.x?-1:1
  const middle=clamp((a.x+b.x)/2,-6.4,6.4)
  a.x=middle+sign*1.1;b.x=middle-sign*1.1
  a.side=sign*3;b.side=-sign*3
 }
 for(const m of g.missiles){
  const q=g.drivers[m.target]
  m.d+=dt*95;m.x+=(q.x-m.x)*dt*10
  if(m.d>=q.d){if(!q.done&&!q.left)strike(q);m.dead=true}
 }
 g.missiles=g.missiles.filter(m=>!m.dead)
 g.oil=g.oil.filter(o=>(o.life-=dt)>0)
 if(g.time>=g.limit||g.drivers.every(p=>p.left||p.done))g.end=true
}
export function advance(g,keys,seconds){
 while(seconds>0&&!g.end){
  const dt=Math.min(1/60,seconds)
  tick(g,keys,dt);seconds-=dt
 }
}

