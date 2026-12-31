export const modes=['Cổ điển','Đấu máy','Chung thiết bị','Online','Đếm ngược','Thử thách','Sinh tồn']
export const colors=['Đỏ','Vàng','Xanh']
export const color=id=>(id+Math.floor(id/3))%3
// Đông người thì tháp cao hơn để ai cũng có lượt rút: 15, 18 (như bộ Jenga thật) hoặc 21 tầng.
export const layersFor=n=>n<5?15:n<9?18:21
const fresh=n=>Array.from({length:layersFor(n)},(_,i)=>[3*i,3*i+1,3*i+2])
export const slots=g=>g.rows.at(-1).includes(null)?g.rows.at(-1).flatMap((v,i)=>v===null?[i]:[]):[0,1,2]
// Project the mass above each contact onto the supporting strips along its narrow axis.
export function margin(rows,skip=-1){
 let x=0,z=0,m=0,min=1.5
 for(let h=rows.length-1;h>=0;h--){
  let lo=2,hi=-2
  const center=m?(h%2?x:z)/m:0
  for(let j=0;j<3;j++){
   const id=rows[h][j]
   if(id===null||id===skip)continue
   lo=Math.min(lo,j-1.49);hi=Math.max(hi,j-.51)
   if(h%2)x+=j-1
   else z+=j-1
   m++
  }
  if(h<rows.length-1)min=Math.min(min,center-lo,hi-center)
 }
 return min
}
export function choices(g){
 const limit=g.rows.length-(g.rows.at(-1).includes(null)?2:1)
 return g.rows.slice(0,limit).flat().filter(id=>id!==null&&
  (g.target==null||(g.exact?id===g.target:color(id)===g.target)))
}
export const friction=(g,id)=>.12+((id*31+g.seed*7+g.moves*17)%80)/100
export function safety(g,id,force=0){
 return margin(g.rows,id)-friction(g,id)*(.055+force*.64)
}
function turn(g,t){
 g.until=g.mode===4?t+g.seconds*1000:0
 g.target=null
 if(g.mode===5){
  const all=choices(g),safe=all.filter(id=>safety(g,id)>0)
  const pool=safe.length?safe:all
  const id=pool[(g.seed+g.moves*23)%pool.length]
  g.exact=!!(g.moves%2)
  g.target=g.exact?id:color(id)
 }
}
export function start(n,mode,t,seconds=20,match=1){
 if(!Number.isInteger(n)||n<1||n>12)throw Error('Số người không hợp lệ')
 const g={rows:fresh(n),phase:'play',seed:Math.floor(Math.random()*1000),match,mode,seconds,turn:0,alive:Array.from({length:n},(_,i)=>i),recent:Array(n).fill(0),scores:Array(n).fill(0),moves:0,best:layersFor(n),held:null,rev:0}
 turn(g,t)
 return g
}
function next(g,i){
 for(let k=1;k<=g.scores.length;k++){
  const j=(i+k)%g.scores.length
  if(g.alive.includes(j))return j
 }
}
export function lose(g,t,reason,i=g.turn){
 g.rev++;g.reason=reason;g.loser=i
 g.alive=g.alive.filter(j=>j!==i)
 g.until=0
 if(g.mode===6&&g.alive.length>1){
  g.phase='fall';g.restart=t+4600;g.turn=next(g,i)
 }else{
  g.phase='end'
  g.winner=g.alive.length===1?g.alive[0]:g.alive.slice().sort((a,b)=>g.scores[b]-g.scores[a]||g.recent[b]-g.recent[a])[0]??-1
 }
}
export function tick(g,t){
 if(g.phase==='fall'&&t>=g.restart){
  g.phase='play';g.rows=fresh(g.scores.length);g.held=null;g.rev++;g.reason=null;turn(g,t);return true
 }
 if(g.phase==='play'&&g.until&&t>=g.until){lose(g,t,'Hết giờ');return true}
 return false
}
export function play(g,i,d,t){
 if(tick(g,t)||g.phase!=='play'||i!==g.turn||d.rev!==g.rev||d.match!==g.match)return false
 if(g.held===null){
  if(!choices(g).includes(d.id)||!Number.isFinite(d.force)||d.force<0||d.force>1)return false
  const stable=safety(g,d.id,d.force)>0
  for(const row of g.rows)if(row.includes(d.id))row[row.indexOf(d.id)]=null
  g.held=d.id
  if(!stable)lose(g,t,'Tháp đổ')
 }else{
  if(!slots(g).includes(d.slot))return false
  if(!g.rows.at(-1).includes(null))g.rows.push([null,null,null])
  g.rows.at(-1)[d.slot]=g.held;g.held=null
  if(margin(g.rows)<=0)lose(g,t,'Lệch trọng tâm')
  else{
   g.best=Math.max(g.best,g.rows.length)
   g.moves++;g.recent[i]=g.moves;g.scores[i]++;g.turn=next(g,i);turn(g,t)
  }
 }
 g.rev++
 return true
}
export function bot(g,level){
 const data={match:g.match,rev:g.rev}
 if(g.held!==null){
  const free=slots(g)
  return {...data,slot:level&&free.includes(1)?1:free[Math.floor(Math.random()*free.length)]}
 }
 const ids=choices(g).sort((a,b)=>safety(g,b,.2)-safety(g,a,.2))
 const pool=level===2?1:level===1?Math.ceil(ids.length*.55):ids.length
 return {...data,id:ids[Math.floor(Math.random()*pool)],force:Math.random()*[.95,.55,.18][level]}
}
