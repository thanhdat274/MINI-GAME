// look: bảng màu 0–3, wall: số tầng của năm cột, gale: gió mạnh, rain: đá không nảy, night: đường ngắm ngắn,
// glass: thành kính, mất một khối bên dưới là khối trên vỡ theo. gravity: sức hút.
const fort=[4,3,5,3,4]
const levels=[
 {name:'Đồi ngọc',look:0,hill:2},{name:'Hẻm hoàng hôn',look:1,hill:4},{name:'Đèo tuyết',look:2,hill:6},
 {name:'Thung lũng mưa',look:0,hill:4,rain:true},
 {name:'Lâu đài ban đêm',look:3,hill:3,night:true},
 {name:'Pháo đài kính',look:0,hill:3,glass:true},
 {name:'Vịnh gió lớn',look:1,hill:2,gale:true},
 {name:'Tháp đôi',look:0,hill:5,wall:[6,2,3,2,6]},
 {name:'Bão tuyết trên đèo',look:2,hill:7,gale:true,snow:true},
 {name:'Căn cứ mặt trăng',look:3,hill:6,gravity:11,moon:true},
 {name:'Núi lửa',look:1,hill:10,wall:[3,4,6,4,3]},
 {name:'Thành cổ đêm mưa',look:3,hill:5,night:true,rain:true,wall:[5,4,4,4,5]},
 {name:'Cung điện pha lê',look:2,hill:6,glass:true,wall:[4,5,7,5,4]}]
export const maps=levels.map(l=>l.name)
export const level=id=>levels[id-1]
export const notes=id=>{const l=level(id);return [l.rain&&'🌧 Đất ướt, đá nảy không nảy',l.night&&'🌙 Đường ngắm ngắn hơn',l.glass&&'🏺 Thành kính dễ vỡ dây chuyền',l.gale&&'💨 Gió rất mạnh',l.moon&&'🌕 Sức hút yếu, đá bay xa'].filter(Boolean).join(' · ')}
export const total=g=>(level(g.id).wall||fort).reduce((a,b)=>a+b,0)
export const ammo=['Đá tảng','Tách ba','Đá nảy','Băng giá']
export const team=['Lam','Đỏ']
export const side=i=>i%2
export const hp=(g,s)=>g.blocks.filter(b=>b.s===s).length
export const hill=(g,x)=>Math.max(0,g.height-Math.abs(x-50)*.8)
export function start(id,n,now,match=1,seed=Math.floor(Math.random()*10000)){
 const blocks=[],{wall=fort,hill,gale}=level(id)
 for(let s=0;s<2;s++)for(let col=0;col<5;col++){
  for(let row=0;row<wall[col];row++)
   blocks.push({s,col,x:(s?90:10)+(col-2)*2.6,y:1.2+row*2.4})
 }
 return {id,n,match,blocks,wind:gale?seed%13-6:seed%7-3,height:hill+seed%4,phase:'play',winner:-1,
 turn:0,rev:0,until:now+35000,ready:now,stock:[[99,3,3,2],[99,3,3,2]],ice:[false,false],gone:[]}
}
export function launch(s,angle,power){
 const a=angle*Math.PI/180,v=power*.47
 return {x:s?82:18,y:4,vx:(s?-1:1)*Math.cos(a)*v,vy:Math.sin(a)*v,bounce:0}
}
export function trace(g,{angle,power,type},preview=false){
 const s=side(g.turn),balls=[launch(s,angle,power)],frames=[],hits=[]
 let split=false
 const dt=1/75,{gravity=18,rain,night}=level(g.id)
 for(let i=0;i<580&&balls.length;i++){
  const t=i*dt
  if(i%3===0)frames.push(balls.map(b=>[b.x,b.y]))
  if(preview&&t>(night?.5:.97))break
  if(type===1&&!split&&balls[0].vy<=0){
   split=true
   for(const k of [-1,1])balls.push({...balls[0],vx:balls[0].vx+k*3.5,vy:k*1.7})
  }
  for(const b of [...balls]){
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy-=gravity*dt;b.vx+=g.wind*dt
   const wall=g.blocks.some(o=>Math.abs(o.x-b.x)<1.89&&Math.abs(o.y-b.y)<1.76)
   const ground=b.y<=hill(g,b.x)+.56
   if(!wall&&ground&&type===2&&!rain&&b.bounce<2&&b.vy<0){
    b.bounce++;b.vy*=-.61;b.vx*=.9;b.y=hill(g,b.x)+.58;continue
   }
   if(wall||ground||b.x<0||b.x>100){
    hits.push({x:b.x,y:b.y,at:frames.length,wall})
    balls.splice(balls.indexOf(b),1)
   }
  }
 }
 return {frames,hits}
}
export function play(g,i,d,now){
 if(g.phase!=='play'||i!==g.turn||now<g.ready||d.rev!==g.rev||d.match!==g.match)return false
 const {angle,power,type}=d,s=side(i)
 if(![angle,power,type].every(Number.isInteger)||angle<10||angle>75||power<25||power>100||
 type<0||type>3||!g.stock[s][type]||(g.ice[s]&&type!==0))return false
 const {frames,hits}=trace(g,d)
 const before=g.blocks,fallen=[],after=[]
 const removed=before.filter(b=>hits.some(h=>Math.hypot(b.x-h.x,b.y-h.y)<[4.7,3,4.2,3.45][type]))
 for(const b of before){
  if(removed.includes(b))continue
  const drop=removed.filter(o=>o.x===b.x&&o.y<b.y).length
  if(drop>=(level(g.id).glass?1:2)){fallen.push(b);continue}
  after.push({...b,y:b.y-drop*2.4})
 }
 g.blocks=after
 if(type)g.stock[s][type]--
 g.ice[s]=false
 if(type===3&&removed.some(o=>o.s!==s))g.ice[1-s]=true
 g.last={before,angle,power,type,wind:g.wind,turn:i,at:now,loss:before.length-after.length,
  shattered:[...removed,...fallen]}
 g.ready=now+Math.round(frames.length*22)+720
 g.until=g.ready+35000
 g.rev++
 const max=level(g.id).gale?7:4
 g.wind=((g.rev*31+g.height*11+g.wind+max)%(2*max+1))-max
 if(g.wind===g.last.wind)g.wind=g.wind===max?-max:g.wind+1
 for(let j=1;j<=g.n;j++){
  const k=(i+j)%g.n
  if(!g.gone.includes(k)&&side(k)!==s){g.turn=k;break}
 }
 const a=hp(g,0),b=hp(g,1)
 if(!a||!b||g.rev>=32){
  g.phase='end';g.winner=a===b?-1:a>b?0:1
 }
 return true
}
export function bot(g,skill=1){
 const s=side(g.turn),angle=[36,44,51][g.rev%3]
 let best=75,dist=Infinity
 for(let power=30;power<=100;power++){
  const {hits}=trace(g,{angle,power,type:0})
  const hit=hits[0]
  if(!hit)continue
  const score=Math.hypot(hit.x-(s?10:90),hit.y-5)
  if(score<dist){dist=score;best=power}
 }
 const error=[9,5,2][skill]
 const type=!g.ice[s]&&g.stock[s][3]&&g.rev%4===1?3:0
 return {angle,power:Math.min(100,best+Math.round((Math.random()*2-1)*error)),type,match:g.match,rev:g.rev}
}
