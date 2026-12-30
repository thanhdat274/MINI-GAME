export const items={wood:'🪵 Gỗ',stone:'🪨 Đá',fruit:'🥭 Xoài',seed:'🌱 Hạt',water:'💧 Nước',raw:'🍖 Thịt sống',meal:'🍗 Thịt nướng',corn:'🌽 Ngô',gem:'💎 Pha lê'}
export const recipes={
 axe:['🪓 Rìu',{wood:3,stone:2},'Chặt được gấp đôi gỗ.'],
 pick:['⛏️ Cuốc',{wood:2,stone:3},'Khai thác gấp đôi đá và pha lê.'],
 spear:['🔱 Giáo',{wood:4,stone:2},'Sát thương 3 ở cự ly gần.'],
 bow:['🏹 Cung',{wood:7,stone:3},'Bắn thú trong bán kính 5 ô, sát thương 2.'],
 fire:['🔥 Lửa trại',{wood:3,stone:2},'Nướng thịt và xua thú trong 2 ô. Lửa tắt sau 3 phút.',true],
 house:['🏡 Nhà gỗ',{wood:10,stone:6},'Mở kho chung, trú mưa, hồi máu và hồi sinh ở nhà gần nhất.',true],
 field:['🌱 Luống ngô',{wood:2,seed:1,water:1},'Cho 3 bắp sau 60 giây. Dùng hạt và nước để trồng lại.',true],
 well:['🪣 Giếng',{wood:4,stone:8},'Tiếp nước như suối.',true],
 beacon:['🗼 Tháp tín hiệu',{wood:18,stone:16,gem:6},'Hoàn thành nhiệm vụ cứu hộ chung. Vẫn có thể ở lại đảo.',true]
}
export const names={tree:'🌴 Chặt cây',rock:'🪨 Đập đá',bush:'🥭 Hái xoài',spring:'💧 Lấy nước',well:'💧 Lấy nước',crystal:'💎 Đào pha lê',boar:'🐗 Săn heo rừng',wolf:'🐺 Săn sói',house:'🏡 Nghỉ ngơi',fire:'🔥 Thêm củi',field:'🌽 Thu hoạch',beacon:'🗼 Đã phát tín hiệu'}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const land=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&Math.hypot(x,y)<=15.6
export const night=t=>t%240>=155
export const weather=t=>['☀️ Nắng','🌧️ Mưa','⛅ Mát','☀️ Nắng gắt','⛅ Mát'][Math.floor(t/60)%5]
export const active=(o,t)=>!o.until||o.until<=t
export function world(now,seed){
 let n=seed
 function random(){n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
 const nodes=[]
 function add(kind,x,y){nodes.push({kind,x,y})}
 add('tree',-2,0);add('rock',2,0);add('spring',0,-2);add('bush',0,2)
 for(let y=-15;y<=15;y++)for(let x=-15;x<=15;x++){
  const r=Math.hypot(x,y)
  if(r<3||!land(x,y)||random()>.21)continue
  const k=random()
  add(k<.4?'tree':k<.7?'rock':k<.9?'bush':r>9?'crystal':'spring',x,y)
 }
 for(const [x,y] of [[13,0],[-13,0],[0,13],[0,-13]]){
  const o=nodes.find(o=>o.x===x&&o.y===y)
  if(o)o.kind='crystal'
  else add('crystal',x,y)
 }
 const mobs=Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5,x=Math.round(Math.cos(a)*10),y=Math.round(Math.sin(a)*10)
  return {x,y,sx:x,sy:y,kind:i%2?'wolf':'boar',hp:5}
 })
 return {at:now,t:0,nodes,mobs,people:[],build:[],rescued:false}
}
export const spawn=name=>({name,x:0,y:0,hp:100,food:90,drink:90,bag:{wood:0,stone:0,water:2,fruit:2,seed:1,corn:0,raw:0,meal:0,gem:0},tools:[],deaths:0})
const check=(x,msg='Chưa thể làm việc này.')=>{if(!x)throw Error(msg)}
function pay(p,cost){
 for(const [k,n] of Object.entries(cost))check(p.bag[k]>=n,'Thiếu '+items[k]+' × '+(n-p.bag[k]))
 for(const [k,n] of Object.entries(cost))p.bag[k]-=n
}
export const near=(g,p,kind,r=1.5)=>g.build.some(o=>o.kind===kind&&distance(o,p)<=r&&(kind!=='fire'||o.burn>g.t))
function heal(p,n){p.hp=Math.min(100,p.hp+n)}
function use(g,p,group,index){
 check(['nodes','build','mobs'].includes(group)&&Number.isInteger(index))
 const o=g[group][index],t=g.t
 check(o&&active(o,t),'Đã thu thập. Hãy chờ tài nguyên mọc lại.')
 const d=distance(o,p)
 check(d<=1.5||group==='mobs'&&p.tools.includes('bow')&&d<=5,'Hãy đến gần hơn.')
 const bag=p.bag
 if(group==='mobs'){
  check(o.kind!=='wolf'||night(t),'Sói chỉ ra ngoài ban đêm.')
  check((p.attack??-1)<=t,'Đang lấy đà…')
  p.attack=t+.5
  o.hp-=d<=1.5&&p.tools.includes('spear')?3:p.tools.includes('bow')?2:1
  if(o.hp<=0){
   o.until=t+60;o.hp=5;o.x=o.sx;o.y=o.sy
   bag.raw+=2;return '+2 thịt sống'
  }
  return 'Thú còn '+o.hp+' máu'
 }
 switch(o.kind){
 case 'tree':case 'rock':case 'crystal':{
  const k={tree:'wood',rock:'stone',crystal:'gem'}[o.kind]
  const n=(k==='gem'?1:2)*(p.tools.includes(k==='wood'?'axe':'pick')?2:1)
  bag[k]+=n;o.until=t+(k==='gem'?150:55);return '+'+n+' '+items[k]
 }
 case 'bush':bag.fruit+=2;bag.seed++;o.until=t+50;return '+2 xoài và 1 hạt giống'
 case 'well':case 'spring':bag.water=6;p.drink=100;return 'Đã uống và đổ đầy 6 bình nước'
 case 'house':heal(p,25);return 'Đang nghỉ tại nhà'
 case 'fire':pay(p,{wood:1});o.burn=Math.max(t,o.burn)+90;return 'Lửa cháy thêm 90 giây'
 case 'field':
  if(!o.ready){pay(p,{seed:1,water:1});o.ready=t+60;return 'Đã gieo ngô'}
  check(t>=o.ready,'Ngô chưa chín.')
  o.ready=0;bag.corn+=3;bag.seed++;return '+3 ngô và 1 hạt'
 case 'beacon':return 'Tín hiệu cứu hộ đã được gửi!'
 }
}
export function act(g,p,d){
 const {op,key,x,y}=d
 if(op==='go'){
  check(land(x,y),'Hãy chọn một ô trên đảo.')
  p.target={x,y}
  if(d.group){
   check(['nodes','mobs','build'].includes(d.group)&&Number.isInteger(d.index))
   const o=g[d.group][d.index]
   check(o&&o.x===x&&o.y===y,'Mục tiêu đã di chuyển.')
   Object.assign(p.target,{group:d.group,index:d.index})
  }
  return
 }
 if(op==='stop'){delete p.target;return}
 if(op==='use'){delete p.target;return use(g,p,d.group,d.index)}
 if(op==='eat'){
  check(['water','fruit','meal','corn'].includes(key))
  pay(p,{[key]:1})
  if(key==='water')p.drink=Math.min(100,p.drink+45)
  else{p.food=Math.min(100,p.food+({fruit:24,meal:60,corn:38})[key]);heal(p,key==='meal'?25:5)}
  return 'Đã dùng '+items[key]
 }
 if(op==='deposit'||op==='take'){
  check(near(g,p,'house'),'Cần đứng cạnh nhà gỗ.')
  check(typeof key==='string'&&Object.hasOwn(items,key))
  g.store??={}
  const [from,to]=op==='deposit'?[p.bag,g.store]:[g.store,p.bag]
  check(from[key]>0,'Đã hết món này.')
  const amount=Math.min(5,from[key],key==='water'&&op==='take'?6-p.bag.water:Infinity)
  check(amount>0,'Bình nước đã đầy.')
  from[key]-=amount;to[key]=(to[key]||0)+amount
  return (op==='deposit'?'Đã góp ':'Đã lấy ')+amount+' '+items[key]
 }
 if(op==='cook'){
  check(near(g,p,'fire'),'Cần đứng cạnh lửa đang cháy.')
  pay(p,{raw:1});p.bag.meal++;return '+1 thịt nướng'
 }
 check(op==='craft'&&typeof key==='string'&&Object.hasOwn(recipes,key))
 const [name,cost,,building]=recipes[key]
 if(building){
  check(!p.target,'Hãy dừng trước khi xây.')
  check(![...g.nodes,...g.build].some(o=>distance(o,p)===0),'Ô này đã có vật thể. Chọn ô đất trống.')
  check(key!=='beacon'||!g.rescued,'Đảo đã có tháp.')
  check(g.build.length<120||key==='beacon','Đảo đã đủ 120 công trình.')
  pay(p,cost)
  const o={kind:key,x:p.x,y:p.y}
  if(key==='fire')o.burn=g.t+180
  if(key==='field')o.ready=g.t+60
  if(key==='beacon')g.rescued=true
  g.build.push(o)
 }else{
  check(!p.tools.includes(key),'Đã có dụng cụ này.')
  pay(p,cost);p.tools.push(key)
 }
 return 'Đã tạo '+name
}
function walk(g,p){
 const a=p.target
 if(!a)return
 if(a.group==='mobs'){
  const m=g.mobs[a.index]
  if(!active(m,g.t)){delete p.target;return}
  a.x=m.x;a.y=m.y
 }
 if(a.group&&distance(a,p)<=(a.group==='mobs'&&p.tools.includes('bow')?5:1.5)){
  delete p.target
  try{p.note=use(g,p,a.group,a.index)}catch(e){p.note=e.message}
  p.noteAt=g.t;return
 }
 const dx=Math.sign(a.x-p.x),dy=Math.sign(a.y-p.y)
 if(land(p.x+dx,p.y+dy)){p.x+=dx;p.y+=dy}
 else if(land(p.x+dx,p.y))p.x+=dx
 else p.y+=dy
 if(!a.group&&!distance(a,p))delete p.target
}
function second(g,players){
 const t=g.t,dark=night(t),rain=weather(t).includes('Mưa')
 for(const p of players){
  p.food=Math.max(0,p.food-.32)
  p.drink=Math.min(100,Math.max(0,p.drink+(rain ? .5 : weather(t).includes('gắt')?-.95:-.52)))
  if(!p.food||!p.drink)p.hp-=3
  else if(near(g,p,'house'))heal(p,4)
  else if(dark&&rain&&!near(g,p,'fire',2))p.hp-=1
 }
 for(const m of g.mobs){
  if(!active(m,t)||m.kind==='wolf'&&!dark)continue
  const prey=players.filter(p=>!near(g,p,'house')&&!near(g,p,'fire',2)).sort((a,b)=>distance(m,a)-distance(m,b))[0]
  if(!prey||distance(m,prey)>(m.kind==='wolf'?7:3.5)){
   m.x+=Math.sign(m.sx-m.x);m.y+=Math.sign(m.sy-m.y)
  }else if(distance(m,prey)<=1.5)prey.hp-=m.kind==='wolf'?12:7
  else{m.x+=Math.sign(prey.x-m.x);m.y+=Math.sign(prey.y-m.y)}
 }
 for(const p of players)if(p.hp<=0){
  const home=g.build.filter(o=>o.kind==='house').sort((a,b)=>distance(a,p)-distance(b,p))[0]
  Object.assign(p,{x:home?.x??0,y:home?.y??0,hp:100,food:75,drink:75,deaths:p.deaths+1,note:'Đã hồi sinh, mất nửa nguyên liệu thô.',noteAt:t})
  delete p.target
  for(const k of ['wood','stone','raw'])p.bag[k]=Math.floor(p.bag[k]/2)
 }
}
export function advance(g,now){
 const before=g.at
 while(g.at+250<=now){
  g.at+=250
  const players=g.people.filter(p=>p&&p.seen>=g.at-8000)
  if(!players.length){g.at=now;break}
  g.t+=.25
  for(const p of players)walk(g,p)
  if(Number.isInteger(g.t))second(g,players)
 }
 return g.at!==before
}
