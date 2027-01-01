export const teams=['Cảnh sát','Cướp']
export const maps=['Phố cảng','Khu neon','Phố mùa thu','Phố cổ','Khu công nghiệp','Cảng đêm','Trung tâm mua sắm']
export const colors=['#2086ff','#fa454b']
export const exits=[{x:0,y:0},{x:100,y:0}]
export const seconds=120
export const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
export const side=(g,i)=>(i+g.mode)%2
export const dist=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y)
const parks=[[3,6,12,19,21],[1,9,11,13,20],[4,5,8,16,23],[0,7,12,17,24],[2,6,10,14,18,22],[2,7,12,17,22],[6,8,12,16,18]]
export const city=parks.map(skip=>Array.from({length:25},(_,i)=>({x:i%5*20+10,y:Math.floor(i/5)*20+10,park:skip.includes(i)})))
export const blocked=(map,x,y)=>{
 if(x< -3||y< -3||x>103||y>103)return true
 const b=city[map][Math.floor(x/20)+5*Math.floor(y/20)]
 return !!b&&!b.park&&Math.abs(x-b.x)<6.65&&Math.abs(y-b.y)<6.65
}
// Càng đông càng nhiều túi tiền: Cướp phải gom đủ số túi rồi mới thoát, trên phố luôn dư 4 túi (tối đa 12).
export const needFor=n=>Math.min(9,3+Math.floor(n/3))
// Ít người thì tên cướp có hai mạng; từ 11 người thì giam lâu gấp đôi và phải giam đủ 5 giây mới cứu được.
// Trận đông phải đưa nửa đội Cướp qua cổng mới thắng, một người thoát không kết thúc trận.
export const escapesFor=n=>Math.max(1,Math.ceil(Math.floor(n/2)/2))
export const crowded=n=>n>10
export const jailTime=n=>crowded(n)?600:300
export function start(n,mode,map,bots,now,match=1){
 if(!Number.isInteger(n)||n<2||n>20||!valid(mode,2)||!valid(map,maps.length))throw Error('Thiết lập trận không hợp lệ.')
 const points=[[20,60],[80,60],[40,40],[60,40],[0,40],[100,40],[20,20],[80,20],[40,80],[60,80],[40,20],[60,20]]
 const g={mode,map,bots,match,phase:'play',begin:now+3000,at:now+3000,tick:0,need:needFor(n),
  bags:points.slice(0,needFor(n)+4).map(([x,y],i)=>({x:map===2?100-x:x,y:map===1?100-y:y,i})),loot:0,lives:n<4?2:1,events:[]}
 g.players=Array.from({length:n},(_,i)=>{
  const team=side(g,i),slot=Math.floor(i/2)
  return {i,team,x:[40,60,20,80,0,100,30,70,10,90][slot],y:team?100:0,dx:0,dy:team?-1:1,moving:false,keys:0,until:0,boost:0,cool:0,jail:0,safe:0,points:0}
 })
 return g
}
export function input(g,i,keys){
 const p=g.players[i]
 if(!p||!valid(keys,32)||g.phase!=='play'||p.out||p.jail>g.tick)return false
 if(!keys&&!p.keys)return false
 p.keys=keys;p.until=g.tick+18
 if(keys&16)p.run=true
 return true
}
function clear(map,p,q){
 const n=Math.ceil(dist(p,q)/2)
 for(let i=1;i<n;i++)if(blocked(map,p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n))return false
 return true
}
const nearest=(p,arr)=>arr.reduce((a,b)=>!a||dist(p,b)<dist(p,a)?b:a,null)
function junctions(p){
 const xs=[Math.floor(p.x/20)*20,Math.ceil(p.x/20)*20]
 const ys=[Math.floor(p.y/20)*20,Math.ceil(p.y/20)*20]
 return xs.flatMap(x=>ys.map(y=>({x,y}))).filter(q=>q.x>=0&&q.x<=100&&q.y>=0&&q.y<=100)
}
// Every block has an open road around it. Route between visible intersections.
function route(g,p,q){
 if(clear(g.map,p,q))return q
 const ends=junctions(q).filter(b=>clear(g.map,q,b))
 let best=Infinity,way=q
 for(const a of junctions(p)){
  if(!clear(g.map,p,a))continue
  for(const b of ends){
   const score=dist(p,a)+Math.abs(b.x-a.x)+Math.abs(b.y-a.y)+dist(q,b)
   if(score>=best)continue
   best=score;way=a
   if(dist(p,a)<.7)way=p.i%2?{x:b.x,y:a.y}:{x:a.x,y:b.y}
   if(dist(p,way)<.7)way=b
  }
 }
 return way
}
function steer(g,p){
 const cops=g.players.filter(b=>!b.team)
 const free=g.players.filter(b=>b.team&&!b.jail&&!b.out)
 let goal
 if(!p.team){
  const sorted=free.sort((a,b)=>dist(a,p)-dist(b,p))
  goal=sorted[Math.floor(p.i/2)%sorted.length]
 }else{
  const danger=nearest(p,cops)
  const targets=g.loot>=g.need?exits:g.bags.filter(b=>!b.taken)
  const mate=nearest(p,g.players.filter(b=>b.jail))
  goal=mate&&dist(p,mate)<11?mate:nearest(p,targets)
  if(dist(p,danger)<7&&dist(p,goal)>4){
   const escape=junctions(p).filter(a=>dist(a,p)>3&&clear(g.map,p,a))
   goal=escape.sort((a,b)=>dist(b,danger)-dist(a,danger)+.45*(dist(a,goal)-dist(b,goal)))[0]||goal
  }
 }
 if(!goal)return
 const point=route(g,p,goal)
 p.tx=point.x;p.ty=point.y
 if(dist(p,goal)<14||g.tick%120<5)p.run=true
}
function move(g,p){
 if(p.out||p.jail>g.tick)return
 if(p.jail){p.jail=0;p.safe=g.tick+50}
 let x,y
 const bot=g.bots.includes(p.i)
 if(bot){
  if(p.tx===undefined||(g.tick+p.i)%5===0||Math.hypot(p.tx-p.x,p.ty-p.y)<.6)steer(g,p)
  x=p.tx-p.x;y=p.ty-p.y
 }else{
  const k=p.until>=g.tick?p.keys:0
  x=Number(!!(k&2))-Number(!!(k&1));y=Number(!!(k&8))-Number(!!(k&4))
 }
 if(p.run&&g.tick>=p.cool){p.boost=g.tick+28;p.cool=g.tick+150}
 p.run=false
 const length=Math.hypot(x,y)
 p.moving=length>.01
 if(!p.moving)return
 p.dx=x/length;p.dy=y/length
 const speed=Math.min(length,(bot?(p.team ? .363 : .38):.425)*(p.boost>g.tick?1.65:1))
 const nx=p.x+p.dx*speed,ny=p.y+p.dy*speed
 if(!blocked(g.map,nx,p.y))p.x=nx
 if(!blocked(g.map,p.x,ny))p.y=ny
}
function log(g,i,what){g.events=[{i,what,t:g.tick},...g.events.slice(0,4)]}
function step(g){
 g.tick++
 for(const p of g.players)move(g,p)
 const cops=g.players.filter(b=>!b.team),thieves=g.players.filter(b=>b.team&&!b.out)
 for(const p of thieves){
  if(p.jail)continue
  const cop=nearest(p,cops)
  if(g.tick>=p.safe&&dist(p,cop)<1.85){
   p.jail=g.tick+jailTime(g.players.length);p.moving=false;p.keys=0;p.boost=0;cop.points++
   log(g,cop.i,'bắt được #'+(p.i+1));continue
  }
  for(const mate of thieves)if(mate.jail&&dist(p,mate)<2.4&&(!crowded(g.players.length)||mate.jail-g.tick<500)){
   mate.jail=0;mate.safe=g.tick+55;p.points++;log(g,p.i,'cứu #'+(mate.i+1))
  }
  if(g.loot<g.need){
   for(const bag of g.bags)if(!bag.taken&&dist(p,bag)<2.25){
    bag.taken=true;g.loot++;p.points++;log(g,p.i,'lấy túi tiền');break
   }
  }else if(exits.some(e=>dist(p,e)<3)){
   p.out=true;p.moving=false;p.keys=0;p.points+=2;g.out=(g.out||0)+1;log(g,p.i,'thoát thành công')
   if(g.out>=escapesFor(g.players.length)){g.winner=1;break}
  }
 }
 if(g.winner===undefined&&thieves.every(p=>p.jail&&!p.out)&&g.lives>1){
  // Còn mạng: thả ở góc phố xa Cảnh sát nhất.
  g.lives--
  const corner=[[0,0],[100,0],[0,100],[100,100]].map(([x,y])=>({x,y})).sort((a,b)=>dist(b,nearest(b,cops))-dist(a,nearest(a,cops)))[0]
  for(const p of thieves)Object.assign(p,{...corner,jail:0,safe:g.tick+60,tx:undefined,ty:undefined})
  log(g,thieves[0].i,'trốn thoát, còn 1 mạng')
 }
 if(g.winner===undefined&&(!thieves.some(p=>!p.jail&&!p.out)&&thieves.some(p=>p.jail)||g.tick>=seconds*20))g.winner=0
 if(g.winner!==undefined)g.phase='end'
}
export function advance(g,now){
 if(g.phase!=='play'||now<g.at+50)return false
 while(g.phase==='play'&&now>=g.at+50){g.at+=50;step(g)}
 return true
}
