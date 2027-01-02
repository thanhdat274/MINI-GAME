export const levels=['Dễ','Vừa','Khó'],maps=['Đầu lân','Đuôi lân']
export const moves=['Cúi','Bật cao','Vươn'],teams=['Hồng Phúc','Kim Lộc','Ngọc An']
export const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
export const side=(g,i)=>Math.floor(i/2)
export const role=(g,i)=>(i+g.map)%2
export const total=23,duration=48000,goal=Math.ceil(total/2)
export const target=(j,r)=>2000*(j+1)+500*r
export const windowMs=[350,260,175]
export const snapshot=g=>g||{}
export function start(n,mode,map,bots,now,match=1,random=Math.random){
 const chart=Array.from({length:total},(_,i)=>i<3?[1,0,2][i]:Math.floor(random()*3))
 const players=Array.from({length:n},()=>({hits:0,results:[]}))
 const troupes=Array.from({length:n/2},()=>({score:0,combo:0,best:0,steps:0,done:0}))
 return {mode,map,bots,match,phase:'play',begin:now+3500,players,troupes,chart,done:0}
}
export function judge(g,i,j,key,t){
 if(key!==g.chart[j])return 0
 const delta=Math.abs(t-target(j,role(g,i)))
 return delta<=90?2:delta<=windowMs[g.mode]?1:0
}
function record(p,j,value){
 p.results[j]=value
 if(value)p.hits++
}
export function input(g,i,commands,now){
 if(!g.players[i]||g.phase!=='play'||g.paused||g.bots.includes(i)||!Array.isArray(commands)||commands.length>4)return false
 const elapsed=now-g.begin,p=g.players[i]
 let changed=false
 for(const c of commands){
  if(!valid(c?.j,total)||!valid(c.key,3)||!Number.isFinite(c.t)||c.j<g.done||p.results[c.j]!=null)continue
  if(c.t<elapsed-750||c.t>elapsed+130||Math.abs(c.t-target(c.j,role(g,i)))>900)continue
  record(p,c.j,judge(g,i,c.j,c.key,c.t));changed=true
 }
 return changed
}
export function advance(g,now){
 if(g.phase!=='play'||g.paused)return false
 const t=now-g.begin
 let changed=false
 while(g.done<total){
  const j=g.done
  for(const i of g.bots){
   const p=g.players[i]
   if(p.results[j]!=null||t<target(j,role(g,i)))continue
   const roll=(j*37+i*17+g.match*13)%101
   const partner=!g.bots.includes(i^1)
   record(p,j,roll<(partner?0:[21,12,6][g.mode])?0:roll<60?1:2)
   changed=true
  }
  if(t<target(j,1)+60)break
  g.troupes.forEach((team,k)=>{
   if(team.done>j)return
   const pair=g.players.slice(2*k,2*k+2)
   if(pair.some(p=>p.results[j]==null)&&t<target(j,1)+900)return
   for(const p of pair)if(p.results[j]==null)record(p,j,0)
   const [front,back]=pair.map(p=>p.results[j])
   team.done++;changed=true
   team.combo=front&&back?team.combo+1:0
   if(team.combo)team.steps++
   team.best=Math.max(team.best,team.combo)
   team.score+=(front+back)*25+(team.combo?100+Math.min(team.combo,10)*5:0)
  })
  if(g.troupes.some(team=>team.done===j))break
  g.done++;changed=true
 }
 if(t>=duration){
  g.phase='end'
  const scores=g.troupes.map(q=>q.score),high=Math.max(...scores)
  g.winner=scores.length===1?(g.troupes[0].steps>=goal?0:1):scores.indexOf(high)===scores.lastIndexOf(high)?scores.indexOf(high):-1
  changed=true
 }
 return changed
}
