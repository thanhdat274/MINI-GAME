export const levels=['Vườn tre','Đảo san hô','Đền dung nham']
export const maps=['Chỉ đường','Bịt mắt']
export const arrows=['↑','→','↓','←']
export const labels=['Lên','Phải','Xuống','Trái']
export const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
export const side=(g,i)=>Math.floor(i/2)
export const neighbor=(k,d,n)=>{
 const j=k+[-n,1,n,-1][d]
 return valid(j,n*n)&&Math.abs(j%n-k%n)<=1?j:-1
}
// Search only through walkable tiles. The bot prefers a safe detour to a spike.
function route(grid,n,at,goals,safe=true){
 const queue=[at],first=new Map([[at,-1]])
 for(const k of queue){
  if(goals.includes(k))return first.get(k)
  for(let d=0;d<4;d++){
   const j=neighbor(k,d,n)
   if(j<0||grid[j]===1||(safe&&grid[j]===2)||first.has(j))continue
   first.set(j,k===at?d:first.get(k));queue.push(j)
  }
 }
 return safe?route(grid,n,at,goals,false):-1
}
function layout(mode,random){
 const n=7+mode,home=n*(n-1),exit=n-1,grid=Array(n*n).fill(0)
 const gems=[n+1,n*(n-1)-2,Math.floor(n/2)*(n+1)].slice(0,mode+1)
 const pool=grid.map((_,i)=>i).filter(i=>![home,exit,...gems].includes(i))
 let walls=0
 while(pool.length&&walls<Math.floor(n*n*.29)){
  const k=pool.splice(Math.floor(random()*pool.length),1)[0]
  grid[k]=1
  if([...gems,exit].every(j=>route(grid,n,home,[j])>=0))walls++
  else grid[k]=0
 }
 for(let i=0;i<mode*3&&pool.length;i++)grid[pool.splice(Math.floor(random()*pool.length),1)[0]]=2
 return {n,home,exit,grid,gems}
}
export function start(size,mode,map,bots,now,match=1,random=Math.random){
 const board=layout(mode,random)
 const teams=Array.from({length:size/2},(_,i)=>({
  guide:i*2+map,at:board.home,left:[...board.gems],queue:[],steps:0,bumps:0,wait:now,auto:now+450,last:-1
 }))
 return {...board,teams,mode,map,match,bots,phase:'play',begin:now,deadline:now+120000,winner:-1}
}
function walk(g,t,d,now){
 const next=neighbor(t.at,d,g.n)
 t.steps++;t.last=d;t.queue.shift()
 t.auto=now+350
 if(next<0||g.grid[next]===1){
  t.bumps++;t.queue=[];t.wait=now+450;return
 }
 t.at=next;t.left=t.left.filter(k=>k!==next)
 t.wait=now+(g.grid[next]===2?2000:180)
 if(next===g.exit&&!t.left.length){
  g.winner=g.teams.indexOf(t);g.phase='end';g.endedAt=now
 }
}
export function input(g,i,a,now){
 if(!a||!valid(i,g.teams.length*2)||g.bots.includes(i)||g.phase!=='play'||g.paused||now>=g.deadline)return false
 const t=g.teams[side(g,i)]
 if(t.guide===i){
  if(a.type==='clear'){t.queue=[];return true}
  if(a.type!=='signal'||!valid(a.d,4)||t.queue.length>=5)return false
  t.queue.push(a.d)
  t.auto=Math.max(t.auto,now+200)
 }else{
  if(a.type!=='step'||!valid(a.d,4)||now<t.wait)return false
  walk(g,t,a.d,now)
 }
 return true
}
export function advance(g,now){
 if(g.phase!=='play'||g.paused)return false
 if(now>=g.deadline){g.phase='end';g.endedAt=now;g.winner=g.teams.length;return true}
 let changed=false
 for(const t of g.teams){
  if(now<t.auto||now<t.wait)continue
  if(g.bots.includes(t.guide)&&!t.queue.length){
   const d=route(g.grid,g.n,t.at,t.left.length?t.left:[g.exit])
   if(d>=0)t.queue.push(d)
   t.auto=now+900;changed=true
  }else if(g.bots.includes(t.guide^1)&&t.queue.length){
   walk(g,t,t.queue[0],now);t.auto=now+570;changed=true
   if(g.phase==='end')break
  }
 }
 return changed
}
export function snapshot(g,i){
 if(!g)return {}
 const {mode,map,match,phase,begin,deadline,winner,endedAt,n,exit,grid,bots}=g
 const team=side(g,i),t=g.teams[team],guide=t.guide===i,full=guide||phase==='end'
 const tiles=[]
 for(let k=0;k<grid.length;k++){
  const x=k%n-t.at%n,z=Math.floor(k/n)-Math.floor(t.at/n)
  if(!full&&Math.abs(x)+Math.abs(z)>1)continue
  tiles.push({x:full?k%n:x+1,z:full?Math.floor(k/n):z+1,kind:k===exit?4:t.left.includes(k)?3:grid[k]})
 }
 return {mode,map,match,phase,begin,deadline,winner,endedAt,bots,team,guide,tiles,n:full?n:3,
  at:full?t.at:4,queue:t.queue,steps:t.steps,last:t.last,bumps:t.bumps,wait:t.wait,
  found:g.teams.map(v=>g.gems.length-v.left.length),total:g.gems.length}
}
