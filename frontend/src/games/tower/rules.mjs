import {weekOf,ruleOf} from '../../weekly.mjs'
export const maps=[
 {name:'Thung lũng xanh',ground:'#84c979',shade:'#539d65',road:'#ffe0a3',route:[[0,118],[175,118],[175,345],[360,345],[360,91],[590,91],[590,305],[800,305]],pads:[[76,215],[125,43],[255,165],[95,320],[256,415],[277,268],[436,214],[463,358],[468,39],[527,163],[665,161],[696,387]]},
 {name:'Sa mạc cổ',ground:'#e8aa60',shade:'#c57c48',road:'#ffe4a2',route:[[0,354],[129,354],[129,96],[315,96],[315,268],[497,268],[497,366],[677,366],[677,101],[800,101]],pads:[[50,238],[211,300],[203,163],[302,384],[383,75],[412,194],[553,113],[580,282],[586,420],[755,318],[754,202],[626,39]]},
 {name:'Đèo băng giá',ground:'#98d7df',shade:'#559cbc',road:'#e2f8ff',route:[[0,82],[244,82],[244,228],[104,228],[104,373],[418,373],[418,91],[607,91],[607,257],[800,257]],pads:[[56,163],[174,155],[318,136],[181,297],[332,297],[495,308],[507,168],[617,363],[697,164],[701,46],[710,359],[48,300]]},
 {name:'Ngã ba sông',ground:'#8fcf8a',shade:'#4f9a72',road:'#f3d9a4',routes:[
  [[0,85],[190,85],[190,230],[440,230],[440,90],[620,90],[620,330],[800,330]],
  [[0,385],[190,385],[190,230],[440,230],[440,90],[620,90],[620,330],[800,330]]],
  pads:[[90,145],[90,325],[260,160],[260,300],[130,230],[350,165],[350,300],[510,160],[530,240],[555,310],[690,170],[695,265]]},
 {name:'Đảo núi lửa',ground:'#8a5a5c',shade:'#5c3540',road:'#f0b98a',routes:[
  [[0,70],[290,70],[290,180],[540,180],[540,70],[700,70],[700,235],[800,235]],
  [[0,400],[290,400],[290,290],[540,290],[540,400],[700,400],[700,235],[800,235]]],
  pads:[[120,135],[120,335],[225,160],[225,310],[370,235],[455,235],[415,110],[415,360],[620,150],[620,320],[620,235],[540,235]]},
 {name:'Đầm lầy sương mù',ground:'#7d9b76',shade:'#4d6b58',road:'#d9cfa0',route:[[0,230],[120,230],[120,80],[320,80],[320,380],[520,380],[520,80],[700,80],[700,230],[800,230]],pads:[[40,80],[760,310],[280,420],[450,50],[740,40],[250,180],[60,310],[560,420],[580,210],[420,300],[390,170],[760,170]]},
 {name:'Thành cổ trên mây',ground:'#b9c7e8',shade:'#7f8fc0',road:'#fff0cf',route:[[0,400],[150,400],[150,250],[650,250],[650,110],[250,110],[250,0]],pads:[[40,320],[730,110],[330,40],[480,330],[260,310],[690,310],[540,40],[180,140],[430,170],[590,190],[300,180],[210,420]]}
]
const lanes=id=>maps[id].routes||[maps[id].route]
export const routes=lanes
export const levels=[['Thường',1],['Khó',1.3],['Ác mộng',1.65]]
export const types=[
 ['Cung',60,157,17,.42,'#ffbb43','Bắn nhanh, ưu tiên quái đi đầu'],
 ['Pháo',110,146,46,1.42,'#ff7251','Nổ lan trong bán kính 70'],
 ['Băng',85,138,12,.84,'#52dffd','Làm chậm cả nhóm trong 2 giây'],
 ['Sét',130,151,26,.86,'#c692ff','Đánh lan tối đa 3 mục tiêu'],
 ['Phép',100,184,49,1.05,'#ff82bc','Xuyên giáp, mạnh khi đấu boss']
]
export const enemies=['Lính','Sói','Giáp sắt','Boss','Dơi','Thầy thuốc','Slime','Slime con','Chúa sói','Rồng lửa']
export const bosses=[3,8,9]
export const isBoss=kind=>bosses.includes(kind)
export const targetModes=[['first','Đầu'],['strong','Máu nhiều'],['weak','Máu ít'],['near','Gần nhất']]
// Hai hướng tiến hóa khi tháp đã đạt cấp 3: [tên, hệ số sát thương, mô tả].
export const branches=[
 [['Liên nỏ',1.1,'Bắn nhanh gấp đôi'],['Xạ thủ',2,'Tầm xa thêm 60']],
 [['Bom chùm',1.35,'Nổ rộng bán kính 115'],['Đại pháo',2,'Sát thương gấp đôi']],
 [['Bão tuyết',1.6,'Làm chậm rộng, kéo dài 3,5 giây'],['Băng giá',1.4,'Đóng băng mục tiêu 0,5 giây']],
 [['Giông tố',1.2,'Đánh lan 6 mục tiêu'],['Cao áp',2,'Sát thương gấp đôi']],
 [['Nguyền rủa',1.2,'Mục tiêu nhận thêm 40% sát thương'],['Tử quang',2,'Sát thương gấp đôi']]
]
export const waves=12
// Luật của thử thách tuần: [biểu tượng, tên, mô tả, thay đổi].
export const weeklyRules=[
 ['💨','Bão tốc độ','Quái chạy nhanh hơn 25%, mỗi con cho thêm 2 vàng',{speed:1.25,bonus:2}],
 ['🐜','Bầy đàn','Quái đông gấp rưỡi nhưng ít máu hơn',{count:1.5,hp:.68}],
 ['🪙','Ngân khố cạn','Bắt đầu với 180 vàng, qua mỗi đợt được thêm 70',{start:180,pay:70}],
 ['👹','Trùm nối trùm','Cứ hai đợt lại có một trùm, máu trùm còn 60%',{every:2,boss:.6}],
 ['🚫','Cấm pháo và sét','Chỉ xây được Cung, Băng và Phép',{ban:[1,3]}]
]
// Ván của một tuần: ai mở cũng cùng bản đồ và cùng luật.
export const weekGame=(week=weekOf())=>({map:week%5,rule:ruleOf(weeklyRules,week),week})
export const twist=g=>weeklyRules[g?.rule]?.[3]||{}
export const allowed=(g,kind)=>!twist(g).ban?.includes(kind)
const crowd=(g,w)=>Math.round((7+w)*(twist(g).count||1))
export const price=t=>Math.round(types[t.kind][1]*[0,1.25,1.8,2.6][t.level])
export const range=t=>types[t.kind][2]+(Math.min(3,t.level)-1)*17+(t.kind===0&&t.branch===1?60:0)
export const damage=t=>Math.round(types[t.kind][3]*[0,1,1.95,3.55,3.55][t.level]*(t.level>3?branches[t.kind][t.branch][1]:1))
export const resale=t=>Math.floor(t.paid*.7)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// Quái bay đi thẳng từ cổng vào tới thành, không theo đường.
export function position(id,d,lane=0,fly=false){
 const full=lanes(id)[lane],path=fly?[full[0],full.at(-1)]:full
 for(let j=1;j<path.length;j++){
  const [x,y]=path[j-1],[u,v]=path[j],len=Math.hypot(u-x,v-y)
  if(d<len)return {x:x+(u-x)*d/len,y:y+(v-y)*d/len}
  d-=len
 }
 return null
}
export function create(map=0,{hard=0,endless=false,rule,week}={}){
 return {...(weeklyRules[rule]?{rule,week}:{}),map,hard,endless,gold:weeklyRules[rule]?.[3].start||240,hp:20,wave:0,kills:0,phase:'build',towers:maps[map].pads.map(()=>null),mobs:[],fx:[],time:0,serial:0,ice:0,fire:0,remaining:0}
}
function hurt(g,e,n){
 if(e.hp<=0)return
 e.hp-=n*(e.curse>0?1.4:1)
 if(e.hp<=0){
  g.kills++;g.gold+=[7,8,12,75,9,12,9,3,75,75][e.kind]+(twist(g).bonus||0)
  if(e.kind===6)for(const j of [0,1])mob(g,7,e.max*.3,Math.max(0,e.d-j*22),e.lane)
  g.fx.push({kind:5,x:e.x,y:e.y,life:.32})
 }
}
export function act(g,cmd){
 if(!['build','fight'].includes(g.phase))return 'Trận đã kết thúc.'
 const {op,i,kind}=cmd
 if(op==='wave'){
  if(g.phase!=='build'||cmd.wave!==g.wave)return 'Đợt mới đã bắt đầu.'
  g.phase='fight';g.wave++;g.remaining=crowd(g,g.wave);g.delay=0
  return ''
 }
 if(op==='ice'||op==='fire'){
  if(g.phase!=='fight'||g[op]>0||!g.mobs.some(e=>e.hp>0))return 'Chưa thể dùng kỹ năng.'
  g[op]=op==='fire'?32:24
  for(const e of g.mobs.slice()){
   if(op==='ice')e.freeze=3
   else hurt(g,e,65+g.wave*8)
  }
  g.mobs=g.mobs.filter(e=>e.hp>0)
  return ''
 }
 if(!Number.isInteger(i)||!maps[g.map].pads[i])return 'Ô không hợp lệ.'
 const t=g.towers[i]
 if(op==='build'){
  if(t||!Number.isInteger(kind)||!types[kind])return 'Ô đã có tháp hoặc loại tháp không hợp lệ.'
  if(!allowed(g,kind))return 'Tuần này không được xây tháp này.'
  const paid=types[kind][1]
  if(g.gold<paid)return 'Chưa đủ vàng.'
  const [x,y]=maps[g.map].pads[i]
  g.gold-=paid;g.towers[i]={kind,x,y,id:++g.serial,level:1,cool:0,paid,angle:0}
 }else{
  if(!t||t.id!==cmd.id||t.level!==cmd.level)return 'Tháp vừa thay đổi. Hãy chọn lại.'
  if(op==='sell'){g.gold+=resale(t);g.towers[i]=null}
  else if(op==='upgrade'){
   const cost=price(t)
   if(t.level>=4||g.gold<cost)return 'Không thể nâng cấp.'
   if(t.level===3){
    if(cmd.branch!==0&&cmd.branch!==1)return 'Hãy chọn một hướng tiến hóa.'
    t.branch=cmd.branch
   }
   t.paid+=cost;g.gold-=cost;t.level++
  }else if(op==='target'){
   if(!['first','strong','weak','near'].includes(cmd.target))return 'Chế độ ngắm không hợp lệ.'
   t.target=cmd.target
  }else return 'Lệnh không hợp lệ.'
 }
 return ''
}
function kindOf(w,n,g){
 const every=twist(g).every||4
 if(w%every===0&&n===4)return bosses[(w/every-1)%3]
 if(w>=5&&n%7===2)return 4
 if(w>=6&&n%9===5)return 5
 if(w>=7&&n%8===1)return 6
 return w>=3&&n%4===0?2:w>=2&&n%3===0?1:0
}
export const preview=(w,g)=>[...new Set(Array.from({length:crowd(g,w)},(_,i)=>kindOf(w,i+1,g)))].sort()
function mob(g,kind,hp,d,lane){
 g.mobs.push({id:++g.serial,kind,hp,max:hp,d,lane,...position(g.map,d,lane,kind===4),slow:0,freeze:0,curse:0,speed:([58,100,44,40,74,50,46,82,46,38][kind]+2*Math.min(20,g.wave))*(twist(g).speed||1),...(kind>7?{act:5}:{})})
}
function spawn(g){
 const n=g.remaining--,w=g.wave,kind=kindOf(w,n,g),t=twist(g)
 const hp=Math.round((43+9*w+2.35*w*w)*[1,.7,1.85,8,.75,1.1,1.5,1,6.6,7.4][kind]*(t.hp||1)*(isBoss(kind)?t.boss||1:1)*[1,1.13,1.26,1.15,1.2,1.18,1.02][g.map]*levels[g.hard||0][1]*1.07**Math.max(0,w-waves))
 mob(g,kind,hp,0,n%lanes(g.map).length)
 g.delay=Math.max(.3,1-.045*w)
}
function attack(g,t){
 const mode=t.target||'first'
 let target=null,bestScore=-Infinity
 for(const e of g.mobs){
  if(e.hp<=0||(e.kind===4&&t.kind===1))continue
  const dist=distance(t,e)
  if(dist>range(t))continue
  const score=mode==='strong'?e.hp:mode==='weak'?-e.hp:mode==='near'?-dist:e.d
  if(score>bestScore){bestScore=score;target=e}
 }
 if(!target)return
 const k=t.kind
 t.angle=Math.atan2(target.y-t.y,target.x-t.x)
 const grown=t.level>3?t.branch:-1
 t.cool=types[k][4]*(k===0&&grown===0?.5:1)
 let from=t
 const hits=[target]
 if(k===1||k===2){
  for(const e of g.mobs)if(e!==target&&(k!==1||e.kind!==4)&&distance(e,target)<(k===1?grown===0?115:70:grown===0?100:58))hits.push(e)
 }
 if(k===3){
  while(hits.length<(grown===0?6:3)){
   const near=g.mobs.find(e=>e.hp>0&&!hits.includes(e)&&distance(e,hits.at(-1))<115)
   if(!near)break
   hits.push(near)
  }
 }
 for(const e of hits){
  if(e===target||k===3)g.fx.push({kind:k,x:from.x,y:from.y,u:e.x,v:e.y,life:.23})
  if(k===2)e.slow=grown===0?3.5:2
  if(k===2&&grown===1&&e===target)e.freeze=Math.max(e.freeze,isBoss(e.kind)?.2:.5)
  if(k===4&&grown===0)e.curse=3
  hurt(g,e,damage(t)*(e.kind===2&&k!==4?.56:isBoss(e.kind)&&k===4?1.6:1))
  from=e
 }
}
function step(g,dt){
 g.time+=dt;g.delay-=dt
 for(const k of ['fire','ice'])g[k]=Math.max(0,g[k]-dt)
 if(g.remaining&&g.delay<=0)spawn(g)
 g.fx=g.fx.filter(f=>(f.life-=dt)>0)
 for(const t of g.towers){
  if(!t)continue
  if(t.stun>0){t.stun-=dt;continue}
  if((t.cool-=dt)<=0)attack(g,t)
 }
 for(const e of g.mobs.slice()){
  if(e.hp<=0)continue
  e.freeze-=dt;e.slow-=dt;e.curse-=dt
  if(e.kind===5&&e.freeze<=0)for(const o of g.mobs)if(o!==e&&o.hp>0&&distance(o,e)<95)o.hp=Math.min(o.max,o.hp+o.max*(isBoss(o.kind)?.01:.05)*dt)
  if(e.kind>7&&e.freeze<=0&&(e.act-=dt)<=0){
   e.act=e.kind===8?6:5
   // Chúa sói gọi bầy, Rồng lửa phun lửa làm tháp gần nhất tê liệt.
   if(e.kind===8)for(const j of [1,2])mob(g,1,e.max*.07,Math.max(0,e.d-j*24),e.lane)
   else{
    const t=g.towers.filter(Boolean).filter(t=>distance(t,e)<190).sort((a,b)=>distance(a,e)-distance(b,e))[0]
    if(t){t.stun=2.5;g.fx.push({kind:1,x:e.x,y:e.y,u:t.x,v:t.y,life:.4})}
   }
  }
  e.d+=dt*e.speed*(e.freeze>0?0:e.slow>0?.48:1)
  const point=position(g.map,e.d,e.lane,e.kind===4)
  if(point)Object.assign(e,point)
  else{e.hp=0;g.hp=Math.max(0,g.hp-[1,1,2,6,1,1,2,1,6,6][e.kind])}
 }
 g.mobs=g.mobs.filter(e=>e.hp>0)
 if(!g.hp)g.phase='loss'
 else if(!g.remaining&&!g.mobs.length){
  g.gold+=twist(g).pay||45;g.fx=[]
  g.phase=g.wave===waves&&!g.endless?'win':'build'
 }
}
export function advance(g,seconds){
 while(seconds>0&&g.phase==='fight'){
  const dt=Math.min(seconds,.04)
  step(g,dt);seconds-=dt
 }
}

export const won=g=>g.phase==='win'||!!g.endless&&g.wave>waves
