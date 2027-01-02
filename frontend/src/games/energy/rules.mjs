import {greet} from '../airport/visit.mjs'
export const minute=60000,slotTime=10*minute
export const slot=now=>Math.floor(now/slotTime)
export const skies=[['☀️','Nắng'],['⛅','Mây'],['🌧️','Mưa'],['🌬️','Gió']]
// Trạm phát: biểu tượng, tên, giá xây, cấp mở, số điện mỗi 10 phút khi nắng, mây, mưa, gió, có chạy ban đêm.
export const plants={
 sun:['☀️','Pin mặt trời',60,1,[8,4,1,5],false],
 wind:['🌀','Cối xay gió',90,1,[2,3,4,9],true],
 bio:['🍂','Lò khí sinh học',120,2,[7,7,7,7],true],
 water:['💧','Đập nước nhỏ',150,3,[3,4,9,3],true],
 earth:['🌋','Trạm địa nhiệt',420,5,[8,8,8,8],true]
}
export const plots=9,topLv=3
// Nơi cần nối điện: biểu tượng, tên, đường dẫn, số việc sinh ra một khu, tiền công.
export const sources={
 home:['🏘️','Khu phố','',0,8],
 farm:['🌾','Nông trại','nong-trai-vui-ve',24,14],
 factory:['🏭','Nhà máy','quan-ly-nha-may-che-bien',4,16],
 freight:['🚚','Vận chuyển','van-chuyen-hang-hoa',3,16],
 bistro:['🍜','Nhà hàng','nha-hang-hanh-phuc',6,15],
 market:['🛒','Siêu thị','quan-ly-sieu-thi',5,15],
 port:['⚓','Cảng biển','quan-ly-cang-bien',2,20],
 tailor:['🧵','Xưởng may','xuong-may-hanh-phuc',3,16],
 recycle:['♻️','Tái chế','nha-may-tai-che',2,16],
 town:['🏡','Thị trấn','thi-tran-hanh-phuc',15,16]
}
// Cấp điện cho cơ sở trong chuỗi: số điện, số lượt có tác dụng, tác dụng.
export const gives={
 farm:['🌾','Nông trại',12,8,'nhà kính sáng đèn, cây lớn nhanh hơn 20%'],
 factory:['🏭','Nhà máy',15,8,'mẻ chạy nhanh hơn 20%'],
 freight:['🚚','Vận chuyển',12,6,'xe tải điện chạy nhanh hơn 20%'],
 bistro:['🍜','Nhà hàng',10,12,'đèn lung linh, khách trả thêm 3 xu'],
 market:['🛒','Siêu thị',10,10,'tủ mát chạy êm, mỗi hóa đơn thêm 3 xu'],
 port:['⚓','Cảng biển',20,2,'cần cẩu điện, chuyến tàu thêm 10% tiền'],
 tailor:['🧵','Xưởng may',14,4,'mẻ may nhanh hơn 20%'],
 recycle:['♻️','Tái chế',12,6,'máy tái chế nhanh hơn 20%'],
 town:['🏡','Thị trấn',20,30,'phố sáng đèn, dân vui thêm 5%']
}
export const upgrades={
 cell:['🔋','Pin trữ điện','Trữ được nhiều điện hơn',[90,240,520]],
 blade:['⚙️','Máy phát tốt','Mọi trạm phát thêm 15% điện',[120,300,600]],
 wire:['🧰','Dây điện tốt','Tiền công nối điện tăng 8%',[100,240,520]],
 van:['🛻','Xe thợ điện','Mỗi nơi chờ thêm được 1 khu',[120,300]],
 cap:['⛑️','Thợ điện già','Thêm 1 lần gợi ý mỗi khu',[80,200,400]],
 seal:['🧽','Chổi tự lau','Trạm phát lâu bám bụi hơn 1 giờ',[110,280]]
}
// Phố đèn: đổi đốm sáng lấy đèn trang trí, mỗi món cộng 2% tiền công.
export const lamps=[
 ['🏮','Dây đèn lồng',25],['💡','Cột đèn nấm',50],['⛲','Đài phun nước sáng',90],['🎄','Cây thông nhấp nháy',140],
 ['🎠','Vòng ngựa gỗ',210],['🎡','Vòng quay đèn màu',300],['🗼','Tháp ánh sáng',420],['🎆','Pháo hoa điện',600]
]
export const clients=['Rạp xiếc Mặt Trăng','Trường Mầm Non','Bệnh viện Gấu Bông','Ga tàu lượn','Xưởng kem Tuyết','Đài thiên văn']
export const fuelPrice=8,fuelRoom=40
export const level=g=>1+Math.floor(Math.sqrt(g.xp/20))
export const nextXp=lv=>20*lv**2
// Điện và nhiên liệu lưu theo phần mười để tính được từng phút.
export const room=g=>[60,110,180,300][g.up.cell]
export const charge=g=>Math.floor(g.cell/10)
export const fuel=g=>Math.ceil(g.fuel/10)
export const openPlots=g=>Math.min(plots,3+level(g))
export const hints=g=>1+g.up.cap
export const waiting=g=>2+g.up.van
export const orderCount=pop=>2+Number(pop>0)+Number(pop>=30)
export const dustTime=g=>(2+g.up.seal)*60*minute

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

// ----- Trời, giá điện và trạm phát -----
export const sky=now=>dice(slot(now)*41+3)(4)
// Mỗi giờ có 20 phút ban đêm, lúc đó giá điện cao hơn 1 xu.
export const night=now=>slot(now)%6>=4
export const price=now=>[1,2,2,2,3,3][dice(slot(now)*53+7)(6)]+Number(night(now))
export const dusty=(g,p,now)=>now-p.clean>=dustTime(g)
// Số điện một trạm làm được trong 10 phút, cũng là số phần mười điện mỗi phút.
export function output(g,p,now){
 const [,,,,rates,dark]=plants[p.kind]
 if(!dark&&night(now)||p.kind==='bio'&&g.fuel<=0)return 0
 return Math.round(rates[sky(now)]*[1,1.6,2.4][p.lv-1]*(1+.15*g.up.blade)*(1+.04*(g.wing||0))*(g.care>now?1.08:1)*(dusty(g,p,now)?.5:1))
}
export const power=(g,now)=>g.plants.reduce((s,p)=>s+(p?output(g,p,now):0),0)
// Chạy bù từng phút, nhiều nhất một ngày. Pin đầy thì trạm nghỉ và không đốt nhiên liệu.
export function advance(g,now){
 const steps=Math.floor((now-g.at)/minute),full=room(g)*10
 if(steps<=0)return g
 for(let k=Math.max(0,steps-1440);k<steps&&g.cell<full;k++){
  const t=g.at+k*minute,made=power(g,t),burn=g.plants.filter(p=>p?.kind==='bio').length
  g.cell=Math.min(full,g.cell+made);g.fuel=Math.max(0,g.fuel-burn)
 }
 g.at+=steps*minute
 return g
}
const gain=(g,n)=>{g.cell=Math.min(room(g)*10,g.cell+n*10)}
export function spend(g,n){
 check(whole(n,999)&&charge(g)>=n,'Pin chưa đủ điện.')
 g.cell-=n*10
}
export function addFuel(g,n){
 check(whole(n,fuelRoom)&&fuel(g)+n<=fuelRoom,'Kho nhiên liệu không đủ chỗ.')
 g.fuel+=n*10
}

function makeOrder(g,seed){
 const roll=dice(seed),need=8+roll(8)+Math.min(40,level(g)*3)
 return {seed,who:roll(clients.length),need,pay:Math.round(need*(3.2+roll(3)*.4))+5}
}
export function fresh(seed,now){
 const g={coins:0,rev:0,xp:0,at:now,cell:300,fuel:0,plants:Array(plots).fill(null),up:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),
  seen:{},job:null,orders:[],serial:0,lit:0,sold:0,spark:0,lamps:[],earned:0,skip:0,history:[]}
 g.plants[0]={kind:'sun',lv:1,clean:now}
 g.orders=Array.from({length:4},(_,k)=>makeOrder(g,seed+k*977))
 return g
}

// ----- Khu cần nối điện đến từ việc thật của từng trò -----
// Nhận dữ liệu các trò, trò chưa mở là null. Việc của thị trấn tính theo phút.
export const tally=(s,now)=>({farm:s.farm?.xp||0,factory:s.factory?.made||0,freight:s.freight?.done||0,bistro:s.bistro?.served||0,
 market:s.market?.customers||0,port:s.port?.sent||0,tailor:s.tailor?.sewn||0,recycle:s.recycle?.loads||0,
 town:s.town?s.town.tick+Math.max(0,Math.floor((now-s.town.at)/minute)):0})
export const pending=(g,counts,key)=>key==='home'?1:Math.max(0,Math.min(waiting(g),Math.floor(((counts[key]||0)-(g.seen[key]||0))/sources[key][3])))

// ----- Bảng dây điện -----
// Mỗi ô có hướng nối viết bằng bit: 1 lên, 2 phải, 4 xuống, 8 trái.
export const turn=(m,n=1)=>{for(let k=0;k<(n&3);k++)m=(m<<1|m>>3)&15;return m}
export const near=(n,i,d)=>d===0?(i>=n?i-n:-1):d===1?(i%n<n-1?i+1:-1):d===2?(i<n*(n-1)?i+n:-1):i%n?i-1:-1
const cache=new Map()
// Bảng gồm cỡ, ô trạm điện, các ô nhà, ô vũng nước, hướng đúng, hướng lúc đầu và số lần xoay ít nhất.
export function board({seed,lv}){
 const id=seed+':'+lv
 if(cache.has(id))return cache.get(id)
 const n=lv<2?4:lv<5?5:6,want=n,wet=lv<3?0:Math.min(5,lv-1)
 let made
 for(let a=0;!made;a++){
  const roll=dice(seed*131+a*7919),water=new Set()
  while(water.size<wet)water.add(roll(n*n))
  const start=roll(n*n)
  if(water.has(start))continue
  const mask=Array(n*n).fill(0),trail=[start],used=new Set(trail)
  while(trail.length){
   const at=roll(2)?trail.length-1:roll(trail.length),i=trail[at],free=[0,1,2,3].filter(d=>{const j=near(n,i,d);return j>=0&&!used.has(j)&&!water.has(j)})
   if(!free.length){trail.splice(at,1);continue}
   const d=free[roll(free.length)],j=near(n,i,d)
   mask[i]|=1<<d;mask[j]|=1<<(d+2)%4;used.add(j);trail.push(j)
  }
  const leaf=i=>i!==start&&[1,2,4,8].includes(mask[i]),ends=mask.flatMap((_,i)=>leaf(i)?[i]:[])
  if(ends.length<want)continue
  const houses=[]
  while(houses.length<want)houses.push(ends.splice(roll(ends.length),1)[0])
  // Cắt các nhánh cụt không dẫn tới nhà nào.
  for(const end of ends)for(let i=end;leaf(i)&&!houses.includes(i);){
   const d=[1,2,4,8].indexOf(mask[i]),j=near(n,i,d)
   mask[i]=0;mask[j]&=~(1<<(d+2)%4);i=j
  }
  const wires=mask.flatMap((m,i)=>m&&i!==start&&!houses.includes(i)?[i]:[]),first=[...mask]
  for(const i of wires)first[i]=turn(mask[i],roll(4))
  const par=wires.reduce((s,i)=>{let k=0;while(turn(first[i],k)!==mask[i])k++;return s+k},0)
  if(par<want+1)continue
  const b={n,start,houses,water:[...water],wires,goal:mask,first,par}
  if(!flow(b,first).won)made=b
 }
 cache.set(id,made)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return made
}
// Điện chạy từ trạm qua các ô nối khớp nhau. Dây có điện chĩa vào vũng nước là chập.
export function flow(b,masks){
 const on=new Set([b.start]),list=[b.start],wet=new Set()
 for(const i of list)for(let d=0;d<4;d++)if(masks[i]&1<<d){
  const j=near(b.n,i,d)
  if(j<0)continue
  if(b.water.includes(j)){wet.add(j);continue}
  if(masks[j]&1<<(d+2)%4&&!on.has(j)){on.add(j);list.push(j)}
 }
 const lit=b.houses.filter(i=>on.has(i)).length
 return {on,wet,lit,won:lit===b.houses.length&&!wet.size}
}
export function play(b,moves){
 const masks=[...b.first]
 for(const i of moves)masks[i]=turn(masks[i])
 return masks
}
export const limit=job=>(15+board(job).wires.length*3.5)*1000
// Số lần xoay nhiều nhất để được 3 sao và 2 sao.
export const quota=b=>[Math.ceil(b.par*1.2)+1,b.par*2+2]
export const starsOf=(b,count)=>{const [three,two]=quota(b);return count<=three?3:count<=two?2:1}
export function judge(job,moves){
 const b=board(job)
 check(Array.isArray(moves)&&moves.length<=400&&moves.every(i=>b.wires.includes(i)),'Đường dây chưa hợp lệ.')
 check(flow(b,play(b,moves)).won,'Vẫn còn nhà chưa có điện.')
 return {stars:starsOf(b,moves.length),houses:b.houses.length,count:moves.length}
}
export const fee=(g,job,{stars,houses},fast)=>Math.round((sources[job.source][4]+houses*2+job.lv*2)*[0,.6,.8,1][stars]*(fast?1.25:1)*(1+.08*g.up.wire)*(1+.02*g.lamps.length))

export const growCost=p=>p.lv<topLv?Math.round(plants[p.kind][2]*1.4*p.lv):0
export const refund=p=>Math.round(plants[p.kind][2]*.5)
export function act(g,d,{now,seed,pop,counts}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 const earn=n=>{g.coins+=n;g.earned+=n}
 const plant=Number.isInteger(d.at)&&g.plants[d.at]
 if(d.op==='build'){
  check(typeof d.kind==='string'&&Object.hasOwn(plants,d.kind)&&plants[d.kind][3]<=level(g),'Chưa mở khóa trạm này.')
  check(Number.isInteger(d.at)&&d.at>=0&&d.at<openPlots(g)&&!plant,'Chọn một ô đất trống.')
  pay(plants[d.kind][2]);g.plants[d.at]={kind:d.kind,lv:1,clean:now}
  return 'Đã xây '+plants[d.kind][1].toLowerCase()+'.'
 }
 if(d.op==='grow'||d.op==='clean'||d.op==='remove'){
  check(plant,'Ô này chưa có trạm phát.')
  const name=plants[plant.kind][1].toLowerCase()
  if(d.op==='clean'){
   check(dusty(g,plant,now),'Trạm này vẫn sạch bóng.')
   plant.clean=now;g.xp+=2
   return 'Đã lau sạch '+name+', trạm lại chạy hết sức.'
  }
  if(d.op==='remove'){
   g.plants[d.at]=null;g.coins+=refund(plant)
   return 'Đã gỡ '+name+', nhận lại '+refund(plant)+' xu.'
  }
  const cost=growCost(plant)
  check(cost,'Trạm này đã lớn nhất.')
  pay(cost);plant.lv++;plant.clean=now
  return 'Đã nâng '+name+' lên cấp '+plant.lv+'.'
 }
 if(d.op==='fuel'){
  check(whole(d.count,fuelRoom),'Chọn số bánh nhiên liệu.')
  addFuel(g,d.count);pay(fuelPrice*d.count)
  return 'Đã mua '+d.count+' bánh nhiên liệu.'
 }
 if(d.op==='pick'){
  check(!g.job,'Hãy nối xong khu đang dở.')
  check(typeof d.source==='string'&&Object.hasOwn(sources,d.source),'Chọn nơi cần nối điện.')
  check(pending(g,counts,d.source)>0,'Nơi này chưa cần nối điện.')
  const per=sources[d.source][3]
  if(per)g.seen[d.source]=Math.max(g.seen[d.source]||0,counts[d.source]-(waiting(g)+1)*per+1)+per
  g.job={source:d.source,seed:++g.serial*7919+d.source.length*31,lv:level(g),fast:d.fast===true,at:now}
  return 'Thợ điện đã tới '+sources[d.source][1].toLowerCase()+'.'
 }
 if(d.op==='drop'){
  check(g.job,'Không có khu nào đang nối.')
  const {source}=g.job
  if(sources[source][3])g.seen[source]-=sources[source][3]
  g.job=null
  return 'Đã để khu này lại làm sau.'
 }
 if(d.op==='wire'){
  const j=g.job
  check(j,'Không có khu nào đang nối.')
  const r=judge(j,d.moves),fast=j.fast&&now-j.at<=limit(j)+2000,got=fee(g,j,r,fast)+greet(g,'energy'),before=level(g)
  earn(got);gain(g,r.stars*3);g.lit++;g.spark+=r.houses+r.stars;g.xp+=r.stars*2+r.houses
  g.job=null
  g.history=[{source:j.source,stars:r.stars,gain:got},...g.history].slice(0,6)
  if(level(g)>before)g.orders=g.orders.map((o,k)=>k?makeOrder(g,seed+k*977):o)
  return r.stars+' sao · '+r.houses+' nhà sáng đèn'+(fast?' · kịp giờ':'')+' · +'+got+' xu'
 }
 if(d.op==='sell'){
  spend(g,d.count)
  const got=price(now)*d.count
  earn(got);g.sold+=d.count
  return 'Đã bán '+d.count+' số điện · +'+got+' xu'
 }
 if(d.op==='order'||d.op==='skip'){
  const at=g.orders.slice(0,orderCount(pop)).findIndex(o=>o.seed===d.order),o=g.orders[at]
  check(at>=0,'Hợp đồng này không còn nữa.')
  if(d.op==='skip'){
   check(now>=g.skip,'Chờ một chút rồi đổi hợp đồng khác.')
   g.orders[at]=makeOrder(g,seed);g.skip=now+15000
   return 'Đã nhận hợp đồng mới.'
  }
  spend(g,o.need);earn(o.pay);g.sold+=o.need;g.xp+=4;g.orders[at]=makeOrder(g,seed)
  return clients[o.who]+' trả '+o.pay+' xu'
 }
 if(d.op==='lamp'){
  const v=Number.isInteger(d.k)&&lamps[d.k]
  check(v&&!g.lamps.includes(d.k),'Chọn món chưa có trên phố.')
  check(g.spark>=v[2],'Chưa đủ đốm sáng. Hãy nối thêm điện.')
  g.spark-=v[2];g.lamps.push(d.k)
  return 'Đã thắp '+v[1].toLowerCase()+'.'
 }
 check(d.op==='upgrade','Thao tác không hợp lệ.')
 check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
 const cost=upgrades[d.key][3][g.up[d.key]]
 check(cost,'Hạng mục này đã tối đa.')
 pay(cost);g.up[d.key]++
 return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
}
