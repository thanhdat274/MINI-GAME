import {greet} from '../airport/visit.mjs'
import {greens,firstGreen,isGreen,wares} from '../tailor/clothes.mjs'
export {greens,firstGreen,wares}


export const minute=60000,slotTime=10*minute
// Thùng phân loại: biểu tượng, tên, màu sáng, màu tối, cấp mở. Thùng nguy hại chỉ để xử lý an toàn, không tái chế.
export const bins=[
 ['🍂','Hữu cơ','#8fce5f','#4f8f3a',1],['📰','Giấy','#7fc3f2','#3f7fb5',1],['🧴','Nhựa','#ffd35c','#cf9526',1],['🥫','Kim loại','#c3cbd6','#78849a',1],
 ['🫙','Thủy tinh','#8fe3d4','#3f9c8c',2],['🧦','Vải vụn','#f7a8cf','#bb5f8f',3],['☣️','Nguy hại','#ff8a72','#bd4535',1]
]
export const hazard=6
// Mỗi món rác: tên, các phần sau khi tháo, có thể bị bẩn. Món nhiều phần phải tháo rời trước khi bỏ.
export const trash=[
 ['Vỏ chuối',[0]],['Lõi táo',[0]],['Xương cá',[0]],['Lá khô',[0]],['Vỏ trứng',[0]],
 ['Báo cũ',[1]],['Thùng giấy',[1]],['Ly giấy',[1]],
 ['Chai nhựa',[2],1],['Hộp nhựa',[2],1],['Túi ni lông',[2]],
 ['Lon nước',[3],1],['Hộp thiếc',[3],1],['Thìa cong',[3]],
 ['Chai thủy tinh',[4],1],['Hũ mứt',[4],1],
 ['Tất lẻ đôi',[5]],['Áo rách',[5]],
 ['Pin cũ',[6]],['Bóng đèn',[6]],['Bình xịt',[6]],
 ['Hộp sữa kèm ống hút',[1,2]],['Trà sữa còn trân châu',[2,0]],['Ô tô đồ chơi chạy pin',[2,6]],['Hũ thủy tinh nắp sắt',[4,3]],['Hộp quà buộc nơ vải',[1,5]]
]
// Nơi gom rác: biểu tượng, tên, đường dẫn, số việc sinh ra một chuyến, tiền gom, loại rác hay gặp.
export const sources={
 home:['🏘️','Khu phố','',0,8,[0,1,2,3]],
 farm:['🌾','Nông trại','nong-trai-vui-ve',24,14,[0,0,0,2]],
 factory:['🏭','Nhà máy','quan-ly-nha-may-che-bien',4,16,[0,1,3,3]],
 freight:['🚚','Vận chuyển','van-chuyen-hang-hoa',3,16,[1,1,2,3]],
 bistro:['🍜','Nhà hàng','nha-hang-hanh-phuc',6,15,[0,0,4,3]],
 market:['🛒','Siêu thị','quan-ly-sieu-thi',5,15,[1,1,2,2]],
 port:['⚓','Cảng biển','quan-ly-cang-bien',2,20,[1,3,3,2]],
 tailor:['🧵','Xưởng may','xuong-may-hanh-phuc',3,16,[5,5,5,1]],
 town:['🏡','Thị trấn','thi-tran-hanh-phuc',15,16,[0,2,4,1]]
}
// Công thức: nguyên liệu theo mã thùng, số giây mỗi món, cấp mở. Thứ tự trùng với `greens`.
export const recipes=[
 [[[0,4]],30,1],[[[1,3]],28,1],[[[3,3]],45,2],[[[4,3]],40,2],[[[2,3],[1,1]],45,3],[[[5,2],[2,1]],50,3]
]
// Hàng xanh tặng cơ sở trong chuỗi: món, số lượng, số lượt có tác dụng, tác dụng.
export const gives={
 farm:['🌾','Nông trại',0,2,8,'cây gieo lớn nhanh hơn 35%'],
 factory:['🏭','Nhà máy',2,2,8,'mẻ chạy nhanh hơn 25%'],
 freight:['🚚','Vận chuyển',2,1,6,'xe chạy nhanh hơn 30%'],
 bistro:['🍜','Nhà hàng',3,2,12,'khách trả thêm 4 xu'],
 market:['🛒','Siêu thị',1,2,10,'mỗi hóa đơn thêm 4 xu'],
 port:['⚓','Cảng biển',1,3,2,'chuyến tàu thêm 15% tiền'],
 town:['🏡','Thị trấn',4,2,30,'phố sạch, dân vui thêm 6%']
}
export const upgrades={
 press:['♻️','Máy tái chế','Thêm 1 máy chạy cùng lúc',[150,400]],
 motor:['⚡','Mô-tơ êm','Máy chạy nhanh hơn 20%',[90,220,480]],
 scale:['⚖️','Cân điện tử','Tiền gom rác tăng 8%',[100,240,520]],
 truck:['🚛','Xe gom rác','Mỗi nơi chờ thêm được 1 chuyến',[120,300]],
 shed:['🏚️','Kho thành phẩm','Chứa được nhiều hàng hơn',[70,190,450]],
 robot:['🤖','Robot chỉ đường','Thêm 1 lần gợi ý mỗi chuyến',[80,200,400]]
}
// Vườn xanh: đổi điểm xanh lấy đồ trang trí, mỗi món cộng 2% tiền gom.
export const garden=[
 ['🌷','Luống hoa lon thiếc',25],['🪑','Ghế gỗ pallet',50],['🛞','Xích đu lốp xe',90],['🐦','Nhà chim hộp sữa',140],
 ['🐟','Ao cá trong',210],['☀️','Mái pin mặt trời',300],['🌀','Cối xay gió',420],['🌈','Cầu vồng chai nhựa',600]
]
export const clients=['Cô giáo Họa Mi','Bác làm vườn','Quán cà phê Lá','Đội kiến trúc Nhí','Hội thủ công','Chú thợ sửa xe']
export const level=g=>1+Math.floor(Math.sqrt(g.xp/20))
export const nextXp=lv=>20*lv**2
export const room=g=>[40,80,160,320][g.up.shed]
export const held=g=>g.bag.reduce((a,b)=>a+b,0)
export const busy=g=>g.lines.reduce((a,v)=>a+v.count,0)
export const machines=g=>1+g.up.press
export const hints=g=>1+g.up.robot
export const waiting=g=>2+g.up.truck
export const orderCount=pop=>2+Number(pop>0)+Number(pop>=30)
export const slot=now=>Math.floor(now/slotTime)

const check=(ok,msg)=>{if(!ok)throw Error(msg)}
function dice(seed){
 let a=seed>>>0
 return n=>{
  a=a+0x6D2B79F5>>>0
  let t=Math.imul(a^a>>>15,1|a)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return Math.floor(((t^t>>>14)>>>0)/4294967296*n)
 }
}
function makeOrder(g,seed){
 const roll=dice(seed),open=recipes.flatMap((r,k)=>r[2]<=level(g)?[k]:[]),a=roll(open.length),two=open.length>2&&roll(2)
 const items=[open[a],...(two?[open[(a+1+roll(open.length-1))%open.length]]:[])].map(k=>[k,1+roll(3)+Math.min(3,Math.floor(level(g)/3))])
 return {seed,who:roll(clients.length),items,pay:Math.round(items.reduce((s,[k,n])=>s+greens[k][2]*n,0)*(1.5+roll(3)*.1))+5}
}
export function fresh(seed){
 const g={coins:0,rev:0,xp:0,raw:[4,3,0,0,0,0],bag:wares.map(()=>0),up:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),
  seen:{},job:null,lines:[],orders:[],serial:0,loads:0,right:0,leaf:0,garden:[],earned:0,skip:0,history:[]}
 g.orders=Array.from({length:4},(_,k)=>makeOrder(g,seed+k*977))
 return g
}

// ----- Rác đến từ việc thật của từng trò -----
// Nhận dữ liệu các trò, trò chưa mở là null. Rác thị trấn tính theo phút.
export const tally=(s,now)=>({farm:s.farm?.xp||0,factory:s.factory?.made||0,freight:s.freight?.done||0,bistro:s.bistro?.served||0,
 market:s.market?.customers||0,port:s.port?.sent||0,tailor:s.tailor?.sewn||0,town:s.town?s.town.tick+Math.max(0,Math.floor((now-s.town.at)/minute)):0})
export const pending=(g,counts,key)=>key==='home'?1:Math.max(0,Math.min(waiting(g),Math.floor(((counts[key]||0)-(g.seen[key]||0))/sources[key][3])))

// ----- Băng chuyền phân loại -----
const cache=new Map()
export function load({seed,lv,source}){
 const id=seed+':'+lv+':'+source
 if(cache.has(id))return cache.get(id)
 const roll=dice(seed^0x3c1e),open=k=>bins[k][4]<=lv,likes=sources[source][5].filter(open)
 const list=Array.from({length:10+Math.min(8,2*Math.floor(lv/2))},()=>{
  const r=roll(10)
  if(r===0)return {i:18+roll(3),dirty:false}
  if(r<3&&lv>1){
   const pool=trash.flatMap((v,i)=>v[1].length>1&&v[1].every(open)?[i]:[])
   return {i:pool[roll(pool.length)],dirty:false}
  }
  const all=bins.flatMap((_,k)=>k!==hazard&&open(k)?[k]:[]),kind=likes.length&&roll(10)<7?likes[roll(likes.length)]:all[roll(all.length)]
  const pool=trash.flatMap((v,i)=>v[1].length===1&&v[1][0]===kind?[i]:[]),i=pool[roll(pool.length)]
  return {i,dirty:!!trash[i][2]&&roll(5)<2}
 })
 cache.set(id,list)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return list
}
// Cách làm đúng viết gọn: w là rửa, s là tháo rời, số là mã thùng của từng phần.
export const answer=v=>(v.dirty?'w':'')+(trash[v.i][1].length>1?'s':'')+trash[v.i][1].join('')
export const limit=job=>(8+load(job).length*3.5)*1000
export const starsOf=(good,total)=>good>=total*.9?3:good>=total*.7?2:1
export function judge(job,moves){
 const list=load(job)
 check(Array.isArray(moves)&&moves.length===list.length&&moves.every(m=>typeof m==='string'&&/^w?s?[0-6]{1,2}$/.test(m)),'Chuyến rác chưa phân loại xong.')
 const got=bins.map(()=>0)
 let good=0
 list.forEach((v,k)=>{if(moves[k]===answer(v)){good++;for(const b of trash[v.i][1])got[b]++}})
 const stars=starsOf(good,list.length)
 if(stars===3)got.forEach((n,b)=>{if(n&&b!==hazard)got[b]++})
 return {got,good,total:list.length,stars}
}
export const fee=(g,job,{got,good,stars},fast)=>Math.round((sources[job.source][4]+good+got[hazard]*2+job.lv*2)*[0,.5,.8,1][stars]*(fast?1.25:1)*(1+.08*g.up.scale)*(1+.02*g.garden.length))

// ----- Máy và bán hàng -----
export const seconds=(g,k)=>Math.round(recipes[k][1]*.8**g.up.motor*(1-.04*(g.wing||0)))
export const most=(g,k)=>Math.min(...recipes[k][0].map(([b,n])=>Math.floor(g.raw[b]/n)))
export const trend=now=>dice(slot(now)*37+11)(greens.length)
export const shopPrice=(k,now)=>Math.round(greens[k][2]*(trend(now)===k?1.4:1))
const whole=(n,max)=>Number.isInteger(n)&&n>0&&n<=max
export function take(g,i,count){
 check(isGreen(i)&&whole(count,100)&&g.bag[i]>=count,'Kho tái chế không đủ món này.')
 g.bag[i]-=count
}
export function act(g,d,{now,seed,pop,counts}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 const earn=n=>{g.coins+=n;g.earned+=n}
 const known=Number.isInteger(d.k)&&recipes[d.k]&&recipes[d.k][2]<=level(g)
 if(d.op==='pick'){
  check(!g.job,'Hãy phân loại xong chuyến đang dở.')
  check(typeof d.source==='string'&&Object.hasOwn(sources,d.source),'Chọn nơi gom rác.')
  check(pending(g,counts,d.source)>0,'Nơi này chưa có rác để gom.')
  const per=sources[d.source][3]
  if(per)g.seen[d.source]=Math.max(g.seen[d.source]||0,counts[d.source]-(waiting(g)+1)*per+1)+per
  g.job={source:d.source,seed:++g.serial*7919+d.source.length*31,lv:level(g),fast:d.fast===true,at:now}
  return 'Xe chở rác từ '+sources[d.source][1].toLowerCase()+' đã về.'
 }
 if(d.op==='drop'){
  check(g.job,'Không có chuyến nào đang làm.')
  const {source}=g.job
  if(sources[source][3])g.seen[source]-=sources[source][3]
  g.job=null
  return 'Đã trả chuyến rác về chỗ cũ.'
 }
 if(d.op==='sort'){
  const j=g.job
  check(j,'Không có chuyến nào đang làm.')
  const r=judge(j,d.moves),fast=j.fast&&now-j.at<=limit(j)+2000,gain=fee(g,j,r,fast)+greet(g,'recycle'),before=level(g)
  r.got.forEach((n,b)=>{if(b!==hazard)g.raw[b]=Math.min(9999,g.raw[b]+n)})
  earn(gain);g.loads++;g.right+=r.good;g.leaf+=r.good;g.xp+=r.stars*2+Math.ceil(r.good/3)
  g.job=null
  g.history=[{source:j.source,stars:r.stars,gain},...g.history].slice(0,6)
  // Lên cấp có món mới thì khách cũng đổi đơn cho hợp.
  if(level(g)>before)g.orders=g.orders.map((o,k)=>k?makeOrder(g,seed+k*977):o)
  return r.stars+' sao · đúng '+r.good+'/'+r.total+(fast?' · kịp giờ':'')+' · +'+gain+' xu'
 }
 if(d.op==='run'){
  check(known,'Chưa mở khóa công thức này.')
  check(g.lines.length<machines(g),'Các máy đều đang chạy.')
  check(whole(d.count,10),'Mỗi mẻ từ 1 đến 10 món.')
  check(most(g,d.k)>=d.count,'Không đủ nguyên liệu. Hãy phân loại thêm rác.')
  check(held(g)+busy(g)+d.count<=room(g),'Kho thành phẩm không đủ chỗ.')
  for(const [b,n] of recipes[d.k][0])g.raw[b]-=n*d.count
  const power=g.power>0
  if(power)g.power--
  g.lines.push({id:++g.serial,k:d.k,count:d.count,at:now,until:now+Math.ceil(seconds(g,d.k)*d.count*(power?.8:1)*(g.care>now?.88:1))*1000})
  return power?'Máy chạy bằng điện sạch, nhanh hơn 20%.':'Máy đã chạy.'
 }
 if(d.op==='gather'){
  const v=g.lines.find(v=>v.id===d.id)
  check(v&&v.until<=now,'Máy chưa làm xong.')
  g.lines=g.lines.filter(x=>x!==v);g.bag[firstGreen+v.k]+=v.count;g.xp+=v.count
  return 'Đã cất '+v.count+' '+greens[v.k][1].toLowerCase()+' vào kho.'
 }
 if(d.op==='sell'){
  check(Number.isInteger(d.k)&&greens[d.k],'Chọn món cần bán.')
  take(g,firstGreen+d.k,d.count)
  const gain=shopPrice(d.k,now)*d.count
  earn(gain)
  return 'Đã bán '+d.count+' '+greens[d.k][1].toLowerCase()+' · +'+gain+' xu'
 }
 if(d.op==='order'||d.op==='skip'){
  const at=g.orders.slice(0,orderCount(pop)).findIndex(o=>o.seed===d.order),o=g.orders[at]
  check(at>=0,'Đơn này không còn nữa.')
  if(d.op==='skip'){
   check(now>=g.skip,'Chờ một chút rồi đổi đơn khác.')
   g.orders[at]=makeOrder(g,seed);g.skip=now+15000
   return 'Đã nhận đơn mới.'
  }
  check(o.items.every(([k,n])=>g.bag[firstGreen+k]>=n),'Kho chưa đủ hàng cho đơn này.')
  for(const [k,n] of o.items)g.bag[firstGreen+k]-=n
  earn(o.pay);g.xp+=4;g.orders[at]=makeOrder(g,seed)
  return clients[o.who]+' trả '+o.pay+' xu'
 }
 if(d.op==='plant'){
  const v=Number.isInteger(d.k)&&garden[d.k]
  check(v&&!g.garden.includes(d.k),'Chọn món chưa có trong vườn.')
  check(g.leaf>=v[2],'Chưa đủ điểm xanh. Hãy phân loại thêm rác.')
  g.leaf-=v[2];g.garden.push(d.k)
  return 'Đã đặt '+v[1].toLowerCase()+' vào vườn.'
 }
 check(d.op==='upgrade','Thao tác không hợp lệ.')
 check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
 const cost=upgrades[d.key][3][g.up[d.key]]
 check(cost,'Hạng mục này đã tối đa.')
 pay(cost);g.up[d.key]++
 return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
}
