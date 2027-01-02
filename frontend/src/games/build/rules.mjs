import {greet} from '../airport/visit.mjs'
import {firstGreen} from '../tailor/clothes.mjs'

export const minute=60000,slotTime=10*minute
export const slot=now=>Math.floor(now/slotTime)
// Vật liệu: biểu tượng, tên, giá gốc.
export const mats=[['🪵','Gỗ',6],['🧱','Gạch',7],['🪨','Xi măng',8],['🔩','Thép',12],['🪟','Kính',10]]
// Nơi đặt xây: biểu tượng, tên, đường dẫn, số việc sinh ra một đơn, tên công trình, vật liệu cỡ nhỏ.
export const sources={
 home:['🏘️','Khu phố','',0,'Nhà chòi',[0,0,0,0,0]],
 farm:['🌾','Nông trại','nong-trai-vui-ve',24,'Chuồng gà',[3,2,0,0,0]],
 factory:['🏭','Nhà máy','quan-ly-nha-may-che-bien',4,'Nhà kho',[0,2,1,1,0]],
 freight:['🚚','Vận chuyển','van-chuyen-hang-hoa',3,'Nhà để xe',[1,1,1,1,0]],
 bistro:['🍜','Nhà hàng','nha-hang-hanh-phuc',6,'Hiên ăn',[2,1,0,0,1]],
 market:['🛒','Siêu thị','quan-ly-sieu-thi',5,'Gian hàng',[0,2,1,0,1]],
 port:['⚓','Cảng biển','quan-ly-cang-bien',2,'Hải đăng',[1,0,1,2,0]],
 tailor:['🧵','Xưởng may','xuong-may-hanh-phuc',3,'Phòng thử đồ',[2,0,1,0,1]],
 recycle:['♻️','Tái chế','nha-may-tai-che',2,'Nhà phân loại',[0,3,1,0,0]],
 energy:['⚡','Năng lượng','de-che-nang-luong',2,'Trạm điện',[0,1,1,2,0]],
 garage:['🚗','Gara','gara-o-to',2,'Trạm rửa xe',[0,1,1,1,1]],
 airport:['✈️','Sân bay','quan-ly-san-bay',2,'Nhà ga nhỏ',[1,0,1,2,0]],
 furniture:['🪑','Nội thất','xuong-noi-that',2,'Phòng trưng bày',[2,1,0,0,2]],
 town:['🏡','Thị trấn','thi-tran-hanh-phuc',15,'Nhà văn hóa',[1,2,1,0,1]]
}
// Cỡ công trình: tên, cấp mở, hệ số vật liệu, phút làm móng (hoàn thiện cũng bằng vậy), tiền công.
export const sizes=[['Nhỏ',1,1,2,20],['Vừa',3,2,5,44],['Lớn',5,4,12,92]]
// Mở rộng cơ sở trong chuỗi, giữ mãi, ba tầng: biểu tượng, tên, vật liệu tầng đầu, tác dụng mỗi tầng.
export const wings={
 farm:['🌾','Nông trại',[6,4,2,0,4],'nhà kính mới, cây lớn nhanh hơn 4%'],
 factory:['🏭','Nhà máy',[0,7,4,4,0],'thêm dây chuyền, mẻ nhanh hơn 4%'],
 freight:['🚚','Vận chuyển',[2,4,6,4,0],'bãi xe rộng, xe chạy nhanh hơn 4%'],
 bistro:['🍜','Nhà hàng',[8,3,0,0,5],'hiên đẹp, khách trả thêm 1 xu'],
 market:['🛒','Siêu thị',[2,6,4,0,5],'gian hàng mới, hóa đơn thêm 1 xu'],
 port:['⚓','Cảng biển',[0,2,6,6,0],'cầu tàu mới, chuyến tàu thêm 3% tiền'],
 tailor:['🧵','Xưởng may',[8,3,2,0,4],'phòng may sáng, mẻ may nhanh hơn 4%'],
 recycle:['♻️','Tái chế',[0,9,4,2,0],'nhà xưởng mới, máy nhanh hơn 4%'],
 energy:['⚡','Năng lượng',[0,3,5,6,0],'đế trạm vững, thêm 4% điện'],
 garage:['🚗','Gara',[0,4,5,4,2],'khoang sơn rộng, xe khô nhanh hơn 4%'],
 airport:['✈️','Sân bay',[1,3,6,5,0],'đường băng dài, chuyến bay nhanh hơn 4%'],
 furniture:['🪑','Nội thất',[7,3,2,0,4],'xưởng rộng, sơn khô nhanh hơn 4%'],
 town:['🏡','Thị trấn',[4,6,4,1,3],'quảng trường đẹp, dân vui thêm 2%']
}
export const topWing=3
export const wingNeed=(key,lv)=>wings[key][2].map(n=>n*[1,2,4][lv])
export const wingLevel=lv=>[1,3,5][lv]
// Hàng thật của Nhà máy tái chế đổi thành vật liệu: mã hàng, loại vật liệu, số phần.
export const swaps=[[firstGreen+4,1,8],[firstGreen+2,3,4],[firstGreen+3,4,4]]
export const upgrades={
 crane:['🏗️','Cần cẩu','Làm móng và hoàn thiện nhanh hơn 10%',[110,280,560]],
 team:['👷','Đội thợ','Thêm 1 công trường cùng lúc',[140,420]],
 store:['🏚️','Kho vật liệu','Chứa được nhiều vật liệu hơn',[90,240,500]],
 deal:['🤝','Mối quen','Mua vật liệu rẻ hơn 5%',[100,260,520]],
 name:['🏅','Danh tiếng','Tiền công tăng 8%',[120,300,600]],
 eye:['📐','Thước kiến trúc','Thêm 1 lần gợi ý mỗi bản vẽ',[80,200]]
}
export const clients=['Gấu Kiến Trúc','Trường Mầm Non','Cô Thỏ Tiệm Bánh','Thư viện Mây','Rạp chiếu bóng Cú Mèo','Bệnh viện Gấu Bông']
export const level=g=>1+Math.floor(Math.sqrt(g.xp/20))
export const nextXp=lv=>20*lv**2
export const room=g=>[40,70,120,200][g.up.store]
export const yards=g=>2+g.up.team
export const hints=g=>1+g.up.eye
export const tenderCount=pop=>1+Number(pop>0)+Number(pop>=30)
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
export const price=(k,now)=>Math.max(1,mats[k][2]+[-2,-1,0,0,1,2][dice(slot(now)*61+k*977+11)(6)])
export const cost=(g,k,count,now)=>Math.ceil(price(k,now)*count*(1-.05*g.up.deal))
export const need=(source,size)=>sources[source][5].map(n=>n*sizes[size][2])
export const enough=(g,list)=>list.every((n,k)=>g.bag[k]>=n)
function use(g,list){
 check(enough(g,list),'Kho chưa đủ vật liệu.')
 list.forEach((n,k)=>g.bag[k]-=n)
}
export function store(g,k,n){
 check(g.bag[k]+n<=room(g),'Kho vật liệu không đủ chỗ.')
 g.bag[k]+=n
}

// ----- Đơn đặt xây đến từ việc thật của từng trò -----
export const tally=(s,now)=>({farm:s.farm?.xp||0,factory:s.factory?.made||0,freight:s.freight?.done||0,bistro:s.bistro?.served||0,
 market:s.market?.customers||0,port:s.port?.sent||0,tailor:s.tailor?.sewn||0,recycle:s.recycle?.loads||0,energy:s.energy?.lit||0,garage:s.garage?.fixed||0,airport:s.airport?.flown||0,furniture:s.furniture?.crafted||0,
 town:s.town?s.town.tick+Math.max(0,Math.floor((now-s.town.at)/minute)):0})
export const pending=(g,counts,key)=>key==='home'?1:Math.max(0,Math.min(waitMax,Math.floor(((counts[key]||0)-(g.seen[key]||0))/sources[key][3])))

// ----- Bản vẽ: dựng khối sao cho nhìn từ trước và từ bên phải đúng hình -----
// front là độ cao mỗi cột, side là độ cao mỗi hàng, cây là ô không xây được.
export const views=(n,cells)=>({front:Array.from({length:n},(_,x)=>Math.max(...cells.filter((_,i)=>i%n===x))),side:Array.from({length:n},(_,y)=>Math.max(...cells.slice(y*n,y*n+n)))})
const cache=new Map()
export function plan({seed,size,trees}){
 const id=[seed,size,trees].join()
 if(cache.has(id))return cache.get(id)
 const n=size+3,top=size+3
 let made
 for(let a=0;!made;a++){
  const roll=dice(seed*131+a*7919),wood=new Set()
  while(wood.size<trees)wood.add(roll(n*n))
  const cells=Array.from({length:n*n},(_,i)=>wood.has(i)?0:roll(3)?1+roll(top):0),{front,side}=views(n,cells)
  if([...front,...side].includes(0)||new Set(front).size<2||new Set(side).size<2)continue
  const best=solve(n,front,side,wood)
  made={n,top,front,side,trees:[...wood],best,par:best.reduce((s,v)=>s+v,0)}
 }
 cache.set(id,made)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return made
}
// Ít khối nhất: mỗi độ cao ghép được càng nhiều cặp hàng và cột vào chung một ô càng tốt.
function solve(n,front,side,wood){
 const cells=Array(n*n).fill(0),all=[...Array(n).keys()]
 for(const h of new Set([...front,...side])){
  const rows=all.filter(y=>side[y]===h),cols=all.filter(x=>front[x]===h),pair={}
  const seek=(y,seen)=>cols.some(x=>{
   if(seen.has(x)||wood.has(y*n+x))return false
   seen.add(x)
   if(pair[x]!==undefined&&!seek(pair[x],seen))return false
   pair[x]=y
   return true
  })
  for(const y of rows)seek(y,new Set())
  const done=new Set(Object.values(pair))
  for(const [x,y] of Object.entries(pair))cells[y*n+Number(x)]=h
  for(const y of rows)if(!done.has(y))cells[y*n+all.find(x=>front[x]>=h&&!wood.has(y*n+x))]=h
  for(const x of cols)if(pair[x]===undefined)cells[all.find(y=>side[y]>=h&&!wood.has(y*n+x))*n+x]=h
 }
 return cells
}
export const fits=(p,cells)=>{const v=views(p.n,cells);return v.front.every((h,k)=>h===p.front[k])&&v.side.every((h,k)=>h===p.side[k])}
export const quota=p=>[p.par,p.par+Math.ceil(p.par*.3)]
export const starsOf=(p,count)=>{const [three,two]=quota(p);return count<=three?3:count<=two?2:1}
export const limit=p=>(30+p.par*4)*1000
export function judge(draft,cells){
 const p=plan(draft)
 check(Array.isArray(cells)&&cells.length===p.n*p.n&&cells.every((h,i)=>Number.isInteger(h)&&h>=0&&h<=p.top&&!(h&&p.trees.includes(i))),'Bản vẽ chưa hợp lệ.')
 check(fits(p,cells),'Khối nhà chưa khớp bản vẽ.')
 const count=cells.reduce((s,v)=>s+v,0)
 return {count,stars:starsOf(p,count)}
}

// ----- Công trường: làm móng, dựng khối theo bản vẽ, hoàn thiện rồi bàn giao -----
export const albumKey=s=>s.source+s.size
export const phase=(s,now)=>s.step==='base'?now<s.until?'base':'plan':now<s.until?'trim':'done'
export const span=(g,size,now=0)=>Math.round(sizes[size][3]*minute*(1-.1*g.up.crane)*(now&&g.care>now?.88:1))
export const worth=list=>list.reduce((a,n,k)=>a+n*mats[k][2],0)
// Khách trả lại tiền vật liệu thêm 10% cộng tiền công. Sao chỉ tính trên tiền công.
export const fee=(g,s,stars=3,fast=false)=>Math.round(worth(s.used||need(s.source,s.size))*1.1+sizes[s.size][4]*(s.source==='home'?.7:1)*(s.who===undefined?1:1.3)*[0,.6,.8,1][stars]*(fast?1.25:1)*(1+.08*g.up.name)*(1+.01*Object.keys(g.album).length))
function makeTender(g,seed){
 const roll=dice(seed),keys=Object.keys(sources).slice(1),lv=level(g)
 return {seed,who:roll(clients.length),source:keys[roll(keys.length)],size:roll(lv<3?1:lv<5?2:3)}
}
export const tenderNeed=o=>need(o.source,o.size).map(n=>Math.ceil(n*1.5))
export function fresh(seed,now){
 const g={coins:0,rev:0,xp:0,at:now,bag:[10,10,5,3,4],sites:[],up:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),
  seen:{},open:null,orders:[],serial:0,built:0,bricks:0,album:{},earned:0,skip:0,history:[]}
 g.orders=Array.from({length:3},(_,k)=>makeTender(g,seed+k*977))
 return g
}

export function act(g,d,{now,seed,pop,counts}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 const site=g.sites.find(s=>s.id===d.id)
 const begin=(source,size,used,extra={})=>{
  check(g.sites.length<yards(g),'Các công trường đều đang bận.')
  use(g,used)
  const id=++g.serial,lv=level(g)
  g.sites.push({id,source,size,used,step:'base',at:now,until:now+span(g,size,now),draft:{seed:id*7919+source.length*31,size,trees:lv<2?0:Math.min(size+2,lv-1)},...extra})
  return 'Đội thợ đã bắt đầu làm móng.'
 }
 if(d.op==='buy'){
  check(Number.isInteger(d.k)&&mats[d.k]&&whole(d.count,room(g)),'Chọn vật liệu và số lượng.')
  const c=cost(g,d.k,d.count,now)
  check(g.coins>=c,'Ví chung chưa đủ xu.')
  store(g,d.k,d.count);pay(c)
  return 'Đã mua '+d.count+' '+mats[d.k][1].toLowerCase()+'.'
 }
 if(d.op==='start'){
  check(typeof d.source==='string'&&Object.hasOwn(sources,d.source),'Chọn nơi cần xây.')
  check(Number.isInteger(d.size)&&sizes[d.size]&&sizes[d.size][1]<=level(g),'Chưa mở khóa cỡ công trình này.')
  check(d.source!=='home'||d.size===0,'Khu phố chỉ xây cỡ nhỏ.')
  check(pending(g,counts,d.source)>0,'Nơi này chưa cần xây thêm.')
  const text=begin(d.source,d.size,need(d.source,d.size)),per=sources[d.source][3]
  if(per)g.seen[d.source]=Math.max(g.seen[d.source]||0,counts[d.source]-(waitMax+1)*per+1)+per
  return text
 }
 if(d.op==='order'||d.op==='skip'){
  const at=g.orders.slice(0,tenderCount(pop)).findIndex(o=>o.seed===d.order),o=g.orders[at]
  check(at>=0,'Gói thầu này không còn nữa.')
  if(d.op==='skip'){
   check(now>=g.skip,'Chờ một chút rồi đổi gói thầu khác.')
   g.orders[at]=makeTender(g,seed);g.skip=now+15000
   return 'Đã nhận gói thầu mới.'
  }
  const text=begin(o.source,o.size,tenderNeed(o),{who:o.who})
  g.orders[at]=makeTender(g,seed)
  return 'Trúng thầu! '+text
 }
 if(d.op==='draw'){
  check(!g.open,'Hãy dựng xong bản vẽ đang mở.')
  check(site&&phase(site,now)==='plan','Công trình này chưa tới lúc dựng khối.')
  g.open={id:site.id,at:now,fast:d.fast===true}
  return 'Đã mở bản vẽ.'
 }
 if(d.op==='later'){
  check(g.open,'Không có bản vẽ nào đang mở.')
  g.open=null
  return 'Đã cất bản vẽ, lúc khác dựng tiếp.'
 }
 if(d.op==='plan'){
  const s=g.open&&g.sites.find(v=>v.id===g.open.id)
  check(s,'Không có bản vẽ nào đang mở.')
  const r=judge(s.draft,d.cells)
  Object.assign(s,{step:'trim',stars:r.stars,fast:g.open.fast&&now-g.open.at<=limit(plan(s.draft))+2000,at:now,until:now+span(g,s.size,now)})
  g.bricks+=r.count;g.open=null
  return r.stars+' sao · khối nhà đã dựng xong, thợ đang sơn và lợp mái.'
 }
 if(d.op==='hand'){
  check(site&&phase(site,now)==='done','Công trình này chưa xong.')
  const got=fee(g,site,site.stars,site.fast)+greet(g,'build'),key=albumKey(site)
  g.coins+=got;g.earned+=got;g.built++;g.xp+=[5,11,24][site.size]+site.stars
  const first=!g.album[key]
  g.album[key]=Math.max(g.album[key]||0,site.stars)
  g.sites=g.sites.filter(s=>s!==site)
  g.history=[{source:site.source,stars:site.stars,gain:got},...g.history].slice(0,6)
  return 'Đã bàn giao '+sources[site.source][4].toLowerCase()+' · +'+got+' xu'+(first?' · thêm một công trình vào Khu mẫu':'')
 }
 check(d.op==='upgrade','Thao tác không hợp lệ.')
 check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
 const price=upgrades[d.key][3][g.up[d.key]]
 check(price,'Hạng mục này đã tối đa.')
 pay(price);g.up[d.key]++
 return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
}
// Xây thêm một tầng cho cơ sở trong chuỗi, trả về tầng mới.
export function raise(g,key,lv){
 check(lv<topWing,'Cơ sở này đã xây tới tầng cao nhất.')
 check(level(g)>=wingLevel(lv),'Cần công ty cấp '+wingLevel(lv)+'.')
 use(g,wingNeed(key,lv))
 g.xp+=8*(lv+1)
 return lv+1
}
