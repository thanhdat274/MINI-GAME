export const modes={
  classic:['Cổ điển','3 mạng · Tránh bom'],
  rush:['Siêu tốc','60 giây · Bom trừ 30 điểm'],
  zen:['Thư giãn','90 giây · Không bom'],
  bot:['Đấu máy','60 giây · Gửi bom sang sân máy'],
  duel:['Hai người','Chung màn hình cảm ứng, mỗi người nửa sân']
}
export const versus=mode=>mode==='bot'||mode==='duel'
// Hai sân cùng hạt giống nên hai bên nhận quả như nhau.
export function pair(mode,seed=Math.floor(Math.random()*2**32)){
  const two=[0,1].map(()=>{
    let n=seed>>>0
    return {...create(mode),gift:0,random:()=>(n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296}
  })
  two[0].rival=two[1];two[1].rival=two[0]
  return two
}
// Kết thúc một đường vuốt: từ 3 quả trở lên được thưởng, khi đấu còn ném một quả bom sang đối thủ.
export function strike(g,n){
  if(n<3||g.end)return 0
  const bonus=n*15*(g.double>0?2:1)
  g.score+=bonus
  if(g.rival)g.rival.gift=Math.min(3,g.rival.gift+1)
  return bonus
}
// Máy vuốt mỗi 0,5 giây một lần, nhắm quả đã bay cao và đôi khi trượt.
export function robot(g,emit,random=Math.random){
  if(g.end||g.time<(g.nextCut||0))return 0
  g.nextCut=g.time+.4+random()*.35
  const ripe=g.items.filter(f=>f.kind!=='bomb'&&!f.dead&&f.y<430)
  if(!ripe.length||random()<.14)return 0
  let n=0
  for(const f of ripe.slice(0,1+Math.floor(random()*3))){
    // Có bom ngay sát quả thì tránh.
    if(g.items.some(b=>b.kind==='bomb'&&!b.dead&&hit({x:f.x-6,y:f.y},{x:f.x+6,y:f.y},b)))continue
    n+=cut(g,{x:f.x-6,y:f.y},{x:f.x+6,y:f.y},emit)
  }
  strike(g,n)
  return n
}
export function create(mode){
  return {mode,score:0,lives:3,time:0,limit:{classic:0,rush:60,zen:90,bot:60,duel:60}[mode],next:.9,wave:0,items:[],combo:0,best:0,last:-1,slow:0,double:0}
}
export function hit(a,b,f){
  const dx=b.x-a.x,dy=b.y-a.y
  const len=dx*dx+dy*dy
  if(!len)return false
  const t=Math.max(0,Math.min(1,((f.x-a.x)*dx+(f.y-a.y)*dy)/len))
  return Math.hypot(a.x+t*dx-f.x,a.y+t*dy-f.y)<=f.r+2
}
export function cut(g,a,b,emit){
  let sliced=0
  for(const f of g.items){
    if(g.end||f.dead||!hit(a,b,f))continue
    f.dead=true
    if(f.kind==='bomb'){
      g.combo=0
      if(g.mode==='classic')g.end='Chạm phải bom!'
      else g.score=Math.max(0,g.score-30)
      emit(f,'bomb',g.mode==='classic'?'BÙM!':'−30')
      break
    }
    sliced++
    g.combo=g.time-g.last<=.34?g.combo+1:1
    g.last=g.time
    g.best=Math.max(g.best,g.combo)
    if(f.kind==='ice'){
      g.slow=4
      const gain=20*(g.double>0?2:1)
      g.score+=gain
      emit(f,'slice','❄️ CHẬM +'+gain,Math.atan2(b.y-a.y,b.x-a.x))
      continue
    }
    if(f.kind==='double'){
      g.double=5
      const gain=20
      g.score+=gain
      emit(f,'slice','×2 ĐIỂM +'+gain,Math.atan2(b.y-a.y,b.x-a.x))
      continue
    }
    const mult=g.double>0?2:1
    const gain=((f.kind==='gold'?50:10)+5*Math.min(8,g.combo-1))*mult
    g.score+=gain
    emit(f,'slice',(g.combo>1?'×'+g.combo+'  ':'')+'+'+gain,Math.atan2(b.y-a.y,b.x-a.x))
  }
  return sliced
}
function launch(g,w){
  const random=g.random||Math.random
  const level=Math.min(1,g.time/60)
  const bomb=g.mode!=='zen'&&g.wave>1&&random()<.3+.22*level
  const count=Math.min(g.wave<2?g.wave+1:9,Math.floor(w/84)||1,2+Math.floor(random()*(2+level*2))+(g.mode==='rush'?1:0))
  const danger=bomb&&count>1?Math.floor(random()*count):-1
  const range=Math.min(w-100,(count-1)*138)
  const left=50+random()*(w-range-100)
  for(let i=0;i<count;i++){
    const roll=random()
    const kind=i===danger?'bomb':roll<.06?'gold':roll<.11?'ice':roll<.16?'double':Math.floor(random()*5)
    const x=left+range*i/Math.max(1,count-1)
    const r=kind==='bomb'?33:kind===0?42:36
    const gravity=940+level*240
    const y=600+r+random()*48
    const vy=-Math.sqrt(2*gravity*(y-105-random()*160))
    const target=x*.72+w*.14
    g.items.push({kind,r,x,y,vy,vx:(target-x)*gravity/-vy,gravity,angle:random()-.5,spin:(random()-.5)*4})
  }
  g.wave++
  g.next=g.time+(g.mode==='rush'?1.15:1.58)-level*.45
}
export function step(g,w,dt,emit){
  if(g.end)return
  g.time+=dt
  if(g.slow>0)g.slow=Math.max(0,g.slow-dt)
  if(g.double>0)g.double=Math.max(0,g.double-dt)
  const pdt=g.slow>0?dt*.48:dt
  if(g.limit&&g.time>=g.limit){g.end='Hết giờ!';return}
  if(g.time>=g.next)launch(g,w)
  if(g.gift>0&&g.time>=(g.gifted||0)){
    g.gift--;g.gifted=g.time+.7
    g.items.push({kind:'bomb',r:33,x:w*(.2+.6*Math.random()),y:633,vx:0,vy:-Math.sqrt(2*980*430),gravity:980,angle:0,spin:2,sent:true})
  }
  for(const f of g.items){
    if(f.dead)continue
    f.vy+=f.gravity*pdt
    f.x+=f.vx*pdt
    f.y+=f.vy*pdt
    f.angle+=pdt*f.spin
    if(f.vy>0&&f.y>600+f.r){
      f.dead=true
      if(g.mode==='classic'&&f.kind!=='bomb'){
        emit({...f,y:565},'miss','−1 ♥')
        if(--g.lives===0){g.end='Hết mạng!';break}
      }
    }
  }
  g.items=g.items.filter(f=>!f.dead)
}
