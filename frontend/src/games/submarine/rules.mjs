export const stages=['Rạn san hô','Hang đá','Biển băng','Vực thẳm']
export const colors=['#ff5745','#58a5ff','#8ae857','#ffd23b','#be7aff','#12dec9','#ff88c4','#fff5cc']
export const stations=['Động cơ','Điện','Sonar','Bánh lái','Vá tàu','Bơm','Oxy','Tăng tốc']
export const icons=['⚙️','⚡','📡','⚓','🔧','💧','🫧','🚀']
export const hazards=['Rạn đá','Vòm đá','Băng trôi','Mực khổng lồ']
export const locationOf=k=>({x:(k%4-1.5)*3,z:k<4?-1.85:1.85})
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const clamp=v=>Math.min(100,Math.max(0,v))
function roll(g){
 g.seed=(g.seed*16807)%2147483647
 return g.seed/2147483647
}
export function start(id,n,now,match=1,seed=1+Math.floor(Math.random()*2147483645)){
 const people=Array.from({length:Math.max(3,n)},(_,i)=>({x:(i%4-1.5)*1.5,z:i<4?-.4:.4,bot:i>=n,target:-1,work:-1,turn:0}))
 return {id,match,seed,people,phase:'play',time:now,begin:now,until:now+120000,stars:0,
  distance:0,goal:630+id*70,water:16,air:90,faults:[0,0,0,0,48,0,0,0],
  hits:0,fixed:0,nextFault:now+6000,nextHazard:now+10000,hazard:null,notice:'',noteUntil:0}
}
export function control(g,i,d){
 const p=g.people[i]
 if(!p||p.bot||g.phase!=='play'||d.match!==g.match)return
 if(d.action==='leave'){p.bot=true;p.target=-1;p.turn=0;return}
 if(d.action==='turn'&&g.hazard&&d.event===g.hazard.at&&Math.abs(d.dir)===1&&typeof d.dir==='number'){
  p.target=3;p.turn=d.dir
 }else if(d.action==='station'&&Number.isInteger(d.k)&&d.k>=0&&d.k<8){
  p.target=d.k;p.turn=0
 }
}
function notice(g,text){g.notice=text;g.noteUntil=g.time+2200}
function assign(g){
 const taken=new Set(g.people.filter(p=>!p.bot).map(p=>p.target))
 const tasks=[g.water>48?5:-1,g.air<45?6:-1,4,1,0,2,5,6]
 for(const p of g.people){
  if(!p.bot)continue
  const k=tasks.find(k=>k>=0&&!taken.has(k)&&(g.faults[k]>0||k===5&&g.water>5||k===6&&g.air<85))
  p.target=k??-1
  taken.add(k)
 }
}
function step(g,dt){
 const t=g.time,f=g.faults
 if(t>=g.nextFault){
  const pool=[0,1,2,4,4,5,6]
  const k=pool[Math.floor(roll(g)*pool.length)]
  f[k]=clamp(f[k]+49+g.id*8)
  g.nextFault=t+(11000-g.id*1350)*3/Math.max(3,g.people.length)
 }
 if(!g.hazard&&t>=g.nextHazard){
  // Dùng lịch chung làm mã vật cản, không phụ thuộc thời điểm vẽ khung hình.
  g.hazard={at:g.nextHazard+10000,safe:roll(g)<.5?-1:1,dir:0}
 }
 assign(g)
 const staff=Array(8).fill(0)
 for(const p of g.people){
  const k=p.target
  p.work=-1
  if(k<0)continue
  const q=locationOf(k),dist=gap(p,q)
  const u=Math.min(1,(p.bot?2.35:4.65)*dt/Math.max(.001,dist))
  p.x+=(q.x-p.x)*u;p.z+=(q.z-p.z)*u
  if(dist>.24)continue
  p.work=k
  staff[k]+=p.bot?.64:1
  if(k===3&&p.turn&&g.hazard){
   if(g.hazard.dir!==p.turn)g.turnAt=t
   g.hazard.dir=p.turn;p.turn=0
  }
 }
 for(let k=0;k<f.length;k++){
  if(!f[k]||!staff[k])continue
  f[k]=Math.max(0,f[k]-dt*27*staff[k])
  if(!f[k])g.fixed++
 }
 if(g.hazard&&t>=g.hazard.at){
  if(g.hazard.dir===g.hazard.safe)notice(g,'✓ Đã tránh vật cản')
  else{
   g.hits++;g.water+=22;g.air-=12;f[4]=100;f[0]=75
   notice(g,'Va chạm! Vá tàu và bơm nước')
  }
  g.nextHazard=g.hazard.at+9700-g.id*1050;g.hazard=null
  for(const p of g.people)p.turn=0
 }
 const power=f[1]?.4:1
 g.water=clamp(g.water+dt*((f[4]?4.1:0)-(f[5]?0:staff[5]*8*power)))
 g.air=clamp(g.air+dt*((f[6]?0:staff[6]*6*power)-.86-g.water*.012-(f[6]?1.7:0)))
 g.distance=Math.min(g.goal,g.distance+dt*(f[0]?1.6:10+Math.min(2,staff[7])*3.6)*power)
 if(g.water>=100||g.air<=0||g.distance>=g.goal||t>=g.until){
  g.phase='end'
  if(g.water>=100)g.reason='Tàu đã ngập nước'
  else if(g.air<=0)g.reason='Đã hết oxy'
  else if(g.distance<g.goal)g.reason='Hết giờ cứu hộ'
  else{g.reason='Đã cập trạm cứu hộ!';g.stars=1+Number(!g.hits)+Number(g.until-t>=20000)}
 }
}
export function advance(g,now){
 while(g.phase==='play'&&g.time<now){
  const ms=Math.min(50,now-g.time,g.until-g.time)
  g.time+=ms;step(g,ms/1000)
 }
}
