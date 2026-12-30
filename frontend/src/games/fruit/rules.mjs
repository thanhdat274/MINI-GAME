export const modes={
  classic:['Cổ điển','3 mạng · Tránh bom'],
  rush:['Siêu tốc','60 giây · Bom trừ 30 điểm'],
  zen:['Thư giãn','90 giây · Không bom']
}
export function create(mode){
  return {mode,score:0,lives:3,time:0,limit:{classic:0,rush:60,zen:90}[mode],next:0,wave:0,items:[],combo:0,best:0,last:-1}
}
export function hit(a,b,f){
  const dx=b.x-a.x,dy=b.y-a.y
  const len=dx*dx+dy*dy
  if(!len)return false
  const t=Math.max(0,Math.min(1,((f.x-a.x)*dx+(f.y-a.y)*dy)/len))
  return Math.hypot(a.x+t*dx-f.x,a.y+t*dy-f.y)<=f.r+2
}
export function cut(g,a,b,emit){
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
    g.combo=g.time-g.last<=.34?g.combo+1:1
    g.last=g.time
    g.best=Math.max(g.best,g.combo)
    const gain=(f.kind==='gold'?50:10)+5*Math.min(8,g.combo-1)
    g.score+=gain
    emit(f,'slice',(g.combo>1?'×'+g.combo+'  ':'')+'+'+gain,Math.atan2(b.y-a.y,b.x-a.x))
  }
}
function launch(g,w){
  const level=Math.min(1,g.time/60)
  const bomb=g.mode!=='zen'&&g.wave>1&&Math.random()<.3+.22*level
  const count=Math.min(Math.floor(w/84)||1,2+Math.floor(Math.random()*(2+level*2))+(g.mode==='rush'?1:0))
  const danger=bomb&&count>1?Math.floor(Math.random()*count):-1
  const range=Math.min(w-100,(count-1)*138)
  const left=50+Math.random()*(w-range-100)
  for(let i=0;i<count;i++){
    const kind=i===danger?'bomb':Math.random()<.085?'gold':Math.floor(Math.random()*5)
    const x=left+range*i/Math.max(1,count-1)
    const r=kind==='bomb'?33:kind===0?42:36
    const gravity=940+level*240
    const y=600+r+Math.random()*48
    const vy=-Math.sqrt(2*gravity*(y-105-Math.random()*160))
    const target=x*.72+w*.14
    g.items.push({kind,r,x,y,vy,vx:(target-x)*gravity/-vy,gravity,angle:Math.random()-.5,spin:(Math.random()-.5)*4})
  }
  g.wave++
  g.next=g.time+(g.mode==='rush'?1.15:1.58)-level*.45
}
export function step(g,w,dt,emit){
  if(g.end)return
  g.time+=dt
  if(g.limit&&g.time>=g.limit){g.end='Hết giờ!';return}
  if(g.time>=g.next)launch(g,w)
  for(const f of g.items){
    if(f.dead)continue
    f.vy+=f.gravity*dt
    f.x+=f.vx*dt
    f.y+=f.vy*dt
    f.angle+=dt*f.spin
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
