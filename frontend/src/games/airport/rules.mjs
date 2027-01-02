import {firstGreen} from '../tailor/clothes.mjs'
import {visits,visitMax} from './visit.mjs'

export const minute=60000,hour=60*minute,slotTime=10*minute
export const slot=now=>Math.floor(now/slotTime)
// Đồ dùng cho chuyến bay: biểu tượng, tên, giá gốc.
export const mats=[['⛽','Nhiên liệu',8],['🍱','Suất ăn',6],['🧣','Chăn gối',7],['🔩','Phụ tùng',12],['🎁','Quà bay',9]]
// Nơi đặt vé: biểu tượng, tên, đường dẫn, số việc sinh ra một chuyến, tên đoàn khách, đồ dùng cho máy bay nhỏ.
export const sources={
 home:['🏘️','Khu phố','',0,'Khách đi chơi',[0,0,0,0,0]],
 farm:['🌾','Nông trại','nong-trai-vui-ve',24,'Hội nông dân',[2,2,1,0,0]],
 factory:['🏭','Nhà máy','quan-ly-nha-may-che-bien',4,'Kỹ sư nhà máy',[2,1,1,1,0]],
 freight:['🚚','Vận chuyển','van-chuyen-hang-hoa',3,'Đội tài xế',[3,1,1,0,0]],
 bistro:['🍜','Nhà hàng','nha-hang-hanh-phuc',6,'Đầu bếp đi thi',[2,3,0,0,1]],
 market:['🛒','Siêu thị','quan-ly-sieu-thi',5,'Khách trúng thưởng',[2,1,1,0,1]],
 port:['⚓','Cảng biển','quan-ly-cang-bien',2,'Đoàn thủy thủ',[3,1,1,1,0]],
 tailor:['🧵','Xưởng may','xuong-may-hanh-phuc',3,'Người mẫu',[2,1,2,0,1]],
 recycle:['♻️','Tái chế','nha-may-tai-che',2,'Đội sống xanh',[2,2,1,0,1]],
 energy:['⚡','Năng lượng','de-che-nang-luong',2,'Đoàn thợ điện',[2,1,1,1,0]],
 build:['🏗️','Xây dựng','cong-ty-xay-dung',2,'Đội thợ xây',[3,2,0,1,0]],
 garage:['🚗','Gara','gara-o-to',2,'Đội tay đua',[3,1,0,1,1]],
 furniture:['🪑','Nội thất','xuong-noi-that',2,'Hội thợ mộc',[2,2,1,0,1]],
 town:['🏡','Thị trấn','thi-tran-hanh-phuc',15,'Cư dân du lịch',[2,1,1,0,2]]
}
// Cỡ máy bay: tên, cấp mở, hệ số đồ dùng, phút bay, tiền công.
export const sizes=[['Nhỏ',1,1,4,20],['Vừa',3,2,10,44],['Lớn',5,4,20,92]]
// Đưa đoàn khách tới từng cơ sở: biểu tượng, tên, đồ dùng. Số lượt và số xu nằm ở visit.mjs.
export const tours={
 farm:['🌾','Nông trại',[2,1,1,0,1]],
 factory:['🏭','Nhà máy',[2,1,0,1,0]],
 freight:['🚚','Vận chuyển',[3,1,0,1,0]],
 bistro:['🍜','Nhà hàng',[3,0,2,0,1]],
 market:['🛒','Siêu thị',[2,2,1,0,1]],
 port:['⚓','Cảng biển',[2,2,2,0,0]],
 tailor:['🧵','Xưởng may',[2,2,0,0,2]],
 recycle:['♻️','Tái chế',[2,2,2,0,0]],
 energy:['⚡','Năng lượng',[2,1,1,1,0]],
 build:['🏗️','Xây dựng',[2,3,1,0,0]],
 garage:['🚗','Gara',[3,2,0,0,1]],
 furniture:['🪑','Nội thất',[2,2,1,0,1]],
 town:['🏡','Thị trấn',[2,1,2,0,1]]
}
export const tourSize=(g,key)=>Math.round(visits[key][0]*(1+.2*g.up.guide))
export const tourRoom=(g,key)=>tourSize(g,key)*visitMax
// Hàng thật của Nhà máy tái chế đổi thành đồ dùng: mã hàng, loại đồ dùng, số phần.
export const swaps=[[firstGreen+1,1,3],[firstGreen+2,3,3],[firstGreen+5,4,4]]
export const upgrades={
 runway:['🛫','Đường băng','Bay nhanh hơn 10%',[110,280,560]],
 gate:['🚪','Cổng chờ','Thêm 1 chuyến cùng lúc',[140,420]],
 store:['🧳','Kho sân bay','Chứa được nhiều đồ hơn',[90,240,500]],
 deal:['🤝','Mối quen','Mua đồ dùng rẻ hơn 5%',[100,260,520]],
 name:['🏅','Hãng bay uy tín','Tiền công tăng 8%',[120,300,600]],
 guide:['🚩','Hướng dẫn viên','Mỗi đoàn ghé thêm 20% lượt',[130,340]],
 eye:['📋','Sơ đồ ghế','Thêm 1 lần gợi ý mỗi chuyến',[80,200]]
}
export const clients=['Gia đình Gấu','Lớp mầm non','Ban nhạc Ếch','Đội bóng Hổ Con','Cặp đôi Thỏ','Câu lạc bộ Mèo']
// Đường bay mới: biểu tượng, tên, giá mở, cấp mở, màu máy bay lúc đầu.
export const routes=[
 ['🌲','Đà Lạt',90,1,3],['🏮','Hội An',140,1,2],['🏝️','Phú Quốc',200,2,4],['⛰️','Hạ Long',290,3,0],
 ['🗼','Tokyo',390,4,5],['🐪','Ai Cập',520,5,1],['🥐','Paris',680,6,6],['🐧','Nam Cực',900,8,7]
]
export const paints=[['Đỏ dâu','#f0605a','#c03c3c'],['Cam','#ff9d45','#d0722a'],['Vàng nắng','#ffd24a','#d3a021'],['Xanh bạc hà','#5fcfa4','#36997a'],['Xanh trời','#62b4f2','#3a82c0'],['Hồng kẹo','#ff9ac4','#d3648f'],['Tím mộng','#a98bea','#7a5fc0'],['Kem sữa','#fff0d2','#d8bf94']]
export const decals=[['','Trơn'],['🌸','Hoa'],['⭐','Sao'],['🌈','Cầu vồng'],['❤️','Trái tim'],['🐾','Dấu chân']]
export const tripNeed=k=>[8+2*k,6+k,4,Math.floor(k/2),2]
export const tripTime=10*minute,paintNeed=[0,0,0,1,1]
// Đường bay: 0 chờ xếp chỗ chuyến khai trương, 1 chờ cất cánh, 2 đang bay hoặc chờ sơn máy bay, 3 đã có bưu thiếp.
export const shown=g=>Object.values(g.lanes).filter(v=>v.step===3).length

export const level=g=>1+Math.floor(Math.sqrt(g.xp/20))
export const nextXp=lv=>20*lv**2
export const room=g=>[40,70,120,200][g.up.store]
export const bays=g=>2+g.up.gate
export const hints=g=>1+g.up.eye
export const callCount=pop=>1+Number(pop>0)+Number(pop>=30)
export const waitMax=3

const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const whole=(n,max)=>Number.isInteger(n)&&n>0&&n<=max
function dice(seed){
 let a=seed>>>0
 return n=>{
  a=a+0x6D2B79F5>>>0
  let t=Math.imul(a^a>>>15,1|a)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return Math.floor(((t^t>>>14)>>>0)/4294967296*n)
 }
}

// ----- Giá đồ dùng đổi mỗi 10 phút -----
export const price=(k,now)=>Math.max(1,mats[k][2]+[-2,-1,0,0,1,2][dice(slot(now)*71+k*991+23)(6)])
export const cost=(g,k,count,now)=>Math.ceil(price(k,now)*count*(1-.05*g.up.deal))
export const need=(source,size)=>sources[source][5].map(n=>n*sizes[size][2])
export const enough=(g,list)=>list.every((n,k)=>g.bag[k]>=n)
function use(g,list){
 check(enough(g,list),'Kho chưa đủ đồ dùng.')
 list.forEach((n,k)=>g.bag[k]-=n)
}
export function store(g,k,n){
 check(g.bag[k]+n<=room(g),'Kho sân bay không đủ chỗ.')
 g.bag[k]+=n
}

// ----- Khách đặt vé đến từ việc thật của từng trò -----
export const tally=(s,now)=>({farm:s.farm?.xp||0,factory:s.factory?.made||0,freight:s.freight?.done||0,bistro:s.bistro?.served||0,
 market:s.market?.customers||0,port:s.port?.sent||0,tailor:s.tailor?.sewn||0,recycle:s.recycle?.loads||0,energy:s.energy?.lit||0,build:s.build?.built||0,garage:s.garage?.fixed||0,furniture:s.furniture?.crafted||0,
 town:s.town?s.town.tick+Math.max(0,Math.floor((now-s.town.at)/minute)):0})
export const pending=(g,counts,key)=>key==='home'?1:Math.max(0,Math.min(waitMax,Math.floor(((counts[key]||0)-(g.seen[key]||0))/sources[key][3])))

// ----- Xếp chỗ: mỗi khách một hai điều ước, xếp sao cho ai cũng vui -----
// Ghế đánh số theo hàng: hàng*4 + cột. Cột 0 và 3 sát cửa sổ, 1 và 2 sát lối đi. Hàng 0 ở đầu máy bay.
export const cabins=[[3,6],[4,10],[5,15]]
export const faces=['🐻','🐰','🐱','🦊','🐼','🐸','🐷','🐵','🐯','🐨','🦁','🐮','🐔','🐭','🐶','🦄']
const names=['Gấu','Thỏ','Mèo','Cáo','Gấu trúc','Ếch','Heo','Khỉ','Hổ','Koala','Sư tử','Bò','Gà','Chuột','Cún','Kỳ lân']
export const faceName=f=>names[faces.indexOf(f)]
// Điều ước: biểu tượng, lời nói. Hai loại sau kèm số của khách kia.
export const wants={win:['🪟','ngồi sát cửa sổ'],mid:['🚶','ngồi sát lối đi'],front:['⏪','ngồi hàng đầu'],back:['⏩','ngồi hàng cuối'],by:['❤️','ngồi cạnh'],off:['🚫','không ngồi gần']}
export const beside=(a,b)=>a!==b&&a>>1===b>>1
export const close=(a,b)=>beside(a,b)||Math.abs(a-b)===4
export function met(p,put,w,i){
 const s=put[i],o=w[1]===undefined?null:put[w[1]]
 if(s===null||s===undefined)return false
 if(w[0]==='win')return s%4===0||s%4===3
 if(w[0]==='mid')return s%4===1||s%4===2
 if(w[0]==='front')return s<4
 if(w[0]==='back')return s>=(p.rows-1)*4
 if(o===null||o===undefined)return false
 return w[0]==='by'?beside(s,o):!close(s,o)
}
export const happy=(p,put)=>p.wishes.map((list,i)=>list.every(w=>met(p,put,w,i)))
const cache=new Map()
export function plan({seed,size}){
 const id=seed+':'+size
 if(cache.has(id))return cache.get(id)
 const roll=dice(seed*139+size*31),[rows,count]=cabins[size]
 const mix=list=>{for(let i=list.length-1;i;i--){const j=roll(i+1);[list[i],list[j]]=[list[j],list[i]]}return list}
 // Chọn sẵn một cách ngồi rồi mới nghĩ điều ước đúng với cách đó, nên luôn có lời giải.
 const sol=mix(Array.from({length:rows*4},(_,i)=>i)).slice(0,count),who=mix([...faces]).slice(0,count),p={rows,count,who,sol,wishes:[]}
 for(let i=0;i<count;i++){
  const mate=sol.findIndex(s=>beside(s,sol[i])),list=[],others=mix(sol.map((_,j)=>j)).filter(j=>j!==i&&!close(sol[i],sol[j])).slice(0,1)
  if(mate>=0)list.push(['by',mate],['by',mate])
  for(const k of ['win','mid','front','back'])if(met(p,sol,[k],i))list.push([k])
  for(const j of others)list.push(['off',j])
  const first=list[roll(list.length)],rest=list.filter(w=>w[0]!==first[0])
  p.wishes.push(rest.length&&roll(10)<[4,5,6][size]?[first,rest[roll(rest.length)]]:[first])
 }
 cache.set(id,p)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return p
}
// 3 sao khi mọi khách đều vui, 2 sao từ tám phần mười, 1 sao từ sáu phần mười.
export function starsOf(p,put){
 if(put.length!==p.count||put.some(s=>s===null||s===undefined))return 0
 const n=happy(p,put).filter(Boolean).length/p.count
 return n===1?3:n>=.8?2:n>=.6?1:0
}
export const limit=p=>(20+p.count*7)*1000
export function judge(draft,put){
 const p=plan(draft)
 check(Array.isArray(put)&&put.length===p.count&&put.every(s=>Number.isInteger(s)&&s>=0&&s<p.rows*4)&&new Set(put).size===put.length,'Còn khách chưa có chỗ ngồi.')
 const stars=starsOf(p,put)
 check(stars,'Nhiều khách chưa vui, đổi chỗ thêm nhé.')
 return {count:put.length,stars}
}
// Cách xếp nhanh của nhân viên: đổi vài khách trong lời giải để chỉ được 2 sao khi có thể.
export function rough(p){
 for(let i=0;i<p.count;i++)for(let j=0;j<i;j++){
  const put=[...p.sol];[put[i],put[j]]=[put[j],put[i]]
  if(starsOf(p,put)===2)return put
 }
 return p.sol
}

// ----- Sân bay: nhận chuyến, xếp chỗ, bay rồi hạ cánh nhận tiền -----
export const phase=(c,now)=>c.step==='seat'?'seat':now<c.until?'fly':'done'
export const span=(g,size,now=0)=>Math.round(sizes[size][3]*minute*(1-.1*g.up.runway)*(1-.04*(g.wing||0))*(now&&g.care>now?.88:1))
export const worth=list=>list.reduce((a,n,k)=>a+n*mats[k][2],0)
// Khách trả lại tiền đồ dùng thêm 10% cộng tiền công. Sao chỉ tính trên tiền công.
export const fee=(g,c,stars=3,fast=false)=>Math.round(worth(c.used||need(c.source,c.size))*1.1+sizes[c.size][4]*(c.source==='home'?.7:1)*(c.who===undefined?1:1.3)*[0,.6,.8,1][stars]*(fast?1.25:1)*(1+.08*g.up.name)*(1+.03*shown(g)))
function makeCall(g,seed){
 const roll=dice(seed),keys=Object.keys(sources).slice(1),lv=level(g)
 return {seed,who:roll(clients.length),source:keys[roll(keys.length)],size:roll(lv<3?1:lv<5?2:3)}
}
export const callNeed=o=>need(o.source,o.size).map(n=>Math.ceil(n*1.5))
export function fresh(seed,now){
 const g={coins:0,rev:0,xp:0,at:now,bag:[12,9,6,4,4],planes:[],up:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),
  seen:{},open:null,orders:[],serial:0,flown:0,seated:0,lanes:{},earned:0,skip:0,history:[]}
 g.orders=Array.from({length:3},(_,k)=>makeCall(g,seed+k*977))
 return g
}
// Khoang ghế đang mở: của chuyến thường hoặc chuyến khai trương.
export const draftOf=(g,open=g.open)=>open.lane===undefined?g.planes.find(c=>c.id===open.id)?.draft:{seed:open.lane*4001+91,size:open.lane<2?1:2}

export function act(g,d,{now,seed,pop,counts}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 const plane=g.planes.find(c=>c.id===d.id),lane=Number.isInteger(d.k)&&Object.hasOwn(g.lanes,d.k)?g.lanes[d.k]:null
 const begin=(source,size,used,extra={})=>{
  check(g.planes.length<bays(g),'Các cổng chờ đều đang bận.')
  use(g,used)
  const id=++g.serial
  g.planes.push({id,source,size,used,step:'seat',at:now,draft:{seed:id*7919+source.length*37,size},...extra})
  return sources[source][4]+' đã tới cổng. Xếp chỗ thôi!'
 }
 if(d.op==='buy'){
  check(Number.isInteger(d.k)&&mats[d.k]&&whole(d.count,room(g)),'Chọn đồ dùng và số lượng.')
  const c=cost(g,d.k,d.count,now)
  check(g.coins>=c,'Ví chung chưa đủ xu.')
  store(g,d.k,d.count);pay(c)
  return 'Đã mua '+d.count+' '+mats[d.k][1].toLowerCase()+'.'
 }
 if(d.op==='start'){
  check(typeof d.source==='string'&&Object.hasOwn(sources,d.source),'Chọn đoàn khách.')
  check(Number.isInteger(d.size)&&sizes[d.size]&&sizes[d.size][1]<=level(g),'Chưa mở khóa máy bay này.')
  check(d.source!=='home'||d.size===0,'Khu phố chỉ đi máy bay nhỏ.')
  check(pending(g,counts,d.source)>0,'Nơi này chưa có khách đặt vé.')
  const text=begin(d.source,d.size,need(d.source,d.size)),per=sources[d.source][3]
  if(per)g.seen[d.source]=Math.max(g.seen[d.source]||0,counts[d.source]-(waitMax+1)*per+1)+per
  return text
 }
 if(d.op==='order'||d.op==='skip'){
  const at=g.orders.slice(0,callCount(pop)).findIndex(o=>o.seed===d.order),o=g.orders[at]
  check(at>=0,'Lời đặt này không còn nữa.')
  if(d.op==='skip'){
   check(now>=g.skip,'Chờ một chút rồi xem lời đặt khác.')
   g.orders[at]=makeCall(g,seed);g.skip=now+15000
   return 'Có lời đặt mới.'
  }
  const text=begin(o.source,o.size,callNeed(o),{who:o.who})
  g.orders[at]=makeCall(g,seed)
  return 'Đã nhận bao máy bay! '+text
 }
 if(d.op==='board'){
  check(!g.open,'Hãy xếp xong chuyến đang mở.')
  if(d.k===undefined){
   check(plane?.step==='seat','Chuyến này không cần xếp chỗ.')
   g.open={id:plane.id,at:now,fast:d.fast===true}
  }else{
   check(lane?.step===0,'Đường bay này không cần xếp chỗ.')
   g.open={lane:d.k,at:now,fast:false}
  }
  return 'Mời khách lên máy bay.'
 }
 if(d.op==='later'){
  check(g.open,'Không có khoang ghế nào đang mở.')
  g.open=null
  return 'Đã tạm dừng, lúc khác xếp tiếp.'
 }
 if(d.op==='seat'){
  const draft=g.open&&draftOf(g)
  check(draft,'Không có khoang ghế nào đang mở.')
  const r=judge(draft,d.put)
  g.seated+=r.count
  if(g.open.lane!==undefined){
   Object.assign(g.lanes[g.open.lane],{step:1,stars:r.stars});g.open=null;g.xp+=6
   return r.stars+' sao · khách đã ngồi yên, chuyến khai trương chờ cất cánh.'
  }
  const c=g.planes.find(v=>v.id===g.open.id)
  Object.assign(c,{step:'fly',stars:r.stars,fast:g.open.fast&&now-g.open.at<=limit(plan(c.draft))+2000,at:now,until:now+span(g,c.size,now)})
  g.open=null
  return r.stars+' sao · máy bay đã cất cánh!'
 }
 if(d.op==='land'){
  check(plane&&phase(plane,now)==='done','Chuyến này chưa hạ cánh.')
  const got=fee(g,plane,plane.stars,plane.fast)
  g.coins+=got;g.earned+=got;g.flown++;g.xp+=[5,11,24][plane.size]+plane.stars
  g.planes=g.planes.filter(c=>c!==plane)
  g.history=[{source:plane.source,stars:plane.stars,gain:got},...g.history].slice(0,6)
  return sources[plane.source][4]+' đã hạ cánh an toàn · +'+got+' xu'
 }
 if(d.op==='open'){
  const v=Number.isInteger(d.k)&&routes[d.k]
  check(v,'Chọn một đường bay.')
  check(!lane,'Đường bay này đã mở.')
  check(level(g)>=v[3],'Cần sân bay cấp '+v[3]+'.')
  pay(v[2]);g.lanes[d.k]={step:0,paint:v[4],decal:0}
  return 'Đã mở đường bay đi '+v[1]+'.'
 }
 if(d.op==='trip'){
  check(lane?.step===1,'Hãy xếp chỗ chuyến khai trương trước.')
  use(g,tripNeed(d.k));Object.assign(lane,{step:2,at:now,until:now+tripTime})
  return 'Chuyến khai trương đi '+routes[d.k][1]+' đã cất cánh.'
 }
 if(d.op==='paint'){
  check(lane&&(lane.step===3||lane.step===2&&now>=lane.until),'Chuyến khai trương chưa về.')
  check(Number.isInteger(d.paint)&&paints[d.paint]&&Number.isInteger(d.decal)&&decals[d.decal],'Chọn màu sơn và hình dán.')
  use(g,paintNeed)
  const first=lane.step===2
  Object.assign(lane,{step:3,paint:d.paint,decal:d.decal})
  if(first)g.xp+=14+4*d.k
  return first?'Có bưu thiếp '+routes[d.k][1]+', tiền công tăng thêm 3%!':'Đã sơn lại máy bay đi '+routes[d.k][1]+'.'
 }
 check(d.op==='upgrade','Thao tác không hợp lệ.')
 check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
 const price=upgrades[d.key][3][g.up[d.key]]
 check(price,'Hạng mục này đã tối đa.')
 pay(price);g.up[d.key]++
 return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
}
// Gửi một đoàn khách, trả về số lượt ghé còn lại ở cơ sở đó. Cộng dồn tối đa ba đoàn.
export function guide(g,key,left){
 const all=Math.max(0,left||0)+tourSize(g,key)
 check(all<=tourRoom(g,key),'Ở đây đang rất đông khách, lúc khác đưa thêm nhé.')
 use(g,tours[key][2])
 g.xp+=5
 return all
}
