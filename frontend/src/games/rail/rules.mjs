export const stages=['Thung lũng thông','Đèo hoàng hôn','Thành phố đêm','Vô tận']
export const colors=['#e63742','#147ae2','#8e46cb','#ef8409']
export function start(id,n,now,match=1){
 return {id,match,phase:'play',time:now,begin:now,next:now,limit:[0,95,100,110,0][id],goal:[0,8,12,17,0][id],
 score:0,lives:3,serial:0,trains:[],bits:[0,0,0,0,0],owners:[0,0,1,2,3].map(i=>i%n),seed:(now%2147483646)+1}
}
export function control(g,i,d){
 if(g.phase!=='play'||g.match!==d.match)return
 if(d.action==='leave'){
  g.owners=g.owners.map(x=>x===i?-1:x)
  return
 }
 const k=d.k
 if(Number.isInteger(k)&&k>=0&&k<5&&(g.owners[k]===i||g.owners[k]===-1)&&g.bits[k]===d.was)g.bits[k]^=1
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
  const level=g.id===4?Math.min(5,1+g.score/7):g.id
  if(g.time>=g.next){
   const lane=g.serial%2
   if(!g.trains.some(t=>t.lane===lane&&t.x< -7.5)){
    const kind=Math.floor(random(g)*3)
    g.trains.push({num:++g.serial,x:-10,lane,kind,speed:1.12+.17*level+.18*kind,target:Math.floor(random(g)*4)})
    g.next=g.time+(g.serial%3===1?Math.max(350,3600-level*1150):8500-level*1150)
   }
  }
  for(const t of g.trains){
   let x=t.x+t.speed*.05
   if(t.x<=-7&&g.bits[t.lane])x=Math.min(x,-7)
   if(t.x< -4)for(const a of g.trains)if(a.lane===t.lane&&a.x>t.x)x=Math.min(x,a.x-2)
   t.x=x
   if(x>=0)t.branch??=g.bits[2]
   if(x>=5)t.dest??=2*t.branch+g.bits[3+t.branch]
  }
  for(const t of g.trains){
   if(t.out)continue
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
