export const skins=[
 ['Gấu đào','#ff6c82',0],['Thỏ bạc hà','#24d5b2',1],['Mèo nắng','#ffb930',3],['Rồng tím','#995aff',6],['Cá mập','#409aff',10],['Vua sao','#ffcf31',15]
]
export const courses=[
 ['Bến mây','hammer','tiles','ball','bridge','hammer','tiles'],
 ['Đảo kẹo','bridge','ball','hammer','tiles','bridge','ball','hammer'],
 ['Đỉnh cầu vồng','tiles','hammer','ball','bridge','tiles','ball','hammer','bridge'],
 ['Vịnh san hô','ball','tiles','hammer','ball','bridge','tiles'],
 ['Đồi hoa đào','hammer','hammer','bridge','tiles','ball','tiles','bridge'],
 ['Sa mạc vàng','bridge','tiles','hammer','tiles','ball','hammer','ball'],
 ['Lâu đài đêm','ball','bridge','hammer','tiles','ball','hammer','tiles','bridge']
]
// Ba đường của một ván: chọn ngẫu nhiên, không trùng, đường dài hơn để vòng sau.
export function pickMap(rand=Math.random){
 const all=courses.map((_,i)=>i),map=[]
 while(map.length<3)map.push(...all.splice(Math.floor(rand()*all.length),1))
 return map.sort((a,b)=>courses[a].length-courses[b].length)
}
// Phòng mở từ bản cũ chưa có map thì chạy ba đường đầu.
export const courseOf=g=>g.map?.[g.round]??g.round
const plan=list=>list.map((kind,i)=>({kind,z:18*(i+1),i})).filter(o=>o.kind)
export const obstacles=courses.map(c=>plan(c.slice(1)))
// Đường tự vẽ nằm ở số OWN, không có trong `courses` nên không bao giờ bị chọn ngẫu nhiên.
export const OWN=courses.length
let own={theme:0,list:[]}
export function setOwn(course){own=course;obstacles[OWN]=plan(course.list)}
export const themeOf=r=>r===OWN?own.theme:r
export const nameOf=r=>r===OWN?'Đường tự vẽ':courses[r][0]
export const length=r=>(r===OWN?own.list.length+1:courses[r].length)*18
export const tilt=(o,t)=>Math.sin(t*3+o.i)*.21
export const roll=(o,t)=>Math.sin(t*1.9+o.i)*6
export const spin=(o,t)=>t*2.55+o.i
export const tile=(o,t,lane)=> (t+lane*1.11+o.i+9)%3.3
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function round(g,ids,now){
 g.round++
 g.phase='race';g.begin=now+3000;g.at=now;g.time=0;g.order=[]
 g.limit=g.round===2?1:Math.ceil(ids.length*.55)
 g.runners=ids.map((i,j)=>({i,x:(j%5-2)*2.4,lane:j%5-2,z:-Math.floor(j/5)*1.25,y:0,vy:0,falls:0,stun:0,jump:0,dive:0,diving:0,dived:false}))
}
export function start(n,now,bots=[],match=1,rand=Math.random){
 if(!Number.isInteger(n)||n<6||n>30)throw Error('Cần 6–30 vận động viên.')
 const g={round:-1,bots,match,map:pickMap(rand)}
 round(g,Array.from({length:n},(_,i)=>i),now)
 return g
}
// Một vòng duy nhất trên đường tự vẽ, chạy tới khi mọi người chơi về đích hoặc hết giờ.
export function startOwn(n,now,bots=[],match=1){
 const g={round:1,bots,match,map:[OWN,OWN,OWN],own:true}
 round(g,Array.from({length:n},(_,i)=>i),now)
 g.limit=n
 return g
}
export function input(g,i,lane,jump,dive=0){
 const b=g.runners.find(b=>b.i===i)
 if(!b||g.phase!=='race'||b.done||!Number.isInteger(lane)||Math.abs(lane)>2||!Number.isSafeInteger(jump)||jump<0)return false
 b.lane=lane
 if(jump>b.jump){
  b.jump=jump
  if(b.y===0&&!b.stun&&g.time>0){b.vy=10.4;b.dived=false}
 }
 if(Number.isSafeInteger(dive)&&dive>(b.dive||0)){
  b.dive=dive
  if(b.y>0&&!b.stun&&!b.dived&&g.time>0){b.dived=true;b.diving=7;b.vy=Math.max(b.vy,2.4)}
 }
 return true
}
function run(g,b){
 if(b.stun){b.stun--;b.diving=0;return}
 const t=g.time,ai=g.bots.includes(b.i)
 const baseSpeed=ai?6.35+((b.i*73+g.round*13)%20)*.075:8.15
 const speed=b.diving>0?baseSpeed*1.55:baseSpeed
 if(b.diving>0)b.diving--
 const o=obstacles[courseOf(g)].find(o=>Math.abs(o.z-b.z)<9)
 if(ai&&o){
  const d=o.z-b.z
  if(o.kind==='bridge')b.lane=0
  if(o.kind==='ball'&&d>5)b.lane=roll(o,t+d/speed)>0?-2:2
  if(o.kind==='hammer'&&d>5)b.lane=Math.sin(spin(o,t+d/speed))>0?1:-1
  if(d>3.15&&d<3.6&&b.y===0&&(b.i+o.i+b.falls)%5!==0)b.vy=10.4
 }
 b.x+=clamp((b.lane*2.4-b.x)*.5,-.46,.46)
 b.z+=speed*.05
 b.y=Math.max(0,b.y+b.vy*.05-.026)
 b.vy=b.y?b.vy-1.04:0
 if(b.y===0){b.dived=false;b.diving=0}
 if(!o)return
 const d=o.z-b.z
 let hit=false
 if(o.kind==='hammer'){
  const a=spin(o,t)
  hit=b.y<1.05&&(Math.abs(b.x*Math.sin(a)-d*Math.cos(a))<.72&&Math.hypot(b.x,d)<5.95||Math.hypot(b.x,d)<.83)
 }
 if(o.kind==='ball')hit=Math.hypot(b.x-roll(o,t),d,b.y-.8)<2.05
 if(o.kind==='bridge'&&Math.abs(d)<5&&b.y===0){
  b.x-=tilt(o,t)*.86
  hit=Math.abs(b.x)>3.5
 }
 if(o.kind==='tiles'&&Math.abs(d)<2.6&&b.y===0)hit=tile(o,t,Math.round(b.x/2.4))>2.25
 if(hit){
  b.falls++;b.stun=16+(ai?(b.i+b.falls*7)%14:0);b.z=o.z-8;b.y=0;b.vy=0
  if(o.kind==='bridge')b.lane=0
 }
}
export function rank(g){
 return [...g.runners].sort((a,b)=>(a.done||99)-(b.done||99)||b.z-a.z||a.i-b.i)
}
export function advance(g,now){
 if(g.phase==='end'||now<g.at+50)return false
 if(g.phase==='break'){
  if(now<g.until)return false
  round(g,g.order,now);return true
 }
 if(now<g.begin)return false
 g.at=Math.max(g.at,g.begin)
 while(g.at+50<=now){
  g.at+=50;g.time=(g.at-g.begin)/1000
  for(const b of g.runners)if(!b.done)run(g,b)
  for(const b of rank(g))if(!b.done&&b.z>=length(courseOf(g))&&g.order.length<g.limit){
   g.order.push(b.i);b.done=g.order.length
   if(g.own)b.time=g.time
  }
  if(g.order.length>=g.limit||g.time>=48||g.own&&g.runners.some(b=>!g.bots.includes(b.i))&&g.runners.every(b=>b.done||g.bots.includes(b.i))){
   if(g.order.length<g.limit)g.order=rank(g).slice(0,g.limit).map(b=>b.i)
   if(g.round===2){g.phase='end';g.winner=g.order[0]}
   else{g.phase='break';g.until=now+3500}
   break
  }
 }
 return true
}
