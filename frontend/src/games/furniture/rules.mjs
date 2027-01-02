import {firstGreen} from '../tailor/clothes.mjs'
import {greet} from '../airport/visit.mjs'
import {praise,rates} from './decor.mjs'

export const minute=60000,slotTime=10*minute
export const slot=now=>Math.floor(now/slotTime)
// Vật liệu: biểu tượng, tên, giá gốc.
export const mats=[['🪵','Gỗ',7],['🧶','Vải bọc',8],['🔩','Ốc vít',5],['🎨','Sơn bóng',10],['🪶','Bông nệm',6]]
// Nơi đặt hàng: biểu tượng, tên, đường dẫn, số việc sinh ra một đơn, món đặt, vật liệu cho bộ nhỏ, hình vẽ.
export const sources={
 home:['🏘️','Khu phố','',0,'Ghế cũ của khách',[0,0,0,0,0],'chair'],
 farm:['🌾','Nông trại','nong-trai-vui-ve',24,'Ghế đu sân vườn',[3,1,2,1,0],'swing'],
 factory:['🏭','Nhà máy','quan-ly-nha-may-che-bien',4,'Bàn thợ máy',[4,0,3,1,0],'table'],
 freight:['🚚','Vận chuyển','van-chuyen-hang-hoa',3,'Giường nghỉ tài xế',[3,2,1,0,2],'bed'],
 bistro:['🍜','Nhà hàng','nha-hang-hanh-phuc',6,'Bàn ăn tròn vị',[3,1,1,2,0],'table'],
 market:['🛒','Siêu thị','quan-ly-sieu-thi',5,'Kệ trưng hàng',[4,0,2,1,0],'shelf'],
 port:['⚓','Cảng biển','quan-ly-cang-bien',2,'Giường thủy thủ',[4,1,2,0,2],'bed'],
 tailor:['🧵','Xưởng may','xuong-may-hanh-phuc',3,'Tủ treo áo',[4,1,1,1,0],'wardrobe'],
 recycle:['♻️','Tái chế','nha-may-tai-che',2,'Kệ chai lọ',[3,0,3,1,0],'shelf'],
 energy:['⚡','Năng lượng','de-che-nang-luong',2,'Đèn bàn gỗ',[2,1,3,1,0],'lamp'],
 build:['🏗️','Xây dựng','cong-ty-xay-dung',2,'Tủ bếp nhà mới',[4,0,2,2,0],'drawers'],
 garage:['🚗','Gara','gara-o-to',2,'Tủ đồ nghề',[3,0,4,1,0],'drawers'],
 airport:['✈️','Sân bay','quan-ly-san-bay',2,'Ghế phòng chờ',[2,2,2,0,2],'sofa'],
 town:['🏡','Thị trấn','thi-tran-hanh-phuc',15,'Ghế công viên',[4,0,2,2,0],'bench']
}
// Cỡ đơn: tên, cấp mở, hệ số vật liệu, phút chờ khô, tiền công.
export const sizes=[['Nhỏ',1,1,4,20],['Vừa',3,2,10,44],['Lớn',5,4,20,92]]
// Ba món bày ở từng trò: tên và hình vẽ, lần lượt theo thứ tự bày.
export const rooms={
 farm:[['Ghế đẩu hái quả','stool'],['Kệ hạt giống','shelf'],['Xích đu dưới giàn','swing']],
 factory:[['Đèn soi băng chuyền','lamp'],['Ghế kỹ sư','chair'],['Tủ hồ sơ','drawers']],
 freight:[['Ghế chờ bốc hàng','bench'],['Kệ bưu kiện','shelf'],['Giường nghỉ trưa','bed']],
 bistro:[['Bàn ăn gỗ sồi','table'],['Ghế nệm êm','chair'],['Đèn ấm cúng','lamp']],
 market:[['Kệ bánh kẹo','shelf'],['Quầy thu ngân','drawers'],['Ghế nghỉ chân','sofa']],
 port:[['Ghế ngắm biển','bench'],['Bàn hải đồ','table'],['Giường thuyền trưởng','bed']],
 tailor:[['Ghế thợ may','stool'],['Bàn cắt vải','table'],['Tủ trưng váy','wardrobe']],
 recycle:[['Kệ phân loại','shelf'],['Ghế pallet','bench'],['Bàn họp xanh','table']],
 energy:[['Đèn ngủ mặt trời','lamp'],['Tủ cầu dao','wardrobe'],['Ghế trực ca','chair']],
 build:[['Bàn bản vẽ','table'],['Đèn kiến trúc','lamp'],['Tủ mẫu nhà','wardrobe']],
 garage:[['Ghế lăn thấp','stool'],['Tủ cờ lê','drawers'],['Ghế chờ khách','sofa']],
 airport:[['Ghế phòng chờ','bench'],['Kệ quà lưu niệm','shelf'],['Ghế hạng sang','sofa']],
 town:[['Ghế công viên','bench'],['Kệ sách cộng đồng','shelf'],['Xích đu quảng trường','swing']]
}
export const decorNeed=[[4,1,2,1,0],[5,2,3,1,2],[7,3,4,3,3]]
export const rentMax=10
// Hàng thật của Nhà máy tái chế đổi thành vật liệu: mã hàng, loại vật liệu, số phần.
export const swaps=[[firstGreen+2,2,6],[firstGreen+5,1,4],[firstGreen+1,4,3]]
export const upgrades={
 dry:['🌬️','Quạt hong khô','Sơn khô nhanh hơn 10%',[110,280,560]],
 bench:['🛠️','Bàn mộc','Thêm 1 đơn cùng lúc',[140,420]],
 store:['📦','Kho gỗ','Chứa được nhiều vật liệu hơn',[90,240,500]],
 deal:['🤝','Mối quen','Mua vật liệu rẻ hơn 5%',[100,260,520]],
 name:['🏅','Nghệ nhân','Tiền công tăng 8%',[120,300,600]],
 till:['🧰','Két cho thuê','Tiền thuê tăng 10%',[130,340]],
 eye:['📐','Thước gấp','Thêm 1 lần gợi ý mỗi tấm gỗ',[80,200]]
}
export const clients=['Cô giáo Thỏ','Bác sĩ Gấu','Họa sĩ Mèo','Gia đình Vịt','Ông bà Rùa','Tiệm sách Cú']
// Mẫu độc đáo: biểu tượng, tên, giá mở, cấp mở, hình vẽ.
export const models=[
 ['🍄','Ghế nấm',90,1,'stool'],['🌙','Đèn mặt trăng',140,1,'lamp'],['☁️','Sofa đám mây',200,2,'sofa'],['🌳','Kệ thân cây',290,3,'shelf'],
 ['🌻','Xích đu hoa',390,4,'swing'],['🐻','Tủ gấu con',520,5,'wardrobe'],['⛵','Giường thuyền',680,6,'bed'],['👑','Ghế hoàng gia',900,8,'chair']
]
// Màu sơn: tên, mặt trên, mặt trái, mặt phải.
export const paints=[['Đỏ dâu','#ff8a84','#ef5f5a','#c9413f'],['Cam','#ffc07d','#ff9d45','#d57a2b'],['Vàng nắng','#ffe58a','#ffd24a','#d9a826'],['Xanh bạc hà','#9be8c9','#5fcfa4','#3aa07f'],['Xanh trời','#a2d5fb','#62b4f2','#3c87c6'],['Hồng kẹo','#ffc6de','#ff9ac4','#d8698f'],['Tím mộng','#cdb9f7','#a98bea','#7d62c2'],['Gỗ mộc','#f3cf9b','#dba765','#b98046']]
export const decals=[['','Trơn'],['🌸','Hoa'],['⭐','Sao'],['🌈','Cầu vồng'],['❤️','Trái tim'],['🐾','Dấu chân']]
export const glueNeed=k=>[9+3*k,2+Math.ceil(k/2),5+k,1,3+Math.floor(k/2)]
export const glueTime=10*minute,paintNeed=[0,0,0,2,0]
// Mẫu độc đáo: 0 chờ xẻ gỗ, 1 chờ dán keo, 2 đang khô hoặc chờ sơn, 3 đã trưng bày.
export const shown=g=>Object.values(g.models).filter(v=>v.step===3).length

export const level=g=>1+Math.floor(Math.sqrt(g.xp/20))
export const nextXp=lv=>20*lv**2
export const room=g=>[40,70,120,200][g.up.store]
export const bays=g=>2+g.up.bench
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

// ----- Giá vật liệu đổi mỗi 10 phút -----
export const price=(k,now)=>Math.max(1,mats[k][2]+[-2,-1,0,0,1,2][dice(slot(now)*83+k*877+41)(6)])
export const cost=(g,k,count,now)=>Math.ceil(price(k,now)*count*(1-.05*g.up.deal))
export const need=(source,size)=>sources[source][5].map(n=>n*sizes[size][2])
export const enough=(g,list)=>list.every((n,k)=>g.bag[k]>=n)
function use(g,list){
 check(enough(g,list),'Kho chưa đủ vật liệu.')
 list.forEach((n,k)=>g.bag[k]-=n)
}
export function store(g,k,n){
 check(g.bag[k]+n<=room(g),'Kho gỗ không đủ chỗ.')
 g.bag[k]+=n
}

// ----- Đơn đặt hàng đến từ việc thật của từng trò -----
export const tally=(s,now)=>({farm:s.farm?.xp||0,factory:s.factory?.made||0,freight:s.freight?.done||0,bistro:s.bistro?.served||0,
 market:s.market?.customers||0,port:s.port?.sent||0,tailor:s.tailor?.sewn||0,recycle:s.recycle?.loads||0,energy:s.energy?.lit||0,build:s.build?.built||0,garage:s.garage?.fixed||0,airport:s.airport?.flown||0,
 town:s.town?s.town.tick+Math.max(0,Math.floor((now-s.town.at)/minute)):0})
export const pending=(g,counts,key)=>key==='home'?1:Math.max(0,Math.min(waitMax,Math.floor(((counts[key]||0)-(g.seen[key]||0))/sources[key][3])))

// ----- Nội thất cho thuê: mỗi việc thật ở trò đã bày sinh lượt khen, mỗi lượt là tiền thuê -----
export const praised=(g,counts,key)=>g.decor[key]?Math.max(0,Math.min(rentMax,Math.floor(((counts[key]||0)-g.decor[key].seen)/praise[key][0]))):0
export const rate=(g,key)=>Math.round(rates[g.decor[key]?.n||0]*(1+.1*g.up.till))
export const rent=(g,counts)=>Object.keys(g.decor).reduce((a,k)=>a+praised(g,counts,k)*rate(g,k),0)
// Bày thêm một món ở một trò, trả về tổng số món đang bày ở đó.
export function decorate(g,key,counts){
 const v=g.decor[key],n=v?.n||0
 check(n<3,'Nơi này đã bày đủ ba món.')
 use(g,decorNeed[n])
 if(v)v.n++
 else g.decor[key]={n:1,seen:counts[key]||0}
 g.xp+=6+4*n
 return n+1
}

// ----- Xẻ gỗ: chia tấm gỗ thành các miếng chữ nhật, mỗi miếng chứa đúng một con số bằng số ô của nó -----
// Một miếng ghi là [cột, hàng, rộng, cao].
export const boards=[[5,6],[6,7],[7,9]]
const inside=(r,x,y)=>x>=r[0]&&y>=r[1]&&x<r[0]+r[2]&&y<r[1]+r[3]
export const overlap=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3]
const cache=new Map()
export function plan({seed,size}){
 const id=seed+':'+size
 if(cache.has(id))return cache.get(id)
 const roll=dice(seed*149+size*37),[side,max]=boards[size]
 // Xẻ đôi dần từ tấm lớn tới khi miếng nào cũng đủ nhỏ, nên luôn có lời giải.
 let sol=[]
 while(sol.length<5){
  sol=[];const todo=[[0,0,side,side]]
  while(todo.length){
   const r=todo.pop(),[x,y,w,h]=r
   if(w*h<=max&&(w*h<4||roll(4))){sol.push(r);continue}
   const cuts=[]
   for(let k=1;k<w;k++)if(k*h>1&&(w-k)*h>1)cuts.push([[x,y,k,h],[x+k,y,w-k,h]])
   for(let k=1;k<h;k++)if(k*w>1&&(h-k)*w>1)cuts.push([[x,y,w,k],[x,y+k,w,h-k]])
   if(cuts.length)todo.push(...cuts[roll(cuts.length)])
   else sol.push(r)
  }
 }
 const marks=sol.map(([x,y,w,h])=>[x+roll(w),y+roll(h),w*h]),p={side,sol,marks,count:sol.length}
 cache.set(id,p)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return p
}
// Miếng đúng khi chứa một con số duy nhất và con số ấy bằng số ô.
export function right(p,r){
 const list=p.marks.filter(m=>inside(r,m[0],m[1]))
 return list.length===1&&list[0][2]===r[2]*r[3]
}
// 3 sao khi mọi miếng đều đúng, 2 sao từ tám phần mười, 1 sao từ sáu phần mười.
export function starsOf(p,cuts){
 const n=cuts.filter(r=>right(p,r)).length/p.count
 return n===1?3:n>=.8?2:n>=.6?1:0
}
export const limit=p=>(20+p.count*7)*1000
export function judge(draft,cuts){
 const p=plan(draft)
 check(Array.isArray(cuts)&&cuts.length<=p.side**2&&cuts.every(r=>Array.isArray(r)&&r.length===4&&r.every(Number.isInteger)&&r[0]>=0&&r[1]>=0&&r[2]>0&&r[3]>0&&r[0]+r[2]<=p.side&&r[1]+r[3]<=p.side)&&!cuts.some((r,i)=>cuts.some((o,j)=>j<i&&overlap(r,o))),'Đường cưa chưa hợp lệ.')
 const stars=starsOf(p,cuts)
 check(stars,'Còn nhiều miếng chưa đúng số ô, xẻ tiếp nhé.')
 return {count:cuts.filter(r=>right(p,r)).length,stars}
}
// Cách xẻ nhanh của thợ: bỏ dở một miếng nên được 2 sao.
export const rough=p=>p.sol.slice(1)

// ----- Xưởng: nhận đơn, xẻ gỗ, chờ khô rồi giao nhận tiền -----
export const phase=(c,now)=>c.step==='saw'?'saw':now<c.until?'dry':'done'
export const span=(g,size,now=0)=>Math.round(sizes[size][3]*minute*(1-.1*g.up.dry)*(1-.04*(g.wing||0))*(now&&g.care>now?.88:1))
export const worth=list=>list.reduce((a,n,k)=>a+n*mats[k][2],0)
// Khách trả lại tiền vật liệu thêm 10% cộng tiền công. Sao chỉ tính trên tiền công.
export const fee=(g,c,stars=3,fast=false)=>Math.round(worth(c.used||need(c.source,c.size))*1.1+sizes[c.size][4]*(c.source==='home'?.7:1)*(c.who===undefined?1:1.3)*[0,.6,.8,1][stars]*(fast?1.25:1)*(1+.08*g.up.name)*(1+.03*shown(g)))
function makeCall(g,seed){
 const roll=dice(seed),keys=Object.keys(sources).slice(1),lv=level(g)
 return {seed,who:roll(clients.length),source:keys[roll(keys.length)],size:roll(lv<3?1:lv<5?2:3)}
}
export const callNeed=o=>need(o.source,o.size).map(n=>Math.ceil(n*1.5))
export function fresh(seed,now){
 const g={coins:0,rev:0,xp:0,at:now,bag:[14,6,8,5,4],jobs:[],up:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),
  seen:{},open:null,orders:[],serial:0,crafted:0,sawn:0,models:{},decor:{},earned:0,rented:0,skip:0,history:[]}
 g.orders=Array.from({length:3},(_,k)=>makeCall(g,seed+k*977))
 return g
}
// Tấm gỗ đang mở: của đơn thường hoặc của mẫu độc đáo.
export const draftOf=(g,open=g.open)=>open.model===undefined?g.jobs.find(c=>c.id===open.id)?.draft:{seed:open.model*4003+57,size:open.model<2?1:2}

export function act(g,d,{now,seed,pop,counts}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 const job=g.jobs.find(c=>c.id===d.id),model=Number.isInteger(d.k)&&Object.hasOwn(g.models,d.k)?g.models[d.k]:null
 const begin=(source,size,used,extra={})=>{
  check(g.jobs.length<bays(g),'Các bàn mộc đều đang bận.')
  use(g,used)
  const id=++g.serial
  g.jobs.push({id,source,size,used,step:'saw',at:now,draft:{seed:id*7907+source.length*43,size},...extra})
  return sources[source][4]+' đã lên bàn mộc. Xẻ gỗ thôi!'
 }
 if(d.op==='buy'){
  check(Number.isInteger(d.k)&&mats[d.k]&&whole(d.count,room(g)),'Chọn vật liệu và số lượng.')
  const c=cost(g,d.k,d.count,now)
  check(g.coins>=c,'Ví chung chưa đủ xu.')
  store(g,d.k,d.count);pay(c)
  return 'Đã mua '+d.count+' '+mats[d.k][1].toLowerCase()+'.'
 }
 if(d.op==='start'){
  check(typeof d.source==='string'&&Object.hasOwn(sources,d.source),'Chọn nơi đặt hàng.')
  check(Number.isInteger(d.size)&&sizes[d.size]&&sizes[d.size][1]<=level(g),'Chưa mở khóa cỡ này.')
  check(d.source!=='home'||d.size===0,'Khu phố chỉ đặt bộ nhỏ.')
  check(pending(g,counts,d.source)>0,'Nơi này chưa cần đồ mới.')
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
  return 'Đã nhận đơn đặc biệt! '+text
 }
 if(d.op==='saw'){
  check(!g.open,'Hãy xẻ xong tấm gỗ đang mở.')
  if(d.k===undefined){
   check(job?.step==='saw','Đơn này không cần xẻ gỗ.')
   g.open={id:job.id,at:now,fast:d.fast===true}
  }else{
   check(model?.step===0,'Mẫu này không cần xẻ gỗ.')
   g.open={model:d.k,at:now,fast:false}
  }
  return 'Gỗ đã lên bàn cưa.'
 }
 if(d.op==='later'){
  check(g.open,'Không có tấm gỗ nào đang mở.')
  g.open=null
  return 'Đã tạm dừng, lúc khác xẻ tiếp.'
 }
 if(d.op==='cut'){
  const draft=g.open&&draftOf(g)
  check(draft,'Không có tấm gỗ nào đang mở.')
  const r=judge(draft,d.cuts)
  g.sawn+=r.count
  if(g.open.model!==undefined){
   Object.assign(g.models[g.open.model],{step:1,stars:r.stars});g.open=null;g.xp+=6
   return r.stars+' sao · gỗ đã xẻ xong, chờ dán keo.'
  }
  const c=g.jobs.find(v=>v.id===g.open.id)
  Object.assign(c,{step:'dry',stars:r.stars,fast:g.open.fast&&now-g.open.at<=limit(plan(c.draft))+2000,at:now,until:now+span(g,c.size,now)})
  g.open=null
  return r.stars+' sao · đã lắp ráp, chờ sơn khô!'
 }
 if(d.op==='deliver'){
  check(job&&phase(job,now)==='done','Món này chưa khô sơn.')
  const tour=greet(g,'furniture'),got=fee(g,job,job.stars,job.fast)+tour
  g.coins+=got;g.earned+=got;g.crafted++;g.xp+=[5,11,24][job.size]+job.stars
  g.jobs=g.jobs.filter(c=>c!==job)
  g.history=[{source:job.source,stars:job.stars,gain:got},...g.history].slice(0,6)
  return 'Đã giao '+sources[job.source][4].toLowerCase()+' · +'+got+' xu'+(tour?' · có khách du lịch':'')
 }
 if(d.op==='collect'){
  const got=rent(g,counts)
  check(got>0,'Chưa có tiền thuê mới.')
  for(const [k,v] of Object.entries(g.decor)){const past=Math.max(0,(counts[k]||0)-v.seen);v.seen+=past-past%praise[k][0]}
  g.coins+=got;g.earned+=got;g.rented+=got
  return 'Đã thu '+got+' xu tiền thuê nội thất.'
 }
 if(d.op==='learn'){
  const v=Number.isInteger(d.k)&&models[d.k]
  check(v,'Chọn một mẫu.')
  check(!model,'Mẫu này đã mở.')
  check(level(g)>=v[3],'Cần xưởng cấp '+v[3]+'.')
  pay(v[2]);g.models[d.k]={step:0,paint:7,decal:0}
  return 'Đã mở mẫu '+v[1]+'.'
 }
 if(d.op==='glue'){
  check(model?.step===1,'Hãy xẻ gỗ cho mẫu này trước.')
  use(g,glueNeed(d.k));Object.assign(model,{step:2,at:now,until:now+glueTime})
  return models[d.k][1]+' đã dán keo, chờ khô.'
 }
 if(d.op==='paint'){
  check(model&&(model.step===3||model.step===2&&now>=model.until),'Keo chưa khô.')
  check(Number.isInteger(d.paint)&&paints[d.paint]&&Number.isInteger(d.decal)&&decals[d.decal],'Chọn màu sơn và hình dán.')
  use(g,paintNeed)
  const first=model.step===2
  Object.assign(model,{step:3,paint:d.paint,decal:d.decal})
  if(first)g.xp+=14+4*d.k
  return first?models[d.k][1]+' đã vào phòng trưng bày, tiền công tăng thêm 3%!':'Đã sơn lại '+models[d.k][1]+'.'
 }
 check(d.op==='upgrade','Thao tác không hợp lệ.')
 check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
 const price=upgrades[d.key][3][g.up[d.key]]
 check(price,'Hạng mục này đã tối đa.')
 pay(price);g.up[d.key]++
 return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
}
