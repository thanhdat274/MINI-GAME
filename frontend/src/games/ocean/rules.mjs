export const maps=[
 ['Rạn ngọc','San hô nông · Nhiều cá nhỏ','#39dcd9','#116895','#123d63'],
 ['Vịnh hoàng hôn','Dòng hải lưu · Cá mập săn mồi','#f296af','#75479c','#302f69'],
 ['Vực phát sáng','Sứa độc dày đặc · Thêm 50% điểm','#336fbb','#153a72','#111731'],
 ['Đại dương mở','Rộng gấp 4 · Cá mập ẩn nấp','#4fb7ea','#17639b','#0c2f5c'],
 ['Biển băng','Bơi trượt theo đà · Tảng băng chắn đường','#d8f4ff','#5aa3cf','#1f4c7d']
]
// Tảng băng ở Biển băng: [x, y, bán kính], không ai bơi xuyên qua được.
export const floes=[[215,150,44],[745,150,44],[215,450,44],[745,450,44],[480,120,34],[480,480,34]]
// Phòng online đông thì biển rộng ra: 2–4 người giữ cỡ gốc, 5–10 rộng gần gấp đôi, 11–20 rộng hơn gấp ba.
export const spread=n=>n<5?1:n<11?1.4:1.8
export const floesOf=g=>g.w===W?floes:floes.map(([x,y,r])=>[x*g.w/W,y*g.h/H,r*Math.sqrt(g.w/W)])
function bump(g,o){
 if(g.map!==4)return
 for(const [x,y,r] of floesOf(g)){
  const d=Math.hypot(o.x-x,o.y-y)||.01,min=r+o.r*.8
  if(d>=min)continue
  const a=(o.x-x)/d,b=(o.y-y)/d,v=o.vx*a+o.vy*b
  o.x=x+a*min;o.y=y+b*min
  if(v<0){const k=o.kind==='fish'||o.kind==='jelly'?2:1;o.vx-=a*v*k;o.vy-=b*v*k}
 }
}
export const species=[
 ['Cá hề','Tăng tốc',0,'#ffa538'],
 ['Cá thiên thần','Khiên bảo vệ',100,'#48ddff'],
 ['Cá đèn lồng','Hút cá nhỏ',300,'#ed96ff']
]
export const W=960,H=600
// Vô tận: lớn tới cấp 12, đủ lớn thì ăn được cả cá mập và cá voi sát thủ.
export const level=p=>Math.min(p.max||6,1+Math.floor(p.food/5))
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// Đồng bộ các lần hồi sinh khi máy chủ tính lại từ cùng trạng thái phòng.
function random(g){
 g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0
 return g.seed/4294967296
}
const BOSS=999
function npc(g,i){
 const {w,h}=g
 if(i===BOSS){
  const p=g.players[0]
  return {id:i,wait:0,r:72,kind:'boss',x:p.x<w/2?w-80:80,y:p.y<h/2?h-80:80,vx:0,vy:0}
 }
 const shark=i<2+(g.map===1?2:g.map===3?5:0)
 const jelly=!shark&&i<(g.map===2?11:g.map===3?10:6)
 const r=shark?49:jelly?18:i%3===0?18+Math.floor(random(g)*21):7+Math.floor(random(g)*8)
 const angle=random(g)*6.28
 const speed=shark?88:jelly?21:32+random(g)*43
 return {id:i,wait:0,r,kind:shark?'shark':jelly?'jelly':'fish',x:r+random(g)*(w-r*2),y:r+random(g)*(h-r*2),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed*.6}
}
export function create(map,users,online=false,endless=false){
 const wide=online?spread(users.length):1,big=(map===3?2:1)*wide
 const g={w:W*big,h:H*big,endless,seed:Math.floor(Math.random()*4294967296),map,online,time:0,end:false,players:[],sea:[]}
 g.players=users.map(({name,skin},i)=>({
  name,skin,x:(online?100+(i%5)*190:480)*big,y:(online?90+Math.floor(i/5)*140:300)*big,...endless&&{max:12},
  dx:0,dy:0,vx:0,vy:0,r:18,food:0,score:0,lives:3,safe:3,skill:0,cool:0
 }))
 g.sea=Array.from({length:Math.min(150,Math.round((map===3?110:online?80:58)*wide))},(_,i)=>npc(g,i))
 if(!online)Object.assign(g.sea[map===3?12:7],{kind:'fish',x:480*big+70,y:300*big,vx:24,vy:0,r:9})
 return g
}
export function control(g,i,dx,dy,use){
 const p=g.players[i]
 if(g.end||!p||p.left)return
 const n=Math.max(1,Math.hypot(dx,dy))
 p.dx=dx/n;p.dy=dy/n
 if(use&&p.cool<=0){
  p.skill=[2,3,3][p.skin]
  p.cool=[7,12,10][p.skin]
 }
}
export const edible=(g,p,f)=>p.r>f.r&&(f.kind==='fish'||!!g.endless&&f.kind!=='jelly')
function eat(g,p,value){
 p.gain=Math.round(value*(g.map===2?1.5:1))
 p.at=g.time
 p.score+=p.gain
 p.food++;p.r=18+5*(level(p)-1)
 if(!g.online&&!g.endless&&level(p)===6){g.end=true;g.won=true}
}
function hurt(g,p,cause){
 if(p.safe>0||p.left||(p.skin===1&&p.skill>0))return false
 p.safe=3;p.skill=0;p.cause=cause
 if(!g.online&&--p.lives<=0){g.end=true;return true}
 p.x=80+random(g)*(g.w-160);p.y=80+random(g)*(g.h-160)
 p.vx=p.vy=0
 if(g.online){p.food=Math.floor(p.food/2);p.r=18+5*(level(p)-1)}
 return true
}
function step(g,dt){
 g.time+=dt
 if(g.online&&g.time>=120){g.end=true;return}
 if(g.endless&&!g.boss&&g.time>=45){g.boss=true;g.sea.push(npc(g,BOSS))}
 for(const p of g.players){
  if(p.left)continue
  for(const key of ['safe','skill','cool'])p[key]=Math.max(0,p[key]-dt)
  const speed=(174-p.r*.7)*(p.skin===0&&p.skill>0?1.85:1)
  const flow=g.map===1?38*Math.sin(g.time+p.y/70):0
  const grip=g.map===4?2.2:10 // Biển băng: quán tính lớn, khó dừng và khó đổi hướng.
  p.vx+=(p.dx*speed+flow-p.vx)*dt*grip
  p.vy+=(p.dy*speed-p.vy)*dt*grip
  p.x+=p.vx*dt;p.y+=p.vy*dt;bump(g,p)
  p.x=clamp(p.x,p.r,g.w-p.r)
  p.y=clamp(p.y,p.r,g.h-p.r)
 }
 for(const f of g.sea){
  if(f.wait>0){
   f.wait-=dt
   if(f.wait<=0)Object.assign(f,npc(g,f.id))
   continue
  }
  if(f.kind==='shark'||f.kind==='boss'){
   const pace=f.kind==='boss'?118:110
   let target,nearest=f.kind==='boss'?340:205
   for(const p of g.players){
    if(p.left||p.safe>0)continue
    const d=distance(f,p)
    if(d<nearest){target=p;nearest=d}
   }
   if(target&&nearest>0){
    f.vx+=((target.x-f.x)/nearest*pace-f.vx)*dt*2
    f.vy+=((target.y-f.y)/nearest*pace-f.vy)*dt*2
   }
  }
  f.x+=f.vx*dt;f.y+=f.vy*dt;bump(g,f)
  if(f.x<f.r||f.x>g.w-f.r)f.vx*=-1
  if(f.y<f.r||f.y>g.h-f.r)f.vy*=-1
  f.x=clamp(f.x,f.r,g.w-f.r);f.y=clamp(f.y,f.r,g.h-f.r)
  for(const p of g.players){
   if(p.left)continue
   const d=distance(f,p),small=edible(g,p,f)
   if(small&&p.skin===2&&p.skill>0&&d<165){
    f.x+=(p.x-f.x)*dt*4;f.y+=(p.y-f.y)*dt*4
   }
   if(d>(p.r+f.r)*.79)continue
   if(small){eat(g,p,f.kind==='boss'?500:f.kind==='shark'?150:f.r*2);f.wait=f.kind==='boss'?20:1.5}
   else if(f.kind!=='fish'||f.r>p.r)hurt(g,p,f.kind==='boss'?'Cá voi sát thủ':f.kind==='shark'?'Cá mập':f.kind==='jelly'?'Sứa độc':'Cá lớn')
   if(g.end)return
   if(f.wait>0)break
  }
 }
 if(g.online){
  for(const a of g.players)for(const b of g.players){
   if(a.left||b.left||a.safe>0||a.r<=b.r)continue
   if(distance(a,b)<(a.r+b.r)*.8&&hurt(g,b,a.name))eat(g,a,100)
  }
 }
}
export function advance(g,seconds){
 while(seconds>0&&!g.end){
  const dt=Math.min(1/30,seconds)
  step(g,dt);seconds-=dt
 }
}
export const ranking=g=>g.players.filter(p=>!p.left).sort((a,b)=>b.score-a.score)
