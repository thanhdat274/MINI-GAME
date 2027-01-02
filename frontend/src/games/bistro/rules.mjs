import {greet} from '../airport/visit.mjs'
import {demand} from '../town/rules.mjs'
import {specials} from '../farm/supply.mjs'
export const dishes=[
 ['🍜','Mì trứng',0,1,20],['🍙','Cơm nắm',60,1,26],['🥟','Há cảo',120,2,35],
 ['🍛','Cơm cà ri',200,3,43],['🍝','Mì Ý',350,6,55],['🍤','Tôm chiên',580,10,68],
 ['🍣','Sushi',900,15,90],['🥩','Bò bít tết',1500,21,120],['🦞','Tôm hùm',2400,31,160],
 ['🍰','Bánh dâu',3500,41,210]]
export const regularCount=dishes.length
dishes.push(...specials)
export const ranks=[[1,'Quán ven đường'],[6,'Quán cơm bình dân'],[11,'Nhà hàng gia đình'],[21,'Nhà hàng sang trọng'],[31,'Nhà hàng 5 sao'],[41,'Chuỗi nhà hàng quốc tế']]
export const level=f=>Math.min(50,1+Math.floor(f.xp/50))
export const rank=f=>ranks.filter(([v])=>level(f)>=v).at(-1)[1]
export const decor={pot:['Chậu hoa',40],lamp:['Đèn thỏ',75],cake:['Tủ bánh',150],table:['Bàn ghế',100]}
export const hires={cook:'Đầu bếp',waiter:'Phục vụ'}
export const stepMs=550
export const edge=(p,n)=>p%n===n-1||Math.floor(p/n)===n-1
export function fresh(name,now){
 return {name,at:now,t:0,rev:0,xp:0,cash:300,n:6,door:32,stove:2,items:{13:'table',16:'table',25:'table',28:'table',0:'pot'},
  staff:[{role:'cook',lv:1,pos:2},{role:'waiter',lv:1,pos:14}],known:[0],orders:[],exits:[],served:0,lost:0,tips:0,branches:0,events:[],bonus:0}
}
function neighbors(p,n){
 return [p-1,p+1,p-n,p+n].filter(q=>q>=0&&q<n*n&&Math.abs(q%n-p%n)<=1)
}
// Các lối đi phải thông nhau, mỗi bàn và bếp phải có ít nhất một mặt trống.
function paths(f,from,to){
 if(from===to)return []
 const prev=new Map([[from,null]]),queue=[from]
 for(const p of queue)for(const q of neighbors(p,f.n)){
  if(prev.has(q))continue
  prev.set(q,p)
  if(q===to){
   const out=[q]
   for(let v=p;v!==from;v=prev.get(v))out.push(v)
   return out.reverse()
  }
  if(!f.items[q]&&q!==f.stove)queue.push(q)
 }
 return null
}
function check(ok,msg){if(!ok)throw Error(msg)}
function validate(f){
 const seen=new Set([f.door])
 for(const p of seen)for(const q of neighbors(p,f.n))if(!f.items[q]&&q!==f.stove)seen.add(q)
 for(let p=0;p<f.n*f.n;p++)check(seen.has(p)||neighbors(p,f.n).some(q=>seen.has(q))&&(f.items[p]||p===f.stove),'Hãy chừa lối đi đến từng bàn và bếp.')
}
const tables=f=>Object.keys(f.items).filter(k=>f.items[k]==='table').map(Number)
const pretty=f=>Object.values(f.items).filter(x=>x!=='table').length
function pop(f,p,text){
 f.events.push({p,text,t:f.t})
}
function depart(f,o){
 f.exits.push({pos:o.pos,id:o.id,path:paths(f,o.pos,f.door)})
 for(const s of f.staff)if(s.id===o.id){delete s.id;delete s.path}
}
function finish(f,o){
 if(o.stage==='ask')o.stage='queue'
 else if(o.stage==='ready'){o.stage='eat';o.time=9}
 else if(o.stage==='bill'){
  const tip=Math.max(0,Math.floor(o.patience/4))+Math.min(20,pretty(f)*2)+(f.uniform>0?6:0)+(f.green>0?4:0)+(f.power>0?3:0)+(f.wing||0)+(f.care>f.at?2:0)+greet(f,'bistro')
  if(f.uniform>0)f.uniform--
  if(f.green>0)f.green--
  if(f.power>0)f.power--
  const value=dishes[o.dish][4]+tip
  if(o.dish>=regularCount){
   f.farmSold=(f.farmSold||0)+1
   f.farmRevenue=(f.farmRevenue||0)+value
  }
  f.cash+=value;f.tips+=tip;f.served++;f.xp+=10
  pop(f,o.seat,'+'+value+' 🪙')
  depart(f,o);o.stage='dirty'
 }else if(o.stage==='dirty')f.orders=f.orders.filter(v=>v!==o)
 for(const s of f.staff)if(s.id===o.id){delete s.id;delete s.path}
}
const assist=['ask','ready','bill','dirty']
function next(f){
 f.t++
 f.events=f.events.filter(e=>f.t-e.t<5)
 f.exits=f.exits.filter(e=>{if(!e.path.length)return false;e.pos=e.path.shift();return true})
 if(f.study&&f.study.until<=f.t){
  f.known.push(f.study.i);pop(f,f.stove,'Món mới!');delete f.study
 }
 if(f.t%(8-demand(f.residents))===1){
  const seat=tables(f).find(i=>!f.orders.some(o=>o.seat===i))
  if(seat!==undefined)f.orders.push({seat,pos:f.door,id:f.t,stage:'walk',path:paths(f,f.door,seat),
   dish:f.specials?.length?regularCount+f.specials.shift():f.known[(f.t>>3)%f.known.length],patience:((f.t>>3)%5===4?23:59)+Math.min(16,pretty(f)*2)})
 }
 for(const o of [...f.orders]){
  if(o.stage==='walk'){
   o.pos=o.path.shift()
   if(!o.path.length){o.stage='ask';o.arrived=f.t}
  }else if(o.stage==='eat'){
   if(--o.time<=0)o.stage='bill'
  }else if(o.stage!=='bill'&&o.stage!=='dirty'&&--o.patience<=0){
   if(o.dish>=regularCount)f.specials.unshift(o.dish-regularCount)
   depart(f,o);pop(f,o.seat,'Giận rồi!')
   f.orders=f.orders.filter(v=>v!==o);f.lost++
  }
 }
 for(const s of f.staff){
  let o=f.orders.find(v=>v.id===s.id)
  if(!o){
   o=f.orders.find(v=>(s.role==='cook'?v.stage==='queue':assist.includes(v.stage)&&(v.stage!=='ask'||f.t-v.arrived>=4))&&!f.staff.some(a=>a.id===v.id))
   if(!o)continue
   s.id=o.id
   if(s.role==='cook'){o.stage='cook';s.time=Math.max(3,10-s.lv*2)}
   else{
    s.path=o.stage==='ready'?[...paths(f,s.pos,f.stove),...paths(f,f.stove,o.seat)]:paths(f,s.pos,o.seat)
   }
  }
  if(s.role==='cook'){
   if(--s.time<=0){o.stage='ready';delete s.id}
  }else{
   const speed=1+(s.lv>=2&&f.t%2===0?1:0)+(s.lv>=3?1:0)
   for(let j=0;j<speed&&s.path.length;j++)s.pos=s.path.shift()
   if(!s.path.length)finish(f,o)
  }
 }
 if(f.branches&&f.t%60===0)f.cash+=f.branches*85
}
export function advance(f,now){
 const ticks=Math.floor((now-f.at)/stepMs)
 if(ticks<=0)return
 f.at+=ticks*stepMs
 // Giới hạn mô phỏng chi tiết. Phần còn lại tính doanh thu tối đa 8 giờ.
 const skip=Math.max(0,ticks-180)
 if(skip){
  const mins=Math.min(480,Math.floor(skip*stepMs/60000))
  const rate=2+tables(f).length+f.known.length+f.staff.length+f.branches*8
  const income=mins*rate
  f.cash+=income;f.bonus+=income;f.xp+=Math.min(250,mins)
  if(f.study)f.study.until-=skip
 }
 for(let i=0;i<ticks-skip;i++)next(f)
}
export const recruit=(f,role)=>150*f.staff.filter(s=>s.role===role).length
export const expandCost=f=>350*(f.n-5)
export function act(f,op,{i,to,kind},owner){
 const buy=price=>{check(f.cash>=price,'Chưa đủ xu.');f.cash-=price}
 if(op==='help'){
  const o=f.orders.find(o=>o.seat===i)
  check(o&&assist.includes(o.stage),'Bàn này chưa cần giúp.')
  finish(f,o)
  return
 }
 check(owner,'Chỉ chủ quán được thay đổi.')
 if(op==='cookfarm'){
  check(Number.isInteger(i)&&specials[i]&&f.pantry?.[i]>0,'Không đủ nguyên liệu từ trại.')
  f.pantry[i]--
  f.specials??=[]
  f.specials.push(i)
 }else if(op==='collect')f.bonus=0
 else if(op==='hire'){
  check(Object.hasOwn(hires,kind)&&f.staff.filter(v=>v.role===kind).length<3,'Đã đủ nhân viên.')
  buy(recruit(f,kind));f.staff.push({role:kind,lv:1,pos:kind==='cook'?f.stove:f.door})
 }else if(op==='train'){
  const s=Number.isInteger(i)&&f.staff[i]
  check(s&&s.lv<3,'Đã đạt cấp cao nhất.')
  buy(120*s.lv);s.lv++
 }else if(op==='study'){
  const dish=Number.isInteger(i)&&i<regularCount&&dishes[i]
  check(dish&&!f.study&&!f.known.includes(i)&&level(f)>=dish[3],'Chưa thể nghiên cứu món này.')
  buy(dish[2]);f.study={i,until:f.t+30}
 }else if(op==='branch'){
  check(level(f)>=41&&f.branches<5,'Cần cấp 41, tối đa 5 chi nhánh.')
  buy(5000);f.branches++
 }else if(['place','move','sell','expand'].includes(op)){
  const valid=p=>Number.isInteger(p)&&p>=0&&p<f.n*f.n
  if(op==='expand'){
   check(f.n<9,'Quán đã rộng tối đa.')
   buy(expandCost(f))
   const n=f.n++,shift=p=>p+Math.floor(p/n)
   f.items=Object.fromEntries(Object.entries(f.items).map(([p,v])=>[shift(+p),v]))
   f.door=shift(f.door)+(f.door%n===n-1?1:f.n)
   f.stove=shift(f.stove)
   for(const o of f.orders)o.seat=shift(o.seat)
  }else if(op==='sell'){
   check(valid(i)&&f.items[i]&&f.items[i]!=='table','Chỉ bán được đồ trang trí.')
   f.cash+=Math.floor(decor[f.items[i]][1]/2);delete f.items[i]
  }else{
   check(valid(to)&&!f.items[to]&&to!==f.stove&&to!==f.door,'Hãy chọn ô trống.')
   if(op==='place'){
    check(Object.hasOwn(decor,kind),'Đồ vật không hợp lệ.')
    buy(decor[kind][1]);f.items[to]=kind
   }else if(i===f.door){check(edge(to,f.n),'Cửa cần ở mép trước quán.');f.door=to}
   else if(i===f.stove)f.stove=to
   else{
    check(valid(i)&&f.items[i],'Chọn đồ cần chuyển.')
    f.items[to]=f.items[i];delete f.items[i]
    for(const o of f.orders)if(o.seat===i)o.seat=to
   }
  }
  validate(f)
  f.exits=[];f.events=[]
  for(const o of f.orders){
   o.pos=o.stage==='walk'?f.door:o.seat
   if(o.stage==='walk')o.path=paths(f,f.door,o.seat)
   if(o.stage==='cook')o.stage='queue'
  }
  for(const s of f.staff){s.pos=s.role==='cook'?f.stove:f.door;delete s.id;delete s.path}
 }else throw Error('Thao tác không hợp lệ.')
}
