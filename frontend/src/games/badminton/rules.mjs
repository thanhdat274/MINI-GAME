import {cleanWeather} from '../../climate.mjs'
export const shots=['Phông cao','Bỏ nhỏ','Đập cầu','Sấm sét']
export const courts=['Bình minh','Đêm hội','Hoàng hôn']
export const team=['Xanh','Cam']
export const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
export const home=(i,size)=>[size===2?220:130,size===2?740:830,345,615][i]
export const progress=(g,t)=>clamp((t-g.at)/g.ms,0,1)
export function position(g,t){
 const u=progress(g,t)
 return {x:g.from+(g.to-g.from)*u,y:g.y*(1-u)+393*u-4*g.arc*u*(1-u)}
}
export function windowOf(g){
 const cross=(480-g.from)/(g.to-g.from)
 return Math.max(.56,cross+.045)
}
// Mưa làm lông cầu nặng nên bay nhanh và thấp, tuyết làm cầu bay chậm và bổng.
// Gió đổi sau mỗi điểm: xuôi gió thì cầu tới nhanh, ngược gió thì chậm, chỗ rơi cũng lệch theo gió.
const air=[[1,1],[1,1],[.87,.84],[1.17,1.1]]
function launch(g,t,side,kind,x,y,to2){
 const front=to2??(kind===1||kind===2&&g.rally%2===0)
 const [pace,loft]=air[g.weather]||air[0],wind=g.wind||0
 const to=(side?front?315:92:front?645:868)+wind*22
 const cross=(480-x)/(to-x)
 // Keep the trajectory above the tape, even on a short defensive lift.
 const minArc=(y*(1-cross)+393*cross-278)/(4*cross*(1-cross))
 const arc=Math.max(Math.min([207,112,64,52][kind]*loft,y*.47+62),minArc)
 const ms=[1900,1750,1250,970][kind]*pace*(1-(side?-1:1)*wind*.17)
 const receiver=1-side+(front&&g.size===4?2:0)
 Object.assign(g,{from:x,to,y,arc,kind,at:t,ms,receiver,serial:g.serial+1})
 const u=windowOf(g)
 const chance=[.57,.79,.95][g.level]-(kind===3?.33:kind===2?.12:0)
 g.botTime=Math.random()<chance?t+ms*(u+(.98-u)*(.3+.58*Math.random())):0
 g.botShot=g.energy[receiver]>=100?3:Math.floor(Math.random()*(g.level?3:2))
}
// Người đứng ở ô phải (hoặc ô trái) của một đội lúc giao cầu. Đánh đơn thì luôn là chính người đó.
export const inBox=(g,side,right)=>g.size===2?side:(g.right?.[side]??side)===side===right?side:side+2
// Điểm của bên giao chẵn thì giao từ ô phải, lẻ thì từ ô trái, luôn giao chéo sân.
export const evenServe=g=>g.points[g.serving]%2===0
function serve(g,t,side){
 g.serving=side;g.rally=0
 if(g.weather===1)g.wind=(Math.random()<.5?-1:1)*(.5+Math.random()*.5)
 const right=evenServe(g),server=inBox(g,side,right),front=inBox(g,1-side,right)>=2
 g.hitter=g.server=server
 // Người giao đứng sau vạch giao cầu ngắn.
 const x=side?Math.max(660,home(server,g.size)):Math.min(300,home(server,g.size))
 launch(g,t+1450,side,front?1:0,x,291,front)
}
export function start(size,goal,level,bots,t,match=1,practice=false,sets=1,weather=0){
 const g={sets,games:[0,0],scores:[],size,goal,level,bots,match,practice,phase:'play',points:[0,0],right:[0,1],energy:Array(size).fill(0),hits:Array(size).fill(0),best:0,serial:0,weather:cleanWeather(weather)}
 serve(g,t,0)
 return g
}
function point(g,t,side,reason){
 g.points[side]++
 g.reason=reason
 g.last=side
 if(!g.practice&&g.points[side]>=g.goal&&(g.points[side]-g.points[1-side]>=2||g.points[side]===g.goal+9)){
  g.scores.push([...g.points])
  // Thắng 2 trong 3 ván mới thắng trận. Ván sau bên vừa thắng giao trước, điểm về 0.
  if(++g.games[side]>g.sets/2){g.phase='end';g.winner=side;return}
  g.points=[0,0];g.right=[0,1]
  serve(g,t+1800,side);return
 }
 // Bên đang giao ghi điểm thì hai người đổi ô rồi giao tiếp; giành lại quyền giao thì không đổi.
 if(g.size===4&&g.serving===side)g.right[side]=g.right[side]===side?side+2:side
 serve(g,t,side)
}
function strike(g,i,k,t){
 const p=position(g,t),side=i%2
 g.energy[i]=k===3?0:Math.min(100,g.energy[i]+34)
 g.hits[i]++;g.hitter=i
 g.best=Math.max(g.best,++g.rally)
 if(k===2&&progress(g,t)>.88){
  point(g,t,1-side,'Đập muộn, cầu mắc lưới')
  return
 }
 launch(g,t,side,k,p.x,p.y)
}
export function advance(g,t){
 const before=g.serial
 while(g.phase==='play'){
  const i=g.receiver
  if(g.bots.includes(i)&&g.botTime&&t>=g.botTime){
   const k=g.botShot===2&&progress(g,g.botTime)>.88?0:g.botShot
   strike(g,i,k,g.botTime)
  }else if(t>=g.at+g.ms)point(g,g.at+g.ms,1-i%2,'Cầu chạm sân')
  else break
 }
 return before!==g.serial||g.phase==='end'
}
export function hit(g,i,d,t){
 if(g.phase!=='play'||i!==g.receiver||g.bots.includes(i)||g.match!==d.match||g.serial!==d.serial||
 !Number.isInteger(d.kind)||d.kind<0||d.kind>3||d.kind===3&&g.energy[i]<100)return false
 const u=progress(g,t)
 if(u<windowOf(g)||u>=1)return false
 strike(g,i,d.kind,t)
 return true
}
