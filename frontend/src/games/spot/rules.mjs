export const maps=['Đồi táo','Vịnh san hô','Trạm mặt trăng']
export const levels=['Dễ · 5 điểm','Vừa · 7 điểm','Khó · 9 điểm']
export const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
export const side=(g,i)=>i
export const points=[[53,46],[168,53],[293,40],[424,54],[68,152],[175,133],[273,168],[393,147],[51,260],[174,252],[297,272],[419,252]]
export const radius=28
export function snapshot(g){
 if(!g)return {}
 const {nextBot,...view}=g
 return view
}
function round(g,now,random){
 g.round++
 g.scene=(g.map+g.round)%maps.length
 const pool=points.map((_,i)=>i)
 g.targets=Array.from({length:5+2*g.mode},()=>pool.splice(Math.floor(random()*pool.length),1)[0])
 // Randomize which picture contains each variant, including unchanged details.
 g.pictureA=points.map((_,i)=>i).filter(()=>random()<.5)
 g.pictureB=points.map((_,i)=>i).filter(i=>g.pictureA.includes(i)!==g.targets.includes(i))
 g.found={}
 g.begin=now+2000
 g.deadline=g.begin+[55000,50000,45000][g.mode]
 g.reveal=0
 for(const p of g.players){p.lock=0;p.miss=null}
 g.nextBot=g.begin+[7800,5400,3900][g.mode]
}
export function start(n,mode,map,bots,now,match=1,random=Math.random){
 const g={players:Array.from({length:n},()=>({score:0})),mode,map,bots,match,round:-1,phase:'play'}
 round(g,now,random)
 return g
}
function award(g,i,id,now){
 g.found[id]=i
 g.players[i].score++
 if(Object.keys(g.found).length===g.targets.length)g.reveal=now+2400
}
export function input(g,i,pick,now){
 const p=g.players[i]
 if(!p||g.paused||g.phase!=='play'||g.reveal||now<g.begin||now>=g.deadline||now<p.lock||pick?.round!==g.round)return false
 const {x,y}=pick
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>480||y<0||y>320)return false
 const id=g.targets.find(k=>Math.hypot(x-points[k][0],y-points[k][1])<=radius)
 if(id===undefined){p.lock=now+2000;p.miss={x,y}}
 else if(g.found[id]!==undefined)return false
 else award(g,i,id,now)
 return true
}
export function advance(g,now,random=Math.random){
 if(g.phase!=='play'||g.paused)return false
 let changed=false
 while(!g.reveal&&g.bots.length&&g.nextBot<=now&&g.nextBot<g.deadline){
  const open=g.targets.filter(k=>g.found[k]===undefined)
  award(g,g.bots[Math.floor(random()*g.bots.length)],open[Math.floor(random()*open.length)],g.nextBot)
  g.nextBot+=Math.round([8400,6100,4200][g.mode]*(.8+random()*.4)/Math.sqrt(g.bots.length))
  changed=true
 }
 if(!g.reveal&&now>=g.deadline){g.reveal=now+3500;changed=true}
 if(g.reveal&&now>=g.reveal){
  if(g.round<2)round(g,now,random)
  else{
   g.phase='end'
   const scores=g.players.map(p=>p.score),high=Math.max(...scores)
   g.winner=scores.indexOf(high)===scores.lastIndexOf(high)?scores.indexOf(high):-1
  }
  changed=true
 }
 return changed
}
