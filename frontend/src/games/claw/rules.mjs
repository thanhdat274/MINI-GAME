export const modes=['Cổ điển','Tự do','Siêu tốc','Săn thú hiếm','Đấu máy','Chung thiết bị','Online']
export const goals=['Đạt 600 điểm trong 5 lượt gắp.','Gắp thỏa thích để hoàn thành bộ sưu tập.','Ghi ít nhất 1.200 điểm trong 60 giây.','Gắp 3 thú hiếm trở lên trong 6 lượt.','Đua điểm với máy.','Mỗi người lần lượt điều khiển một máy gắp.','2–8 người luân phiên, mỗi lượt ngắm 25 giây.']
export const themes=['Kẹo đào','Biển xanh','Đêm sao']
export const animals=['Gấu','Thỏ','Mèo','Ếch','Cún','Heo','Cáo','Gà']
export const faces=['🐻','🐰','🐱','🐸','🐶','🐷','🦊','🐥']
export const coats=['#eeaa68','#ff94ab','#80ceee','#a8de78','#ad9afd','#ffcf43']
export const tiers=['Thường','Đặc biệt','Hiếm','Sử thi','Huyền thoại']
export const toys=coats.flatMap((color,j)=>animals.map((name,i)=>({
 name:name+' '+['Bánh Quy','Dâu','Mây','Matcha','Tinh Tú','Hoàng Kim'][j],color,animal:i,tier:Math.max(0,j-1),points:[100,100,150,230,350,550][j],radius:.66-j*.054
})))
export const dropMs=3100
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const levels=['Dễ','Vừa','Khó']
// Móc luôn đung đưa quanh chỗ ngắm nên phải chọn đúng lúc để thả.
export function sway(level,t){
 const a=[.1,.32,.58][level]
 return {x:a*Math.sin(t/620),z:a*.7*Math.sin(t/910+1)}
}
const rand=n=>Math.floor(Math.random()*n)
function prize(i,rare){
 const r=rand(100),coat=rare?3+rand(3):r<50?rand(2):r<77?2:r<92?3:r<98?4:5
 return {id:8*coat+rand(8),x:(i%5-2)*2+(rand(31)-15)/100,z:(Math.floor(i/5)-1)*2.04+(rand(31)-15)/100}
}
export const roundsFor=(mode,n)=>[5,0,0,6,n,n,n][mode]
function aim(g,t){
 g.phase='aim';g.at=t;g.until=g.mode===6?t+25000:g.mode===2?g.deadline:0
 g.x=0;g.z=0
}
export function start(n,mode,t,match=1,rounds=3,theme=0,level=1){
 if(!Number.isInteger(n)||n<1||n>8||!Number.isInteger(mode)||mode<0||mode>6)throw Error('Cấu hình không hợp lệ')
 const g={match,mode,rounds:roundsFor(mode,rounds),theme,level,turn:0,seq:0,deadline:t+60000,
 players:Array.from({length:n},()=>({score:0,caught:[],rare:0,tries:0,combo:0,out:false})),
 board:Array.from({length:15},(_,i)=>prize(i,i===3||mode===3&&i%3===0))}
 aim(g,t)
 return g
}
export function nearest(g,x,z){
 let slot=-1,dist=Infinity
 g.board.forEach((q,i)=>{
  const d=Math.hypot(q.x-x,q.z-z)
  if(d<dist){slot=i;dist=d}
 })
 return {slot,dist}
}
function drop(g,x,z,t,timeout=false){
 const {slot,dist}=nearest(g,x,z),q=g.board[slot]
 g.seq++;g.phase='drop';g.at=t;g.until=t+dropMs
 g.x=x;g.z=z
 g.drop={i:g.turn,slot,id:q.id,dist,timeout,win:!timeout&&dist<=toys[q.id].radius,slip:!timeout&&dist<=.89&&dist>toys[q.id].radius}
}
export function act(g,i,d,t){
 if(g.phase!=='aim'||g.turn!==i||d.match!==g.match||d.seq!==g.seq||g.until&&t>=g.until||!Number.isFinite(d.x)||!Number.isFinite(d.z)||Math.abs(d.x)>4.8||Math.abs(d.z)>2.9)return false
 if(d.op==='aim'){g.x=d.x;g.z=d.z;return true}
 if(d.op!=='drop')return false
 drop(g,d.x,d.z,t);return true
}
function end(g){
 g.phase='end';g.until=0
 const high=Math.max(...g.players.filter(p=>!p.out).map(p=>p.score))
 const ok=[high>=600,true,high>=1200,g.players[0].rare>=3][g.mode]
 g.winners=g.players.flatMap((p,i)=>!p.out&&p.score===high&&ok!==false?[i]:[])
}
function resolve(g,t){
 const d=g.drop,p=g.players[d.i]
 p.tries++
 if(d.win&&!p.out){
  const a=toys[d.id]
  p.combo++;p.caught.push(d.id)
  if(a.tier>=2)p.rare++
  d.points=a.points+Math.min(100,25*(p.combo-1))
  p.score+=d.points
  g.board[d.slot]=prize(d.slot,g.mode===3&&d.slot%3===0)
 }else{
  p.combo=0
  if(d.slip&&g.board[d.slot]){
   const q=g.board[d.slot]
   q.x=clamp(q.x*0.9,-4.4,4.4)
   q.z=clamp(q.z*0.9,-2.5,2.5)
  }
 }
 g.last=d;delete g.drop
 if(g.mode===2&&t>=g.deadline||g.rounds&&g.players.every(q=>q.out||q.tries>=g.rounds))return end(g)
 do{g.turn=(g.turn+1)%g.players.length}while(g.players[g.turn].out)
 aim(g,t)
}
export function advance(g,t){
 if(g.phase==='end')return false
 if(g.phase==='drop'&&t>=g.until){resolve(g,t);return true}
 if(g.phase!=='aim')return false
 if(g.mode===2&&t>=g.deadline){end(g);return true}
 if(g.mode===6&&t>=g.until){drop(g,0,0,t,true);return true}
 if(g.mode===4&&g.turn===1&&t>=g.at+1200){
  const pool=g.board.slice().sort((a,b)=>toys[b.id].points-toys[a.id].points)
  const q=pool[rand([15,7,3][g.level])]
  const a=Math.random()*Math.PI*2,d=Math.random()*[1.25,.77,.49][g.level]
  drop(g,clamp(q.x+d*Math.cos(a),-4.8,4.8),clamp(q.z+d*Math.sin(a),-2.9,2.9),t)
  return true
 }
 return false
}
export function leave(g,i,t){
 if(g.phase==='end'||g.players[i].out)return
 g.players[i].out=true
 if(g.players.filter(p=>!p.out).length<=1)return end(g)
 if(i===g.turn){
  if(g.phase==='aim')drop(g,0,0,t,true)
  g.drop.win=false;resolve(g,t)
 }
}
