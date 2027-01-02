export const teams=['Đi tìm','Ẩn nấp'],colors=['#4397ff','#20be89']
export const maps=['Sân vườn','Bến cảng','Chợ đêm']
export const forms=['Chậu cây','Thùng gỗ','Ghế đẩu','Thùng phuy','Hộp quà']
export const hide=240,limit=2040
export const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
export const side=(g,i)=>(i-g.mode)%3===0?0:1
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function start(n,mode,map,bots,now,match=1,random=Math.random){
 const cells=Array.from({length:99},(_,i)=>({x:i%11,y:Math.floor(i/11)})).filter(c=>dist(c,{x:5,y:4})>1)
 const draw=()=>({...cells.splice(Math.floor(random()*cells.length),1)[0],form:Math.floor(random()*forms.length)})
 const players=Array.from({length:n},(_,i)=>{
  const team=side({mode},i)
  return {i,team,...(team?draw():{x:5,y:4}),keys:0,next:0,cool:0,points:0,out:false}
 })
 return {mode,map,players,bots,objects:Array.from({length:38+map*4},draw),phase:'play',tick:0,at:now,begin:now,match}
}
export function input(g,i,k){
 const p=g.players[i]
 if(!p||p.out||g.phase!=='play'||!valid(k,32))return false
 if(k&16&&!(p.keys&16))p.action=true
 if(k&15)p.step=k&15
 p.keys=k;p.until=g.tick+14
 return true
}
function bot(g,p){
 const t=g.tick
 if(p.team){
  const danger=g.players.find(q=>!q.team&&dist(q,p)<2.3)
  if(t<hide&&t<45||danger&&t>=hide&&danger.cool>t){
   if(!p.target||dist(p,p.target)<1||danger&&dist(p.target,danger)<3)
    p.target={...g.objects[(t+p.i*17)%g.objects.length]}
  }else p.target=null
 }else{
  const nearby=g.objects.concat(g.players.filter(q=>q.team&&!q.out))
  const moving=nearby.find(q=>q.moved>t-10&&dist(q,p)<4)
  if(moving)p.target={x:moving.x,y:moving.y}
  if(!p.target){
   const options=nearby.filter(q=>!p.checked?.includes(q.y*11+q.x))
   const q=options[(t*7+p.i*13)%options.length]
   if(!q){p.checked=[];return}
   p.target={x:q.x,y:q.y}
  }
  if(dist(p,p.target)<=1){
   if(p.cool<=t){
    p.action=true
    p.checked=[...p.checked||[],...nearby.filter(q=>dist(p,q)<=1).map(q=>q.y*11+q.x)].slice(-30)
    p.target=null
   }
   return
  }
 }
 const a=p.target
 if(a)p.step=a.x!==p.x?(a.x<p.x?1:2):a.y<p.y?4:8
}
function turn(g,p){
 const t=g.tick
 if(p.out)return
 if(!p.team&&t<hide){p.action=false;p.step=0;return}
 if(g.bots.includes(p.i))bot(g,p)
 const k=p.step||(t<p.until?p.keys:0)
 if(t>=p.next&&k&15){
  p.step=0
  const x=p.x+Number(!!(k&2))-Number(!!(k&1)),y=p.y+(k&3?0:Number(!!(k&8))-Number(!!(k&4)))
  if(valid(x,11)&&valid(y,9)&&(!p.team||!g.players.some(q=>q.team&&!q.out&&q.x===x&&q.y===y))){
   const obj=p.team&&g.objects.find(o=>o.x===x&&o.y===y)
   if(obj)Object.assign(obj,{x:p.x,y:p.y})
   Object.assign(p,{x,y,moved:t})
  }
  p.next=t+(p.team?6:4)
 }
 if(!p.action)return
 p.action=false
 if(t<p.cool)return
 if(p.team){p.form=(p.form+1)%forms.length;p.cool=t+10;return}
 p.scan={x:p.x,y:p.y,t,hits:0}
 for(const q of g.players)if(q.team&&!q.out&&dist(q,p)<=1){
  q.out=true;p.points++;p.scan.hits++
 }
 p.cool=t+(p.scan.hits?18:80)
}
export function advance(g,now){
 if(g.phase!=='play'||now<g.at+50)return false
 while(g.at+50<=now&&g.phase==='play'){
  g.at+=50;g.tick++
  for(const p of g.players)turn(g,p)
  const alive=g.players.filter(p=>p.team&&!p.out)
  if(!alive.length||g.tick>=limit){g.phase='end';g.winner=alive.length?1:0}
  if(alive.length&&g.tick>hide&&(g.tick-hide)%400===0){
   const q=alive[((g.tick-hide)/400-1)%alive.length]
   g.hint={x:Math.floor(q.x/3)*3,y:Math.floor(q.y/3)*3,t:g.tick}
  }
 }
 return true
}
// Merge disguised players into the scenery before sending a hunter's view.
export function snapshot(g,i){
 if(!g)return {}
 const secret=!g.players[i].team&&g.phase==='play'
 const objects=g.objects.map(({x,y,form})=>({x,y,form}))
 const players=g.players.map(({i,team,x,y,form,points,out,cool,scan})=>{
  if(team&&secret){
   if(!out)objects.push({x,y,form})
   return {i,team,points,out}
  }
  return {i,team,x,y,form,points,out,cool,scan}
 })
 return {players,objects:secret&&g.tick<hide?[]:objects.sort((a,b)=>a.y-b.y||a.x-b.x),
  tick:g.tick,phase:g.phase,at:g.at,begin:g.begin,match:g.match,winner:g.winner,hint:g.hint}
}
