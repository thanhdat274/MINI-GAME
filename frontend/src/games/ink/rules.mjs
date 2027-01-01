export const maps=['Trường học','Công viên','Sân thượng','Nhà máy','Cầu cảng','Mê cung']
export const colors=['#008aff','#ff4b29','#9b42ff','#00bb77','#ffae00','#ef2999','#00cbd3','#93c319','#824736','#4148b4','#cb003a','#24745d']
export const W=32,H=24, duration=1800
export const team=(size,i)=>size?i%2:i
export const label=size=>size?size+'v'+size:'Đấu tự do'
const layouts=[
 [[7,5,5,2],[7,16,5,2],[15,9,2,6]],
 [[7,7,2,2],[10,14,2,2],[14,5,2,2],[5,13,2,2],[14,11,4,2]],
 [[6,8,7,1],[9,14,1,5],[15,3,2,4],[13,12,2,2]],
 [[6,5,2,7],[11,9,3,2],[6,16,6,2],[15,14,2,2]],
 [[5,4,3,3],[11,4,2,5],[5,17,3,3],[11,15,2,5],[14,11,4,2]],
 [[6,4,6,1],[6,9,1,6],[11,7,2,10],[14,4,4,1],[14,19,4,1]]
]
export function start(size,map,n,now,match=1){
 const boxes=layouts[map].flatMap(([x,z,w,h])=>2*x+w===W&&2*z+h===H?[[x,z,w,h]]:[[x,z,w,h],[W-x-w,H-z-h,w,h]])
 const grid=Array(W*H).fill(-1)
 for(const [x,z,w,h] of boxes)for(let a=x;a<x+w;a++)for(let b=z;b<z+h;b++)grid[b*W+a]=-2
 const players=Array.from({length:size*2||n},(_,i)=>{
  const a=i*2*Math.PI/n
  return {x:size?(i%2?29:3):16+14*Math.cos(a),z:size?((i>>1)+.5)*H/size:12+10*Math.sin(a),
   side:team(size,i),a:size?(i%2?Math.PI:0):a+Math.PI,wait:0,slow:0,weapon:0,painted:0}
 })
 return {size,map,match,boxes,players,grid,phase:'play',since:now,t:0,total:grid.filter(v=>v===-1).length,scores:Array(size?2:n).fill(0)}
}
function open(g,x,z){
 return x>=0&&x<W&&z>=0&&z<H&&g.grid[Math.floor(z)*W+Math.floor(x)]!==-2
}
export function control(p,d,t){
 const {x,z,a,weapon,fire,skin}=d
 if(![x,z,a].every(Number.isFinite)||![0,1,2,3].includes(weapon))return
 p.input={x:Math.sign(x)*Math.min(1,Math.abs(x)),z:Math.sign(z)*Math.min(1,Math.abs(z)),a,weapon,fire:fire===true}
 p.skin=[1,2].includes(skin)?skin:0
 p.active=t+5
}
function splash(g,p,x,z,r){
 const k=Math.ceil(r)
 for(let i=Math.floor(x)-k;i<=x+k;i++)for(let j=Math.floor(z)-k;j<=z+k;j++){
  if(!open(g,i,j)||Math.hypot(i+.5-x,j+.5-z)>r)continue
  const index=j*W+i,old=g.grid[index]
  if(old===p.side)continue
  if(old>=0)g.scores[old]--
  g.grid[index]=p.side
  g.scores[p.side]++
  p.painted++
 }
 for(const q of g.players)if(q.side!==p.side&&Math.hypot(q.x-x,q.z-z)<r)q.slow=5
}
function step(g,p,i,bot){
 let {x=0,z=0,a=p.a,weapon=p.weapon,fire=false}=p.active>=g.t?p.input:{}
 if(bot){
  if(!p.dir||g.t%18===i||p.stuck){
   const angle=(g.t*1.738+i*2.41)
   p.dir=[Math.cos(angle),Math.sin(angle)]
  }
  ;[x,z]=p.dir
  a=Math.atan2(z,x)+Math.sin(g.t*.23)*.75
  weapon=(Math.floor(g.t/45)+i)%4
  fire=g.t%4!==1
 }
 p.weapon=weapon;p.a=a
 const speed=(p.slow>0?.24:.51)/Math.max(1,Math.hypot(x,z))
 p.slow=Math.max(0,p.slow-1)
 const dx=x*speed,dz=z*speed
 p.stuck=false
 if(open(g,p.x+dx+Math.sign(dx)*.38,p.z))p.x+=dx
 else p.stuck=true
 if(open(g,p.x,p.z+dz+Math.sign(dz)*.38))p.z+=dz
 else p.stuck=true
 if(p.wait>0)p.wait--
 if(!fire||p.wait)return
 p.wait=[2,23,1,4][weapon]
 let u=p.x,v=p.z
 for(let j=1;j<=[12,15,2,3][weapon];j++){
  const tx=p.x+Math.cos(a)*j*.5,tz=p.z+Math.sin(a)*j*.5
  if(!open(g,tx,tz))break
  u=tx;v=tz
  if(!weapon&&j%2===0)splash(g,p,u,v,.84)
 }
 const r=[1.28,3.9,1.8,2.6][weapon]
 splash(g,p,u,v,r)
 p.hit={u,v,r,t:g.t}
}
export function tick(g,now,bots){
 const limit=Math.min(duration,Math.floor((now-g.since)/100))
 while(g.t<limit){
  g.t++
  for(let j=0;j<g.players.length;j++){
   const i=(j+g.t)%g.players.length
   step(g,g.players[i],i,bots[i])
  }
 }
 if(g.t===duration){
  g.phase='end'
  const best=Math.max(...g.scores)
  g.winner=g.scores.indexOf(best)===g.scores.lastIndexOf(best)?g.scores.indexOf(best):-1
 }
}
