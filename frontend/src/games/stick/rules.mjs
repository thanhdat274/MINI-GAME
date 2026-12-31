export const modes=['Đấu đơn','Đấu đội','Sinh tồn']
export const maps=['Đỉnh hoàng hôn','Xưởng plasma','Băng vực','Cầu treo hẻm núi','Lò dung nham']
export const classes=[
 ['Chớp','Lướt','Lao tới và hất văng đối thủ',0],
 ['Hộ vệ','Khiên','Miễn sát thương trong 2 giây',2],
 ['Y sĩ','Hồi phục','Hồi 30 máu',5],
 ['Địa chấn','Sóng xung kích','Đánh bật mọi đối thủ trong 130 px',9]
]
export const weapons=['Tay không','Kiếm','Súng','Cung','Bom']
export const colors=['#ff685b','#4dcfff','#ffdc53','#b191ff','#55efa6','#ff86d6','#f99d48','#a7effc']
export const tint=(g,p)=>colors[g.mode===1?p.i%2:p.i]
export const side=(g,i)=>g.mode===1?i%2:i
export const zone=g=>g.mode===2?Math.min(445,Math.max(0,g.tick-240)*.21):0
export const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
export const spawnX=i=>[130,830,335,625,225,735,415,545][i]
export function start(n,mode,map,heroes,bots,now,match=1){
 if(!Number.isInteger(n)||n<2||n>8||!valid(mode,3)||!valid(map,maps.length))throw Error('Thiết lập trận không hợp lệ.')
 const platforms=[
 [[55,315,206],[376,285,208],[699,315,206],[206,179,170],[584,179,170]],
 [[30,270,185],[270,330,156],[534,330,156],[745,270,185],[375,183,210]],
 [[80,356,204],[365,245,230],[676,356,204],[115,151,170],[675,151,170]],
 [[45,295,180],[260,235,140],[430,175,100],[560,235,140],[735,295,180]],
 [[60,340,190],[310,270,130],[520,270,130],[710,340,190],[390,155,180]]
 ][map].map(([x,y,w])=>({x,y,w,hp:3}))
 const traps=[[291,669],[230,730],[360,600],[220,480,740],[180,480,780]][map]
 return {mode,map,bots,match,phase:'play',tick:0,at:now+2200,begin:now+2200,platforms,traps,
  drops:[165,406,554,795,...n>4?[60,900]:[]].map((x,j)=>({x,y:435,w:1+(j+map)%4,ready:0})),
  fighters:Array.from({length:n},(_,i)=>({i,x:spawnX(i),y:433,vx:0,vy:0,face:i%2?-1:1,hero:valid(heroes[i],4)?heroes[i]:0,
   hp:100,lives:mode===2?1:2,weapon:0,ammo:0,jumps:2,keys:0,until:0,skill:0,hit:0,shield:0,ko:0,respawn:0,attack:0,stun:0})),
  shots:[],fx:[]}
}
export function input(g,i,keys){
 const p=g.fighters[i]
 if(!p||!valid(keys,32)||g.phase!=='play'||!p.lives)return false
 if(!keys&&!p.keys)return false
 p.pending=(p.pending||0)|(keys&~p.keys)
 p.keys=keys;p.until=g.tick+26
 return true
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const cap=(v,m)=>Math.min(m,Math.max(-m,v))
const alive=(p,g)=>p.lives>0&&p.respawn<=g.tick
const enemy=(g,i,p)=>side(g,i)!==side(g,p.i)&&alive(p,g)
function burst(g,x,y,r){g.fx.push({x,y,r,end:g.tick+12})}
function hurt(g,p,by,amount,dx,up){
 if(!alive(p,g)||p.shield>g.tick)return
 p.vx=cap(p.vx*.45+dx*(.52+(100-p.hp)*.004),11);p.vy=Math.min(p.vy,-up);p.stun=g.tick+4;p.hit=g.tick+7;p.hp-=g.mode===2&&by>=0?Math.ceil(amount*.6):amount
 if(by>=0){p.last=by;p.lastAt=g.tick}
}
function blast(g,s){
 burst(g,s.x,s.y,99)
 for(const f of g.fighters)if(enemy(g,s.i,f)&&dist(f,s)<103)hurt(g,f,s.i,39,Math.sign(f.x-s.x||1)*12,12)
 for(const b of g.platforms)if(b.hp&&Math.abs(b.y-s.y)<100&&s.x>b.x-90&&s.x<b.x+b.w+90)b.hp=0
}
function attack(g,p,target){
 if(p.attack>g.tick)return
 const w=p.weapon
 p.attack=g.tick+[18,20,11,25,34][w];p.swing=g.tick+7
 if(w<2){
  const reach=w?88:57
  for(const q of g.fighters)if(enemy(g,p.i,q)&&dist(p,q)<reach&&(q.x-p.x)*p.face>=-12)
   hurt(g,q,p.i,w?24:14,p.face*(w?10:7),w?7:5)
  for(const b of g.platforms)if(b.hp&&Math.abs(b.y-p.y)<44&&p.x+p.face*25>b.x&&p.x+p.face*25<b.x+b.w){
   b.hp=Math.max(0,b.hp-(w?2:1));if(!b.hp)burst(g,b.x+b.w/2,b.y,43)
  }
 }else{
  const dx=target?Math.abs(target.x-p.x):300
  const vx=p.face*(w===2?17:w===3?13:Math.min(10,Math.max(4,dx/28)))
  const time=Math.max(1,dx/Math.abs(vx)),gravity=w===2?0:w===3 ? .18 : .52
  const vy=w===4?-7:cap((target?(target.y-p.y)/time:0)-gravity*time/2,9)
  g.shots.push({x:p.x+p.face*14,y:p.y,vx,vy,gravity,i:p.i,w,ttl:w===4?35:75})
 }
 if(w&&!--p.ammo)p.weapon=0
}
function skill(g,p){
 if(g.tick<p.skill)return
 p.skill=g.tick+280
 if(p.hero===0){p.vx=p.face*14;p.dash=g.tick+6}
 if(p.hero===1)p.shield=g.tick+80
 if(p.hero===2){p.hp=Math.min(100,p.hp+30);burst(g,p.x,p.y,40)}
 if(p.hero===3){
  burst(g,p.x,p.y,130)
  for(const q of g.fighters)if(enemy(g,p.i,q)&&dist(p,q)<130)hurt(g,q,p.i,21,Math.sign(q.x-p.x||1)*15,12)
 }
}
function move(g,p){
 if(!alive(p,g))return
 let keys=(p.until>=g.tick?p.keys:0)|(p.pending||0)
 p.pending=0
 const target=g.fighters.filter(q=>enemy(g,p.i,q)).sort((a,b)=>dist(p,a)-dist(p,b))[0]
 const bot=g.bots.includes(p.i)
 if(bot&&target){
  const d=dist(p,target)
  const pickup=!p.weapon&&g.drops.find(o=>o.ready<=g.tick&&dist(p,o)<130)
  const goal=pickup||target
  const dx=goal.x-p.x
  keys=Math.abs(dx)>30?(dx>0?2:1):0
  if(p.x<zone(g)+85)keys=2
  if(p.x>875-zone(g))keys=1
  if((goal.y<p.y-54||g.traps.some(x=>Math.abs(p.x-x)<45)||g.tick%131===p.i)&&p.jumps===2)keys|=4
  if(p.y>goal.y+55&&p.jumps===1&&p.vy>=-2)keys|=4
  if((g.tick+p.i*13)%80<31&&d<(p.weapon>1?430:p.weapon?84:55))keys|=8
  if((d<86||p.hp<50)&&g.tick>110+p.i*9&&p.x>160&&p.x<800)keys|=16
 }
 const dx=(keys&2?1:0)-(keys&1?1:0)
 if(g.tick>=p.stun){
  if(dx)p.face=dx
  else if(target)p.face=Math.sign(target.x-p.x)||p.face
  if(!(p.dash>g.tick))p.vx=p.vx*.76+dx*1.27
  if((keys&4)&&!p.held&&p.jumps){p.vy=-14.3;p.jumps--}
  if(keys&16)skill(g,p)
  if(keys&8)attack(g,p,target&&(target.x-p.x)*p.face>=0?target:null)
 }
 p.held=!!(keys&4)
 p.x+=p.vx
 const bottom=p.y+23
 p.vy+=.79;p.y+=p.vy
 if(p.y<28){p.y=28;p.vy=1}
 if(p.vy>=0){
  for(const b of [...g.platforms,{x:35,y:456,w:890,hp:1}]){
   if(!b.hp||bottom>b.y+.01||p.y+23<b.y||p.x<b.x||p.x>b.x+b.w)continue
   p.y=b.y-23;p.vy=0;p.jumps=2
  }
 }
 for(const o of g.drops)if(o.ready<=g.tick&&dist(p,o)<33){
  p.weapon=o.w;p.ammo=[0,12,14,10,5][o.w]
  o.w=o.w%4+1;o.ready=g.tick+260
 }
 if(p.dash>g.tick)for(const q of g.fighters)if(enemy(g,p.i,q)&&dist(q,p)<42){
  hurt(g,q,p.i,16,p.face*13,8);p.dash=0;break
 }
 if(p.y>=428&&g.traps.some(x=>Math.abs(p.x-x)<20))hurt(g,p,-1,13,Math.sign(480-p.x)*5,13)
 if(g.mode===2&&(p.x<zone(g)||p.x>960-zone(g))&&g.tick%8===0)hurt(g,p,-1,9,Math.sign(480-p.x)*2,1)
}
function step(g){
 g.tick++
 g.fx=g.fx.filter(f=>f.end>g.tick)
 for(const p of g.fighters)move(g,p)
 for(const p of g.fighters)for(const q of g.fighters){
  if(q.i<=p.i||!alive(p,g)||!alive(q,g)||Math.abs(q.y-p.y)>38)continue
  const d=q.x-p.x
  if(Math.abs(d)<22){
   const sign=d<0?-1:1,impulse=Math.max(0,(p.vx-q.vx)*sign)*.62
   p.vx-=sign*impulse;q.vx+=sign*impulse
   p.x-=sign*(22-Math.abs(d))/2;q.x+=sign*(22-Math.abs(d))/2
  }
 }
 g.shots=g.shots.filter(s=>{
  s.x+=s.vx;s.y+=s.vy;s.vy+=s.gravity;s.ttl--
  const hit=g.fighters.find(q=>enemy(g,s.i,q)&&Math.abs(q.x-s.x)<16&&Math.abs(q.y-s.y)<25)
  const tile=g.platforms.find(b=>b.hp&&s.x>=b.x&&s.x<=b.x+b.w&&Math.abs(b.y+7-s.y)<10)
  if(!hit&&!tile&&s.y<455&&s.ttl>0&&s.x>0&&s.x<960)return true
  if(s.w===4)blast(g,s)
  else if(hit)hurt(g,hit,s.i,s.w===2?12:26,Math.sign(s.vx)*7,5)
  else if(tile)tile.hp--
  return false
 })
 for(const p of g.fighters)if(alive(p,g)&&(p.hp<=0||p.y>555||p.x<0||p.x>960)){
  if(p.lastAt>=g.tick-120)g.fighters[p.last].ko++
  burst(g,p.x,p.y,52);p.lives--;p.hp=0
  if(p.lives)Object.assign(p,{x:spawnX(p.i),y:70,hp:100,vx:0,vy:0,weapon:0,ammo:0,respawn:g.tick+40,shield:g.tick+100,lastAt:-999})
 }
 const scores=new Map()
 for(const p of g.fighters)if(p.lives){
  const team=side(g,p.i)
  scores.set(team,(scores.get(team)||0)+p.lives*1000+p.hp)
 }
 if(scores.size<2||g.tick>=3600){
  const order=[...scores].sort((a,b)=>b[1]-a[1])
  g.phase='end';g.winner=!order.length||order[1]?.[1]===order[0][1]?-1:order[0][0]
 }
}
export function advance(g,now){
 if(g.phase!=='play'||now<g.at+25)return false
 while(g.phase==='play'&&now>=g.at+25){g.at+=25;step(g)}
 return true
}
