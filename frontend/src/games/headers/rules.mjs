import {cleanWeather} from '../../climate.mjs'
export const ground=370, radius=18
// Tên, ghi chú, độ bám của cầu thủ, độ nảy, giữ tốc độ khi chạm đất, trọng lực bóng, trọng lực người
export const pitches=[
 ['Sân cỏ','Chuẩn',18,.72,.974,950,1410],
 ['Sân băng','Trơn trượt',4.5,.72,.996,950,1410],
 ['Bãi biển','Bóng ít nảy',14,.4,.9,950,1410],
 ['Mặt trăng','Bay thật lâu',12,.84,.985,560,880]
]
// Tên, ghi chú, tốc độ chạy, lực nhảy, thời gian bóng bay khi sút, biểu tượng
export const heroes=[
 ['Đa năng','Cân bằng',264,584,1,''],
 ['Tia chớp','Chạy nhanh',318,556,1.06,'⚡'],
 ['Lò xo','Nhảy cao',250,668,1.04,'🦘'],
 ['Chân sắt','Sút căng',242,562,.76,'💥']
]
// Đối thủ, sân và mức máy ở từng vòng cúp
export const rounds=[['Tứ kết',1,1,0],['Bán kết',2,2,2],['Chung kết',3,3,3]]
// Gió đẩy bóng, mỗi khoảng 6 giây đổi hướng một lần nên hai bên chịu như nhau.
export const windOf=g=>g.weather===1?Math.sin((g.clock||0)*.52):0
// Độ bám, tốc độ chạy, độ nảy, giữ tốc độ khi chạm đất, sức cản: mưa thì trơn và bóng lướt, tuyết thì chậm.
const climates=[[1,1,1,0,0],[1,1,1,0,0],[.42,1,.78,.75,0],[.75,.84,.62,-.8,.42]]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function kickoff(g){
 g.ball={x:400,y:88,vx:g.score[0]===g.score[1]?0:g.last===0?64:-64,vy:0,angle:0}
 g.players=[190,610].map(x=>({x,y:ground,vx:0,vy:0,kick:0,cool:0,stride:0}))
 g.freeze=g.last==null?1.8:1.6
}
export function create(seconds=60,bot=0,pitch=0,picked=[0,0],shootout=false,weather=0){
 const g={weather:cleanWeather(weather),clock:0,shootout,pens:null,pitch:pitches[pitch]?pitch:0,heroes:[0,1].map(i=>heroes[picked[i]]?picked[i]:0),left:seconds,bot,score:[0,0],last:null,end:false,extra:false,winner:null,hits:0,think:0}
 kickoff(g)
 return g
}
function defend(g,dt){
 const p=g.players[1],b=g.ball
 g.think-=dt
 if(g.think<=0){
  g.think=[0,.29,.15,.06][g.bot]
  const defending=b.vx>100&&b.x>280
  const target=defending||b.vx< -80?Math.min(685,Math.max(495,b.x+150)):b.x+32
  g.ai={dir:Math.sign(target-p.x)*(Math.abs(target-p.x)>13?1:0),
   jump:(Math.abs(b.x-p.x)<130&&b.y<225&&b.y>70&&b.vy>-200||b.x>p.x+8&&b.y>265)&&Math.random()<g.bot*.32,
   kick:Math.abs(b.x-p.x)<100&&b.y>p.y-115}
 }
 return g.ai
}
function collide(b,x,y,r,vx=0,vy=0){
 const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy)
 if(d>=r+radius)return false
 const nx=d?dx/d:0,ny=d?dy/d:-1
 b.x=x+nx*(r+radius);b.y=y+ny*(r+radius)
 const speed=(b.vx-vx)*nx+(b.vy-vy)*ny
 if(speed>=0)return false
 b.vx-=1.78*speed*nx;b.vy-=1.78*speed*ny
 return true
}
function goal(g,i){
 g.score[i]++;g.last=i
 if(g.extra){g.end=true;g.winner=i}
 else kickoff(g)
}
// Luân lưu: mỗi lượt người sút và người bắt cùng chọn kín trái, giữa, phải (0, 1, 2). Trùng hướng là cản được.
// Mỗi bên 5 lượt, thắng sớm khi đối thủ hết cơ hội đuổi, sau đó sút tới khi hơn một bàn.
export const pickTime=6, showTime=2.2
export const shooter=s=>(s.shots[0].length+s.shots[1].length-Number(s.show>0))%2
export const made=(s,i)=>s.shots[i].filter(Boolean).length
function shootout(g,keys,dt){
 const s=g.pens
 for(const i of [0,1]){
  if(i&&g.bot)continue
  const k=keys[i]||{},pick=k.dir?k.dir+1:k.jump||k.kick?1:null
  // Phải nhả nút sau lượt trước thì lượt này mới tính.
  if(pick===null)s.ready[i]=true
  else if(s.ready[i]&&!s.show&&s.picks[i]===null){s.picks[i]=pick;s.ready[i]=false}
 }
 if(s.show){
  s.show=Math.max(0,s.show-dt)
  if(s.show)return
  const most=Math.max(5,...s.shots.map(v=>v.length))
  if(!s.hold)for(const i of [0,1])if(made(s,i)>made(s,1-i)+most-s.shots[1-i].length){g.end=true;g.winner=i;return}
  s.picks=[null,null];s.left=pickTime
  return
 }
 s.left=Math.max(0,s.left-dt)
 // hold: bản trên máy người chơi online chờ máy chủ công bố kết quả.
 if(s.hold||s.left&&(s.picks[0]===null||!g.bot&&s.picks[1]===null))return
 const a=shooter(s),any=()=>Math.floor(Math.random()*3)
 s.picks=s.picks.map((v,i)=>v??(i&&g.bot&&!a&&s.picks[0]!==null&&Math.random()<[0,0,.12,.3][g.bot]?s.picks[0]:any()))
 s.shots[a].push(s.picks[0]!==s.picks[1])
 s.show=showTime
}
// Bản gửi cho người chơi i: giấu hướng đối thủ đang chọn.
export function secret(g,i){
 if(!g?.pens)return g
 return {...g,pens:{...g.pens,hold:true,picks:g.pens.show?g.pens.picks:g.pens.picks.map((v,k)=>k===i?v:null)}}
}
function step(g,keys,dt){
 if(g.pens)return shootout(g,keys,dt)
 if(g.freeze>0){g.freeze=Math.max(0,g.freeze-dt);return}
 if(!g.extra){
  g.left=Math.max(0,g.left-dt)
  if(!g.left){
   if(g.score[0]!==g.score[1]){g.end=true;g.winner=g.score[0]>g.score[1]?0:1;return}
   g.last=null
   if(g.shootout)g.pens={shots:[[],[]],picks:[null,null],ready:[false,false],left:pickTime,show:0}
   else{g.extra=true;kickoff(g)}
   return
  }
 }
 const b=g.ball,[a,z]=g.players
 const [,,hold,spring,slide,fall,weight]=pitches[g.pitch]
 const [wet,slow,soft,skid,drag]=climates[g.weather]||climates[0]
 const grip=hold*wet,bounce=spring*soft,roll=skid<0?slide*(1+skid*.06):slide+(1-slide)*skid
 g.clock=(g.clock||0)+dt
 for(const [i,p] of g.players.entries()){
  const k=i&&g.bot?defend(g,dt):keys[i]||{},[,,run,leap]=heroes[g.heroes[i]]
  p.kick=Math.max(0,p.kick-dt);p.cool=Math.max(0,p.cool-dt)
  p.vx+=((k.dir||0)*(i&&g.bot?(165+g.bot*33)*run/264:run)*slow-p.vx)*dt*grip
  if(k.jump&&p.y===ground)p.vy=-leap
  p.vy+=weight*dt;p.y=Math.min(ground,p.y+p.vy*dt)
  if(p.y===ground)p.vy=0
  p.x=clamp(p.x+p.vx*dt,72,728);p.stride+=Math.abs(p.vx)*dt*.06
  if(k.kick&&!p.cool){p.kick=.22;p.cool=.43;p.struck=false}
 }
 if(z.x-a.x<84&&Math.abs(z.y-a.y)<95){
  const mid=clamp((a.x+z.x)/2,114,686)
  a.x=mid-42;z.x=mid+42
 }
 b.vx+=(windOf(g)*230-b.vx*drag)*dt
 b.vy+=fall*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=b.vx*dt/radius
 for(const [i,p] of g.players.entries()){
  const sign=i?-1:1
  const reach=(b.x-p.x)*sign
  if(p.kick>0&&!p.struck&&reach>=-15&&reach<105&&Math.abs(b.y-p.y+32)<53){
   const distance=i?b.x-35:765-b.x
   const flight=clamp(.46+distance/600,.5,1.35)*heroes[g.heroes[i]][4]
   b.vx=sign*distance/flight
   b.vy=(316-b.y)/flight-fall/2*flight
   if(i&&g.bot)b.vy+=(Math.random()-.5)*[0,280,145,55][g.bot]
   p.struck=true;g.hits++
  }
  if(collide(b,p.x,p.y-76,41,p.vx*.65,p.vy*.8)){
   if(b.y<p.y-94)b.vy=Math.min(-290,b.vy)
   g.hits++
  }
  if(collide(b,p.x,p.y-22,24,p.vx*.6,p.vy))g.hits++
 }
 for(const x of [55,745])collide(b,x,228,6)
 if(b.y>ground-radius){b.y=ground-radius;b.vy=-Math.abs(b.vy)*bounce;b.vx*=roll}
 if(b.y<radius){b.y=radius;b.vy=Math.abs(b.vy)*.82}
 if(b.y>=228+radius){
  if(b.x<55-radius)return goal(g,1)
  if(b.x>745+radius)return goal(g,0)
 }else{
  if(b.x<radius){b.x=radius;b.vx=Math.abs(b.vx)*.85}
  if(b.x>800-radius){b.x=800-radius;b.vx=-Math.abs(b.vx)*.85}
  if((b.x<55||b.x>745)&&b.y>228-radius){b.y=228-radius;b.vy=-Math.abs(b.vy)*.8;b.vx=(b.x<55?1:-1)*Math.max(160,Math.abs(b.vx))}
 }
 b.vx=clamp(b.vx,-960,960);b.vy=clamp(b.vy,-780,780)
}
export function advance(g,keys,seconds){
 while(seconds>0&&!g.end){
  const dt=Math.min(seconds,1/120)
  step(g,keys,dt);seconds-=dt
 }
}


