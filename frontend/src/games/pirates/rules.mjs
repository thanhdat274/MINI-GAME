export const modes=['Phiêu lưu','Đấu máy','Sinh tồn','Đấu đội','Săn kho báu','Săn Boss','Thế giới tự do']
export const goals=['Gom 3 rương, hạ 1 tàu rồi về cảng A','Hạ 3 tàu trước đối thủ','Sống sót trong vòng biển thu hẹp','Đội đầu tiên đạt 10 mạng thắng','Gom 6 rương trước đối thủ','Cùng hạ quái vật trước khi hết giờ','Đến cảng A, B hoặc C để mua bán và sửa tàu']
export const roundsFor=mode=>mode>=1&&mode<=4
export const ships=[['Én Gió',14,85,18],['Hải Ưng',11,110,23],['Thiết Giáp',9,145,27]]
export const monsters=['Bạch tuộc Tím','Cá mập Vây Đỏ']
export const islands=[[27,28,9],[149,38,10],[82,147,10],[55,75,8],[121,104,10],[88,35,7],[31,125,8],[151,144,6],[106,65,5],[67,112,6]].map(([x,y,r])=>({x,y,r}))
export const ports=islands.slice(0,3).map(({x,y,r},i)=>({x:x+r+4,y,price:[10,20,34][i],name:'ABC'[i]}))
export function portPrice(g,i){
 const base=ports[i]?.price??20
 if(!g||g.mode!==6)return base
 // Giá hàng biến động theo chu kỳ ~25 giây, lệch pha giữa 3 cảng để tránh mua-bán cố định 1 tuyến.
 const wave=Math.sin((g.tick||0)/170+i*2.1)
 return Math.max(8,Math.round(20+wave*12+(i-1)*2))
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
export const side=(g,i)=>g.mode===5?0:g.mode===3?i%2:g.mode===0&&i?1:i
// Ít tàu thì vùng biển Sinh tồn hẹp hơn và ít rương hơn, để không phải đi tìm nhau quá lâu.
export const ring=n=>n<5?92:n<8?108:126
export const chestsFor=n=>n<5?14:n<8?17:n<15?20:26
export const radius=g=>g.mode===2?Math.max(5,(g.ring||126)-g.tick*.06*(g.ring||126)/126):999
export const weather=g=>Math.floor(g.tick/420)%3
export const storm=g=>({x:90+48*Math.sin(g.tick/220),y:90+42*Math.cos(g.tick/190)})
const center={x:90,y:90}
const clamp=n=>Math.max(2,Math.min(178,n))
const land=p=>islands.some(q=>dist(q,p)<q.r+1.6)
export const port=p=>ports.find(q=>dist(q,p)<8)
function spawn(g,p){
 const angle=(p.i/g.players.length+g.tick*.0001)*Math.PI*2
 for(let j=0;j<24;j++){
  const a=angle+j*.27
  p.x=90+66*Math.cos(a);p.y=90+66*Math.sin(a);p.a=a+Math.PI
  if(!land(p))break
 }
 if(!p.i&&[0,6].includes(g.mode))Object.assign(p,{x:43,y:28,a:0})
 p.hp=p.max;p.safe=g.tick+45;p.dead=0;p.keys=0;p.taps=0
}
function chest(g){
 let p
 do{
  const n=++g.stock
  p={x:8+(n*67)%164,y:8+(n*43)%163}
 }while(land(p)||g.loot.some(q=>dist(q,p)<10)||g.players.some(q=>dist(q,p)<5))
 return p
}
export function start(n,mode,map,bots,now,match=1,fleet=[],level=0,rounds=1){
 const g={mode,map,bots,match,phase:'play',tick:0,at:now+1800,begin:now+1800,from:now+1800,players:[],shots:[],loot:[],stock:0,level,ring:ring(n),score:[0,0],rounds:roundsFor(mode)&&[3,5].includes(rounds)?rounds:1,round:1,wins:{},limit:[0,1800,2400,3600,3000,3000,0][mode]}
 if(mode===5)g.boss={x:90,y:90,hp:220*n,max:220*n,a:0}
 for(let i=0;i<n;i++){
  const type=valid(fleet[i],3)?fleet[i]:i%3
  const [,speed,hp,damage]=ships[type],bonus=i?0:level
  g.players.push({i,type,speed:speed+bonus*.35,max:hp+bonus*10,damage:damage+bonus*2,keys:0,fire:0,special:0,mine:0,kills:0,chests:0,gold:0,cargo:0})
 }
 g.players.forEach(p=>spawn(g,p))
 if([0,6].includes(mode))g.loot.push({x:52,y:28})
 while(g.loot.length<chestsFor(n))g.loot.push(chest(g))
 return g
}
export function input(g,i,k){
 const p=g.players[i]
 if(!p||g.phase!=='play'||p.dead||g.bots.includes(i)||!valid(k,128)||k===p.keys)return false
 p.taps=(p.taps||0)|(k&~p.keys&112)
 p.keys=k;return true
}
export function trade(g,op){
 const p=g.players[0],q=port(p)
 if(g.mode!==6||!q||p.dead)return
 const price=portPrice(g,ports.indexOf(q))
 if(op==='buy'&&p.gold>=price&&p.cargo<8){p.gold-=price;p.cargo++}
 if(op==='sell'&&p.cargo){p.gold+=price;p.cargo--}
 if(op==='repair'&&p.gold>=8&&p.hp<p.max){p.gold-=8;p.hp=p.max}
}
function nearest(p,arr){
 let target,d=Infinity
 for(const q of arr){
  const r=dist(p,q)
  if(r<d){target=q;d=r}
 }
 return target
}
function enemy(g,p,q){return q.hp>0&&side(g,p.i)!==side(g,q.i)}
function shoot(g,p,target,kind){
 const a=target&&dist(p,target)<48?Math.atan2(target.y-p.y,target.x-p.x):p.a
 const speed=kind===2?0:kind===1?2.5:1.85
 p.fired=g.tick
 g.shots.push({x:p.x,y:p.y,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,kind,owner:p.i,ttl:kind===2?260:27,power:Math.round(p.damage*[1,1.9,2][kind])})
}
function hurt(g,p,d,owner){
 if(p.safe>g.tick||!p.hp)return
 p.hurt=g.tick;p.hp=Math.max(0,p.hp-d)
 if(!p.hp){
  p.dead=g.mode===2?999999:g.tick+65
  if(owner>=0){
   const q=g.players[owner];q.kills++;q.gold+=20;g.score[owner%2]++
  }
 }
}
function move(g,p){
 if(p.dead){if(p.dead<=g.tick)spawn(g,p);return}
 const bot=g.bots.includes(p.i),t=g.tick
 let k=p.keys|(p.taps||0),dx=Number(!!(k&2))-Number(!!(k&1)),dy=Number(!!(k&8))-Number(!!(k&4))
 p.taps=0
 const target=g.boss||nearest(p,g.players.filter(q=>enemy(g,p,q)))
 if(bot){
  const aim=g.mode===2&&dist(p,center)>radius(g)-9?center:g.mode===4?nearest(p,g.loot):target
  if(aim){
   let a=Math.atan2(aim.y-p.y,aim.x-p.x)
   if(aim===target&&dist(p,aim)<22)a+=1.5
   if(land({x:p.x+Math.cos(a)*5,y:p.y+Math.sin(a)*5}))a+=1.2
   dx=Math.cos(a);dy=Math.sin(a)
  }
  k=16|(t%160===p.i?32:0)|(t%240===p.i?64:0)
 }
 const speed=(bot&&g.mode===4?7:p.speed)/20/Math.max(1,Math.hypot(dx,dy))
 if(dx||dy)p.a=Math.atan2(dy,dx)
 const w=storm(g),r=dist(p,w)
 if(r<12){
  dx+=(w.y-p.y)*.14;dy+=(p.x-w.x)*.14
  if(t%10===0)hurt(g,p,4,-1)
 }
 if(weather(g)===1)dx+=.25*Math.sin(t/20)
 const x=clamp(p.x+dx*speed),y=clamp(p.y+dy*speed)
 if(!land({x,y:p.y}))p.x=x
 if(!land({x:p.x,y}))p.y=y
 if(dist(p,center)>radius(g)&&t%6===0)hurt(g,p,10,-1)
 if(!p.hp)return
 for(let j=0;j<g.loot.length;j++)if(dist(p,g.loot[j])<3.8){
  p.chests++;p.gold+=15;p.found=t;p.hp=Math.min(p.max,p.hp+20);g.loot[j]=chest(g)
 }
 if(k&16&&p.fire<=t&&(!bot||target&&dist(p,target)<44)){shoot(g,p,target,0);p.fire=t+(bot?30:16)}
 if(k&32&&p.special<=t){shoot(g,p,target,1);p.special=t+110}
 if(k&64&&p.mine<=t){shoot(g,p,null,2);p.mine=t+145}
}
function monster(g){
 const b=g.boss,t=g.tick
 const target=nearest(b,g.players.filter(p=>p.hp))
 if(!target)return
 b.a=Math.atan2(target.y-b.y,target.x-b.x)
 const speed=g.map?.51:.23
 for(const turn of [0,1.2,-1.2,1.65,-1.65]){
  const x=b.x+Math.cos(b.a+turn)*speed,y=b.y+Math.sin(b.a+turn)*speed
  if(islands.every(q=>dist(q,{x,y})>q.r+3)){b.x=x;b.y=y;break}
 }
 if(t%12===0)for(const p of g.players)if(dist(p,b)<8)hurt(g,p,g.map?28:18,-1)
 if(t%(g.map?46:34)===0){
  for(let j=0;j<8;j++){
   const a=b.a+j*Math.PI/4
   g.shots.push({x:b.x,y:b.y,dx:Math.cos(a),dy:Math.sin(a),kind:3,owner:-1,ttl:55,power:19})
  }
 }
}
function step(g){
 g.tick++
 if(g.boss)monster(g)
 for(const p of g.players)move(g,p)
 g.shots=g.shots.filter(s=>{
  s.x+=s.dx;s.y+=s.dy
  if(--s.ttl<=0||land(s))return false
  if(g.boss&&s.owner>=0&&dist(s,g.boss)<6){g.boss.hp=Math.max(0,g.boss.hp-s.power);return false}
  for(const p of g.players)if(p.hp&&(s.owner<0||side(g,p.i)!==side(g,s.owner))&&dist(s,p)<(s.kind===2?4:2.5)){
   hurt(g,p,s.power,s.owner);return false
  }
  return true
 })
 const p=g.players[0],alive=g.players.filter(q=>q.hp)
 const top=key=>g.players.slice().sort((a,b)=>b[key]-a[key]||b.hp-a.hp)[0]
 const timeout=g.limit&&g.tick>=g.limit
 if(g.mode===0&&p.chests>=3&&p.kills&&port(p)===ports[0]&&p.hp)g.winner=0
 if(g.mode===1&&(timeout||top('kills').kills>=3))g.winner=g.players.every(q=>q.kills===p.kills&&q.hp===p.hp)?-1:top('kills').i
 if(g.mode===2&&(alive.length<=1||timeout))g.winner=alive.length?top('hp').i:-1
 if(g.mode===3&&(timeout||Math.max(...g.score)>=10))g.winner=g.score[0]===g.score[1]?-1:Number(g.score[1]>g.score[0])
 if(g.mode===4&&(timeout||top('chests').chests>=6))g.winner=top('chests').i
 if(g.mode===5&&(!g.boss.hp||timeout))g.winner=g.boss.hp?99:0
 if(g.winner!==undefined)finish(g)
}
// Đấu nhiều hiệp: thắng quá nửa số hiệp là thắng trận. Hết hiệp mà bằng điểm thì hòa.
function finish(g){
 if(g.rounds>1){
  const w=g.winner
  if(w>=0)g.wins[w]=(g.wins[w]||0)+1
  const table=Object.entries(g.wins).sort((a,b)=>b[1]-a[1])
  const most=table[0]?.[1]||0,done=most>g.rounds/2||g.round>=g.rounds
  if(!done)return nextRound(g,w)
  g.winner=!most||table[1]?.[1]===most?-1:Number(table[0][0])
 }
 g.phase='end'
}
function nextRound(g,w){
 g.last=w;g.round++;delete g.winner
 Object.assign(g,{tick:0,shots:[],loot:[],score:[0,0]})
 for(const p of g.players){
  p.sunk=(p.sunk||0)+p.kills;p.found=undefined;p.hurt=undefined;p.fired=undefined
  p.taken=(p.taken||0)+p.chests
  Object.assign(p,{kills:0,chests:0,fire:0,special:0,mine:0})
  spawn(g,p)
 }
 while(g.loot.length<chestsFor(g.players.length))g.loot.push(chest(g))
 g.at+=3000;g.begin=g.at
}
export function advance(g,now){
 if(g.phase!=='play'||now<g.at+50)return false
 const stop=Math.min(now,g.at+10000)
 while(g.phase==='play'&&g.at+50<=stop){g.at+=50;step(g)}
 if(now-g.at>=50&&g.phase==='play')g.at=now
 return true
}
