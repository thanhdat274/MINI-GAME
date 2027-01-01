// look: 1 thung lũng, 2 hoàng hôn, 3 đêm, 4 tuyết. lag: ghi chuyển chậm (mili giây). fog: chữ ga chỉ hiện khi tàu qua đèn.
// glass: một số tàu chở hàng dễ vỡ không chờ đèn đỏ quá 9 giây. express: có tàu tốc hành.
const levels=[
 {name:'Thung lũng thông',look:1,level:1,limit:95,goal:8},
 {name:'Đèo hoàng hôn',look:2,level:2,limit:100,goal:12},
 {name:'Thành phố đêm',look:3,level:3,limit:110,goal:17},
 {name:'Vô tận',look:1,level:0,limit:0,goal:0},
 {name:'Rừng mưa',look:1,level:1,limit:110,goal:10,rain:true,lag:500},
 {name:'Cảng sương mù',look:1,level:1.3,limit:110,goal:11,fog:true},
 {name:'Chuyến hàng dễ vỡ',look:2,level:1.5,limit:110,goal:12,glass:true},
 {name:'Đèo tuyết',look:4,level:1.6,limit:115,goal:12,snow:true,lag:800},
 {name:'Tàu tốc hành',look:2,level:1.8,limit:110,goal:13,express:true},
 {name:'Đêm mưa',look:3,level:2,limit:115,goal:14,rain:true,lag:500},
 {name:'Phố kính về đêm',look:3,level:2.2,limit:115,goal:15,glass:true},
 {name:'Sương sớm trên đèo',look:2,level:2.2,limit:115,goal:15,fog:true,express:true},
 {name:'Bão tuyết',look:4,level:2.3,limit:120,goal:16,snow:true,fog:true,lag:600},
 {name:'Giờ cao điểm',look:3,level:2.7,limit:125,goal:18,rain:true,glass:true,express:true,lag:400}]
export const stages=levels.map(l=>l.name)
export const stage=id=>levels[id-1]
export const patience=9000
export const notes=id=>{const l=stage(id);return [l.lag&&(l.snow?'❄ Tuyết':'🌧 Mưa')+' làm ghi chuyển chậm',l.fog&&'🌫 Chữ ga chỉ hiện khi tàu qua đèn',l.glass&&'🏺 Tàu dễ vỡ chỉ chờ được 9 giây',l.express&&'⚡ Có tàu tốc hành'].filter(Boolean).join(' · ')}
// Trong sương mù, tàu chưa qua đèn thì chưa biết ga đến.
export const known=(g,t)=>!stage(g.id).fog||t.x> -6.8
export const colors=['#e63742','#147ae2','#8e46cb','#b85800']
export function start(id,n,now,match=1){
 return {id,match,phase:'play',time:now,begin:now,next:now,limit:stage(id).limit,goal:stage(id).goal,
 score:0,lives:3,serial:0,trains:[],bits:[0,0,0,0,0],owners:[0,0,1,2,3].map(i=>i%n),seed:(now%2147483646)+1}
}
export function control(g,i,d){
 if(g.phase!=='play'||g.match!==d.match)return
 if(d.action==='leave'){
  g.owners=g.owners.map(x=>x===i?-1:x)
  return
 }
 const k=d.k
 if(Number.isInteger(k)&&k>=0&&k<5&&(g.owners[k]===i||g.owners[k]===-1)&&g.bits[k]===d.was){
  const {lag}=stage(g.id)
  if(lag&&k>1)(g.wait??={})[k]??=g.time+lag
  else g.bits[k]^=1
 }
}
function random(g){
 g.seed=g.seed*16807%2147483647
 return g.seed/2147483647
}
function fault(g,t,msg){
 t.out=true
 g.lives--
 g.notice=msg
 g.until=g.time+2300
}
export function advance(g,now){
 while(g.phase==='play'&&g.time+50<=now){
  g.time+=50
  const {level:hard,glass,express}=stage(g.id)
  const level=g.id===4?Math.min(5,1+g.score/7):hard
  for(const k in g.wait)if(g.wait[k]<=g.time){g.bits[k]^=1;delete g.wait[k]}
  if(g.time>=g.next){
   const lane=g.serial%2
   if(!g.trains.some(t=>t.lane===lane&&t.x< -7.5)){
    const kind=Math.floor(random(g)*3)
    g.trains.push({num:++g.serial,x:-10,lane,kind,speed:1.12+.17*level+.18*kind,target:Math.floor(random(g)*4)})
    const t=g.trains.at(-1)
    if(glass&&g.serial%3===0)t.glass=patience
    else if(express&&g.serial%4===2){t.express=true;t.speed*=1.45}
    g.next=g.time+(g.serial%3===1?Math.max(350,3600-level*1150):8500-level*1150)
   }
  }
  for(const t of g.trains){
   let x=t.x+t.speed*.05
   if(t.x<=-7&&g.bits[t.lane])x=Math.min(x,-7)
   if(t.x< -4)for(const a of g.trains)if(a.lane===t.lane&&a.x>t.x)x=Math.min(x,a.x-2)
   if(t.glass&&x-t.x<.001)t.glass-=50
   t.x=x
   if(x>=0)t.branch??=g.bits[2]
   if(x>=5)t.dest??=2*t.branch+g.bits[3+t.branch]
  }
  for(const t of g.trains){
   if(t.out)continue
   if(t.glass<=0){fault(g,t,'Hàng dễ vỡ chờ quá lâu!');continue}
   const other=g.trains.find(a=>a!==t&&!a.out&&a.x>=-4.5&&t.x>=-4.5&&Math.abs(t.x-a.x)<1.72&&(a.branch===t.branch||Math.min(t.x,a.x)<.6))
   if(other){other.out=true;fault(g,t,'Va chạm! Giữ một tàu ở đèn đỏ.')}
   else if(t.x>=10){
    if(t.dest===t.target){g.score++;t.out=true}
    else fault(g,t,'Sai ga! Tàu cần đến '+ 'ABCD'[t.target])
   }
  }
  g.trains=g.trains.filter(t=>!t.out)
  const won=g.goal&&g.score>=g.goal&&g.lives>0
  if(won||g.lives<=0||(g.limit&&g.time-g.begin>=g.limit*1000)){
   g.phase='end';g.stars=won?g.lives:0
  }
 }
}
