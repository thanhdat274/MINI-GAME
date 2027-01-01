import {weekOf,ruleOf} from '../../weekly.mjs'
export const weapons=[
 // Tên, loại, sát thương, hồi chiêu, số đạn, hiệu ứng
 ['Súng lục','shot',19,.38,1,'crit'],
 ['Tiểu liên','shot',9,.16,1,'fast'],
 ['Súng máy','shot',7,.21,2,'fast'],
 ['Súng ổ xoay','shot',38,.65,1,'push'],
 ['Súng săn','fan',15,.75,5,'push'],
 ['Nỏ liên thanh','fan',17,.48,3,'pierce'],
 ['Phi tiêu băng','fan',17,.62,4,'ice'],
 ['Súng hai nòng','fan',25,.95,7,'crit'],
 ['Súng ngắm','beam',62,.92,1,'pierce'],
 ['Laser đỏ','beam',25,.46,1,'fire'],
 ['Tia cực hàn','beam',37,.66,1,'ice'],
 ['Pháo điện từ','beam',95,1.42,1,'push'],
 ['Bazooka','blast',57,1.1,1,'push'],
 ['Lựu đạn băng','blast',40,.95,1,'ice'],
 ['Pháo lửa','blast',42,.91,1,'fire'],
 ['Súng phóng mìn','blast',29,.62,1,'crit'],
 ['Cuộn Tesla','chain',21,.66,4,'fast'],
 ['Sét băng','chain',27,.84,4,'ice'],
 ['Sấm sét','chain',46,1,3,'crit'],
 ['Xung điện','chain',16,.48,5,'push'],
 ['Lưỡi cưa','ring',54,.49,1,'push'],
 ['Vòng lửa','ring',62,.68,1,'fire'],
 ['Lốc băng','ring',49,.52,1,'ice'],
 ['Búa địa chấn','ring',105,.95,1,'push']
]
export const types={shot:'Bắn thẳng',fan:'Tỏa đạn',beam:'Tia xuyên',blast:'Nổ diện rộng',chain:'Lan điện',ring:'Cận chiến'}
export const traits={crit:'Chí mạng',fast:'Liên thanh',push:'Đẩy lùi',pierce:'Xuyên mục tiêu',fire:'Thiêu đốt',ice:'Làm chậm'}
export const skills=[
 ['Hỏa lực','Tăng 30% sát thương'],['Nạp nhanh','Tăng 25% tốc độ đánh'],['Giày nhẹ','Tăng 15% tốc độ chạy'],
 ['Sinh lực','Thêm 30 máu tối đa và hồi 50 máu'],['Giáp thép','Giảm sát thương nhận vào'],['Hồi phục','Hồi thêm 1,5 máu mỗi giây'],
 ['Đạn nổ','Mỗi đòn gây thêm sát thương vùng'],['Tê cóng','Đòn đánh làm chậm zombie'],['Hút máu','Hạ zombie hồi thêm 2 máu'],
 ['Tiến hóa vũ khí','Sát thương thêm 60%, nhiều đạn và tầm đánh rộng hơn']
]
// Vật cản là hình tròn [x, y, bán kính] để zombie luôn trượt qua được. pools: vũng axit, barrels: thùng nổ.
export const maps=[
 {name:'Bãi đỗ xe',note:'Rộng, ít vật cản',rocks:[[215,165,34],[690,410,34]],pools:[],barrels:[]},
 {name:'Nghĩa trang',note:'Zombie chui lên từ mộ',rocks:[[180,130,24],[450,120,24],[720,130,24],[270,290,24],[630,290,24],[180,450,24],[450,460,24],[720,450,24]],pools:[],barrels:[],graves:true},
 {name:'Nhà máy',note:'Bắn thùng dầu để nổ',rocks:[[300,185,46],[600,185,46],[300,395,46],[600,395,46]],pools:[],barrels:[[450,150],[450,430],[170,290],[730,290],[120,100],[780,480]]},
 {name:'Phòng thí nghiệm',note:'Tránh vũng axit',rocks:[[450,150,38],[450,430,38],[130,290,30],[770,290,30]],pools:[[260,170,58],[640,170,58],[260,410,58],[640,410,58]],barrels:[]},
 {name:'Bệnh viện',note:'Đứng trong ô ✚ để hồi máu',rocks:[[300,120,32],[600,120,32],[300,460,32],[600,460,32],[130,290,28],[770,290,28]],pools:[],barrels:[],heal:[[180,150,46],[720,430,46]]},
 {name:'Nhà ga',note:'Tàu lao qua, tránh đường ray',rocks:[[200,90,28],[450,90,28],[700,90,28],[200,440,30],[450,470,30],[700,440,30]],pools:[],barrels:[],rail:200}
]
export const levels=[['Thường',1,1],['Khó',1.4,1.25],['Ác mộng',1.9,1.6]]
export const loots=[['Cứu thương','✚','#5dff9b'],['Bom','✸','#ff8b52'],['Cuồng nộ','⚡','#ffe25d']]
// Năm loại trùm lần lượt xuất hiện.
export const bosses=['Trùm đạn','Trùm húc','Trùm gọi bầy','Trùm khiên thép','Bóng ma']
// Luật của thử thách tuần: [biểu tượng, tên, mô tả, thay đổi].
export const weeklyRules=[
 ['🧟','Bầy đàn','Zombie đông gấp rưỡi nhưng ít máu hơn',{count:1.5,hp:.65}],
 ['💨','Cuồng chạy','Zombie chạy nhanh hơn 30%, bạn đánh mạnh hơn 25%',{speed:1.3,power:1.25}],
 ['💔','Mong manh','Chỉ có 60 máu nhưng đòn đánh mạnh gấp rưỡi',{life:60,power:1.5}],
 ['👹','Trùm nối trùm','Cứ hai đợt lại có trùm, máu trùm còn 70%',{every:2,boss:.7}],
 ['🏜️','Khan hiếm','Không rơi đồ, không hồi máu giữa đợt, kinh nghiệm gấp rưỡi',{dry:true,xp:1.5}]
]
export const twist=g=>weeklyRules[g?.rule]?.[3]||{}
export const W=900,H=580,finalWave=12
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function random(g){
 g.seed=(1664525*g.seed+1013904223)>>>0
 return g.seed/4294967296
}
// Đẩy một nhân vật ra khỏi vật cản và mép sân.
export function place(g,o,r){
 for(const [x,y,n] of maps[g.map].rocks){
  const d=Math.hypot(o.x-x,o.y-y)||.01
  if(d<n+r){o.x=x+(o.x-x)*(n+r)/d;o.y=y+(o.y-y)*(n+r)/d}
 }
 o.x=clamp(o.x,r+2,W-r-2);o.y=clamp(o.y,r+2,H-r-2)
}
export const wading=(g,o)=>maps[g.map].pools.some(([x,y,r])=>Math.hypot(o.x-x,o.y-y)<r)
// Nhà ga: cứ 14 giây một chuyến tàu, báo trước 2 giây. x là giữa tàu, null khi chưa chạy.
export const railWidth=34,trainLength=300
export function train(g){
 const t=g.time%14
 return maps[g.map].rail===undefined||t<11?null:{warn:t<13,x:t<13?null:-trainLength/2+(t-13)*(W+trainLength)}
}
const railed=(g,o,r)=>{
 const at=train(g)
 return !!at&&!at.warn&&Math.abs(o.y-maps[g.map].rail)<railWidth+r*.6&&Math.abs(o.x-at.x)<trainLength/2+r
}
export const won=g=>g.phase==='win'||!!g.endless&&g.wave>finalWave
function wave(g){
 g.wave++;g.delay=.7
 g.remaining=Math.round((6+g.wave*2)*Math.ceil((g.players.filter(p=>!p.left).length+1)/2)*(twist(g).count||1))
 g.boss=g.wave%(twist(g).every||3)===0
}
// Ván của một tuần: ai mở cũng cùng bản đồ, cùng luật, cùng súng.
export const weekGame=(week=weekOf())=>({map:week%maps.length,gun:week*7%weapons.length,rule:ruleOf(weeklyRules,week),week})
export function create(users,{map=0,level=0,endless=false,rule,week}={}){
 const life=weeklyRules[rule]?.[3].life||100
 const g={...(weeklyRules[rule]?{rule,week}:{}),map,hard:level,endless,loot:[],barrels:maps[map].barrels.map(()=>0),players:users.map(({name,gun},i)=>({name,gun,x:W/2+(i-(users.length-1)/2)*50,y:H/2,hp:life,max:life,dx:0,dy:0,cool:0,angle:0,kills:0,guard:0,rage:0,revive:0,dashCd:0,stats:skills.map(()=>0)})),
  enemies:[],shots:[],fx:[],wave:0,time:0,phase:'play',level:1,xp:0,need:5,kills:0,serial:0,seed:week===undefined?Math.floor(Math.random()*4294967296):week*2654435761>>>0}
 wave(g);return g
}
export function dash(g,i){
 const p=g.players[i]
 if(!p||p.hp<=0||p.left||g.phase!=='play'||(p.dashCd||0)>0)return false
 const len=Math.hypot(p.dx,p.dy)
 const ux=len>.05?p.dx/len:Math.cos(p.angle||0),uy=len>.05?p.dy/len:Math.sin(p.angle||0)
 fx(g,'burst',p,p,28,'#7dd3fc')
 p.x+=ux*88;p.y+=uy*88;place(g,p,16)
 p.guard=Math.max(p.guard,.35);p.dashCd=3.2
 fx(g,'burst',p,p,22,'#ffffff')
 return true
}
export function input(g,i,x,y){
 const p=g.players[i],n=Math.max(1,Math.hypot(x,y))
 p.dx=x/n;p.dy=y/n
}
function upgrade(g){
 g.phase='upgrade';g.wait=12;g.xp-=g.need;g.level++;g.need+=3
 for(const p of g.players){
  const deck=skills.map((_,i)=>i).filter(i=>i<9||g.level>=6&&!p.stats[9])
  p.choices=p.left?[]:Array.from({length:3},()=>deck.splice(Math.floor(random(g)*deck.length),1)[0])
 }
}
export function choose(g,i,index){
 const p=g.players[i]
 if(g.phase!=='upgrade'||!Number.isInteger(index)||p.choices[index]===undefined)return false
 const k=p.choices[index]
 p.stats[k]++
 if(k===3){p.max+=30;if(p.hp>0)p.hp=Math.min(p.max,p.hp+50)}
 p.choices=[]
 if(g.players.every(q=>q.left||!q.choices.length))g.phase='play'
 return true
}
function spawn(g,boss){
 const t=twist(g)
 const v=random(g),type=boss?3:v<.18&&g.wave>1?1:v>.81&&g.wave>2?2:v>.73&&g.wave>3?4:v>.66&&g.wave>4?5:0
 const r=[14,11,21,34,14,16][type],hp=([23,16,74,325,26,30][type]+g.wave*[4,3,8,66,4,4][type])*(t.hp||1)*(boss?t.boss||1:1)*levels[g.hard][1]*1.06**Math.max(0,g.wave-finalWave)*(boss?g.players.filter(p=>!p.left).length:1)
 const edge=Math.floor(random(g)*4)
 // Chỉ một phần zombie chui lên từ mộ, và không chui lên sát người chơi, để không bị vây ngay đợt đầu.
 const graves=maps[g.map].rocks,grave=maps[g.map].graves&&!boss&&random(g)<Math.min(.6,.1+g.wave*.1)&&graves[Math.floor(random(g)*graves.length)]
 const free=grave&&g.players.every(p=>Math.hypot(p.x-grave[0],p.y-grave[1])>210)
 const x=free?grave[0]:edge<2?(edge?W-r:r):random(g)*(W-2*r)+r
 const y=free?grave[1]+grave[2]+r:edge>=2?(edge===2?r:H-r):random(g)*(H-2*r)+r
 g.enemies.push({id:++g.serial,x,y,r,type,hp,max:hp,kind:boss?(g.wave/(t.every||3)-1)%bosses.length:0,speed:([34,68,24,36,30,52][type]+Math.min(g.wave,20)*2)*(t.speed||1),slow:0,burn:0,flash:0,shot:1.7})
}
function fx(g,type,a,b,r,color){
 g.fx.push({type,x:a.x,y:a.y,u:b.x,v:b.y,r,color,t:.2})
}
// Trùm khiên thép giơ khiên trước mỗi loạt đạn, lúc đó chỉ nhận 20% sát thương.
export const shielded=e=>e.type===3&&e.kind===3&&e.shot<1.5
const colors={crit:'#ffda65',fast:'#ffec97',push:'#ff9561',fire:'#ff6b39',ice:'#68edff',pierce:'#d2a0ff'}
function hit(g,p,e,damage,effect){
 if(e.hp<=0)return
 e.flash=.1
 e.hp-=damage*(twist(g).power||1)*(shielded(e)?.2:1)*(effect==='crit'&&random(g)<.24?2:1)
 if(effect==='ice'||p.stats[7])e.slow=.85+p.stats[7]*.2
 if(effect==='fire'){e.burn=1.8;e.owner=g.players.indexOf(p)}
 if(effect==='push'){
  const n=(e.type===3?3:13)/Math.max(1,dist(e,p))
  e.x=clamp(e.x+(e.x-p.x)*n,e.r,W-e.r);e.y=clamp(e.y+(e.y-p.y)*n,e.r,H-e.r)
 }
 if(e.hp<=0){
  p.kills++;g.kills++;g.xp+=(e.type===3?8:e.type===2?2:1)*(twist(g).xp||1)
  if(p.hp>0)p.hp=Math.min(p.max,p.hp+2*p.stats[8])
  fx(g,'burst',e,e,e.r*1.4,'#aaff87')
  if(e.type===5){
   fx(g,'burst',e,e,62,'#ff8b52')
   for(const q of g.players)if(!q.left&&dist(q,e)<62)hurt(g,q,14)
  }
  if(!twist(g).dry&&(e.type===3||g.loot.length<4&&random(g)<.05))g.loot.push({kind:e.type===3?0:Math.floor(random(g)*3),x:e.x,y:e.y,t:14})
 }
 if(effect&&p.stats[6]){
  for(const other of g.enemies)if(other!==e&&dist(other,e)<66)hit(g,p,other,damage*.18*p.stats[6],null)
 }
}
// Nổ thùng dầu, sát thương cả zombie lẫn người đứng gần.
function explode(g,i,p){
 const [x,y]=maps[g.map].barrels[i],at={x,y}
 g.barrels[i]=14
 fx(g,'burst',at,at,105,'#ff8b52')
 for(const e of g.enemies)if(dist(e,at)<105+e.r)hit(g,p,e,70+g.wave*9,null)
 for(const q of g.players)if(!q.left&&dist(q,at)<95)hurt(g,q,16)
 maps[g.map].barrels.forEach(([a,b],j)=>{if(!g.barrels[j]&&Math.hypot(a-x,b-y)<130)explode(g,j,p)})
}
function nearest(list,p,max=Infinity){
 let target
 for(const o of list){
  if(o.hp<=0||o.left)continue
  const d=dist(p,o)
  if(d<max){target=o;max=d}
 }
 return target
}
function shoot(g,p,i){
 const [,type,base,cd,least,effect]=weapons[p.gun],color=colors[effect],star=p.stats[9]
 const count=least+(star?type==='blast'?1:2:0),reach=star?145:112
 const target=nearest(g.enemies,p,type==='ring'?reach:460)
 if(!target)return
 p.angle=Math.atan2(target.y-p.y,target.x-p.x)
 if(p.cool>0)return
 p.cool=cd/(1+p.stats[1]*.25)/(p.rage>0?1.8:1)
 const damage=base*(1+p.stats[0]*.3)*(star?type==='shot'||type==='blast'?1.2:1.6:1)
 if(type==='chain'){
  let from=p,to=target
  const pool=g.enemies.slice()
  for(let j=0;j<count&&to;j++){
   fx(g,'bolt',from,to,3,color);hit(g,p,to,damage,effect)
   pool.splice(pool.indexOf(to),1);from=to;to=nearest(pool,from,165)
  }
 }else if(type==='ring'){
  fx(g,'burst',p,p,reach,color)
  for(const e of g.enemies)if(dist(p,e)<=reach)hit(g,p,e,damage,effect)
 }else if(type==='beam'){
  const x=Math.cos(p.angle),y=Math.sin(p.angle)
  fx(g,'bolt',p,{x:p.x+x*700,y:p.y+y*700},star?11:6,color)
  for(const e of g.enemies){
   const a=e.x-p.x,b=e.y-p.y
   if(x*a+y*b>0&&Math.abs(a*y-b*x)<e.r+(star?12:5))hit(g,p,e,damage,effect)
  }
  maps[g.map].barrels.forEach(([u,v],j)=>{
   const a=u-p.x,b=v-p.y
   if(!g.barrels[j]&&x*a+y*b>0&&x*a+y*b<330&&Math.abs(a*y-b*x)<14)explode(g,j,p)
  })
 }else for(let j=0;j<count;j++){
  const angle=p.angle+(j-(count-1)/2)*(type==='fan'?.14:.044)
  g.shots.push({x:p.x,y:p.y,vx:Math.cos(angle)*520,vy:Math.sin(angle)*520,owner:i,damage,effect,color,blast:type==='blast',life:1.3,hit:[]})
 }
}
// Cận chiến phải áp sát nên chịu đòn tốt hơn.
function hurt(g,p,n){
 if(weapons[p.gun]?.[1]==='ring')n*=.55
 n*=levels[g.hard][2]
 if(p.guard>0||p.hp<=0)return
 p.hp=Math.max(0,p.hp-n/(1+p.stats[4]*.25));p.guard=.62
}
function step(g,dt){
 if(g.phase==='upgrade'){
  if(g.players.length>1&&(g.wait-=dt)<=0)g.players.forEach((_,i)=>choose(g,i,0))
  return
 }
 g.time+=dt;g.delay-=dt
 g.fx=g.fx.filter(f=>(f.t-=dt)>0)
 if(g.delay<=0&&g.remaining>0&&g.enemies.length<46){
  spawn(g,g.boss);g.boss=false;g.remaining--
  g.delay=Math.max(.2,.76-g.wave*.032)/Math.sqrt(g.players.length)
 }
 for(const [i,p] of g.players.entries()){
  if(p.left)continue
  if(p.hp<=0){
   const buddy=nearest(g.players,p,64)
   p.revive=buddy?p.revive+dt:0
   if(p.revive>=2){p.hp=Math.round(p.max*.55);p.guard=2;p.revive=0}
   continue
  }
  p.guard-=dt;p.cool-=dt;p.rage-=dt;p.dashCd=Math.max(0,(p.dashCd||0)-dt)
  const wet=wading(g,p)
  if(wet)p.hp=Math.max(0,p.hp-5*dt)
  p.hp=Math.min(p.max,p.hp+1.5*dt*p.stats[5])
  if(maps[g.map].heal?.some(([x,y,r])=>Math.hypot(p.x-x,p.y-y)<r))p.hp=Math.min(p.max,p.hp+3*dt)
  if(railed(g,p,16)){hurt(g,p,35);if(p.hp<=0)continue}
  const s=155*(1+.15*p.stats[2])*(wet?.6:1)
  p.x+=p.dx*s*dt;p.y+=p.dy*s*dt;place(g,p,16)
  for(const o of g.loot)if(o.t>0&&dist(o,p)<32){
   o.t=0
   if(o.kind===0)p.hp=Math.min(p.max,p.hp+35)
   else if(o.kind===2)p.rage=8
   else{
    fx(g,'burst',p,p,320,'#ff8b52')
    for(const e of g.enemies)if(dist(e,p)<320)hit(g,p,e,60+g.wave*8,null)
   }
  }
  shoot(g,p,i)
 }
 g.loot=g.loot.filter(o=>(o.t-=dt)>0)
 g.barrels=g.barrels.map(t=>Math.max(0,t-dt))
 const born=[]
 for(const e of g.enemies){
  if(e.hp<=0)continue
  e.flash-=dt;e.slow-=dt
  if(e.burn>0){e.burn-=dt;hit(g,g.players[e.owner],e,dt*12,null)}
  const p=nearest(g.players,e)
  if(!p||e.hp<=0)continue
  if(railed(g,e,e.r)){hit(g,p,e,dt*(500+g.wave*60),null);if(e.hp<=0)continue}
  const a=Math.atan2(p.y-e.y,p.x-e.x),far=dist(p,e)
  // Trùm lao: chạy nhanh trong 0,8 giây cuối trước mỗi lần đổi nhịp.
  const rush=e.type===3&&e.kind===1&&e.shot<.8?4:1
  const s=e.type===4&&far<210?0:e.speed*rush*(e.slow>0?.48:1)
  e.x+=Math.cos(a)*s*dt;e.y+=Math.sin(a)*s*dt;e.angle=a;place(g,e,e.r)
  if(dist(p,e)<14+e.r){
   hurt(g,p,[12,9,20,29,10,10][e.type])
   if(e.type===5){hit(g,p,e,e.hp*2,null);continue}
  }
  if(e.type===4&&far<330&&(e.shot-=dt)<=0){
   e.shot=2.6
   g.shots.push({owner:-1,x:e.x,y:e.y,vx:Math.cos(a)*170,vy:Math.sin(a)*170,color:'#a6ff4d',power:9,life:2.4})
  }
  if(e.type===3&&(e.shot-=dt)<=0){
   e.shot=[2.3,3.2,3.6,4.4,3.2][e.kind]
   if(e.kind===2&&g.enemies.length+born.length<40)for(let j=0;j<3;j++){
    const hp=(16+g.wave*3)*levels[g.hard][1]
    born.push({id:++g.serial,x:e.x+(j-1)*30,y:e.y+36,r:11,type:1,hp,max:hp,kind:0,speed:68+Math.min(g.wave,20)*2,slow:0,burn:0,flash:0,shot:1.7})
   }
   // Bóng ma biến mất rồi hiện ra cách người chơi một quãng, bắn chùm năm viên.
   if(e.kind===4){
    const u=random(g)*Math.PI*2
    fx(g,'burst',e,e,46,'#b9a4ff')
    e.x=p.x+Math.cos(u)*190;e.y=p.y+Math.sin(u)*190;place(g,e,e.r)
    fx(g,'burst',e,e,46,'#b9a4ff')
    const v=Math.atan2(p.y-e.y,p.x-e.x)
    for(let j=-2;j<=2;j++)g.shots.push({owner:-1,x:e.x,y:e.y,vx:Math.cos(v+j*.24)*150,vy:Math.sin(v+j*.24)*150,color:'#b9a4ff',life:3})
   }
   const spray=e.kind===0?8:e.kind===3?14:0
   for(let j=0;j<spray;j++){
    const t=a+j*Math.PI*2/spray
    g.shots.push({owner:-1,x:e.x,y:e.y,vx:Math.cos(t)*132,vy:Math.sin(t)*132,color:'#ff5878',life:4})
   }
  }
 }
 g.enemies.push(...born)
 for(const b of g.shots){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt
  if(maps[g.map].rocks.some(([x,y,r])=>Math.hypot(b.x-x,b.y-y)<r-6)){b.life=0;continue}
  const barrel=b.owner<0?-1:maps[g.map].barrels.findIndex(([x,y],j)=>!g.barrels[j]&&Math.hypot(b.x-x,b.y-y)<17)
  if(barrel>=0){explode(g,barrel,g.players[b.owner]);b.life=0;continue}
  if(b.owner<0){
   const p=nearest(g.players,b,21)
   if(p){hurt(g,p,b.power||15);b.life=0}
   continue
  }
  for(const e of g.enemies){
   if(e.hp<=0||b.hit.includes(e.id)||dist(e,b)>e.r+5)continue
   const p=g.players[b.owner]
   if(b.blast){
    fx(g,'burst',b,b,85,b.color)
    for(const z of g.enemies)if(dist(z,b)<85)hit(g,p,z,b.damage,b.effect)
   }else hit(g,p,e,b.damage,b.effect)
   if(b.effect==='pierce'){b.hit.push(e.id);continue}
   b.life=0;break
  }
 }
 g.shots=g.shots.filter(b=>b.life>0&&b.x>=0&&b.x<=W&&b.y>=0&&b.y<=H)
 g.enemies=g.enemies.filter(e=>e.hp>0)
 if(!g.players.some(p=>!p.left&&p.hp>0)){g.phase='loss';return}
 if(!g.remaining&&!g.enemies.length){
  if(g.wave===finalWave&&!g.endless){g.phase='win';return}
  wave(g);g.delay=2;g.shots=[]
  for(const p of g.players)if(!p.left){if(!twist(g).dry)p.hp=Math.min(p.max,p.hp+20);p.revive=0}
 }
 if(g.xp>=g.need)upgrade(g)
}
export function advance(g,time){
 while(time>0&&(g.phase==='play'||g.phase==='upgrade')){
  const dt=Math.min(time,1/30)
  step(g,dt);time-=dt
 }
}

