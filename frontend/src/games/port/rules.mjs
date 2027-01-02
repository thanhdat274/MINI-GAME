import {greet} from '../airport/visit.mjs'
import {wares as products,isClothes} from '../tailor/clothes.mjs'

export const minute=60000
// Cỡ tàu: tên, ngang, dọc, phí bến, phút neo đậu.
export const classes=[['Tàu nhỏ',5,4,15,6],['Tàu hàng',6,5,45,8],['Tàu khổng lồ',8,5,90,10]]
// Điểm đến: tên, biểu tượng, cấp mở khóa, phút đi biển, hệ số cước.
export const places=[
 ['Singapore','🦁',1,1,1],['Nhật Bản','🌸',1,1.5,1.1],['Hàn Quốc','🍲',2,1.5,1.15],['Ấn Độ','🐘',3,2,1.25],
 ['Úc','🦘',4,2.5,1.35],['Ai Cập','🐪',5,3,1.45],['Pháp','🥐',6,4,1.6],['Brasil','🦜',8,5,1.8]
]
// Ba nơi chuộng thời trang, luôn trả giá cao cho quần áo.
export const fashion=[1,2,6]
export const liked=(ship,i)=>ship.wants.includes(i)||isClothes(i)&&fashion.includes(ship.place)
export const seas=[['🌤️','Biển êm'],['🌬️','Gió nhẹ'],['⛈️','Có bão']]
export const upgrades={
 berth:['⚓','Bến đậu','Thêm 1 tàu neo cùng lúc',[300,900]],
 yard:['🏚️','Kho bãi','Chứa được nhiều hàng hơn',[80,240,600]],
 crane:['🏗️','Cẩu trục','Mỗi tàu neo thêm 2 phút',[120,320,800]],
 depth:['🌊','Luồng sâu','Đón được cỡ tàu lớn hơn',[250,900]],
 light:['🗼','Hải đăng','Tàu đi nhanh hơn 15%',[150,400,900]],
 fleet:['🚢','Đội tàu nhà','Thêm 1 tàu riêng, không tốn phí bến',[500,1200,2500]]
}
export const hireRate=6,handling=5,maxVoyages=6,refreshCost=10
// Cân nặng mỗi ô của từng món, đúng thứ tự trong kho trại.
const heavy=[2,1,2,1,3,3,1,3,1,1,2,3,2,2,2,2,3,3,1,2,2,3]
// Khách nước ngoài hỏi món khó dần theo cấp cảng.
const asks=[[0,1,2,10,11,14,16,18,21],[3,6,7,12,13,15,17,19,20],[4,5,8,9]]
const returns=[0,1,2,3,6,7,10,11,12,13,14,15]

export const level=g=>1+Math.floor(Math.sqrt(g.xp/30))
export const nextXp=lv=>30*lv**2
export const room=g=>[40,80,160,320][g.up.yard]
export const held=g=>g.bag.reduce((a,b)=>a+b,0)
export const berths=g=>1+g.up.berth
// Thị trấn càng đông, càng nhiều tàu ghé chào hàng.
export const offerCount=pop=>2+Math.min(3,Math.floor((pop||0)/15)+Number(pop>0))

function check(ok,msg){if(!ok)throw Error(msg)}
function dice(seed){
 let a=seed>>>0
 return n=>{
  a=a+0x6D2B79F5>>>0
  let t=Math.imul(a^a>>>15,1|a)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return Math.floor(((t^t>>>14)>>>0)/4294967296*n)
 }
}
function makeOffer(g,seed){
 const roll=dice(seed),lv=level(g),open=places.flatMap((p,i)=>p[2]<=lv?[i]:[])
 const cls=roll(g.up.depth+1),place=open[roll(open.length)]
 const pool=asks.slice(0,lv>=6?3:lv>=3?2:1).flat()
 const a=roll(pool.length),b=(a+1+roll(pool.length-1))%pool.length
 const need=2+cls*2+roll(3),i=pool[a],back=returns[roll(returns.length)],count=3+cls*2+roll(3)
 return {seed,cls,place,wants:[i,pool[b]],rate:90+roll(41),sea:[0,0,1,1,2][roll(5)],
  order:{i,count:need,bonus:25+Math.round(products[i][2]*need*.4)},
  back:{i:back,count,cost:Math.ceil(products[back][2]*.8*count)}}
}
const fill=(g,seed)=>{g.offers=Array.from({length:5},(_,k)=>makeOffer(g,seed+k*977))}
export function fresh(seed){
 const g={coins:0,rev:0,xp:0,bag:products.map(()=>0),up:{berth:0,yard:0,crane:0,depth:0,light:0,fleet:0},
  ships:[],away:[],offers:[],serial:0,sent:0,earned:0,history:[],quest:null,quests:0}
 g.bag[0]=4
 fill(g,seed)
 return g
}

// ----- Boong tàu và thùng hàng -----
export const shape=cells=>{
 const x0=Math.min(...cells.map(c=>c[0])),y0=Math.min(...cells.map(c=>c[1]))
 return cells.map(([x,y])=>[x-x0,y-y0]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
}
export const turn=(cells,r)=>{
 for(let k=0;k<r%4;k++)cells=cells.map(([x,y])=>[-y,x])
 return shape(cells)
}
const cache=new Map()
// Chia kín boong thành các thùng rồi xoay ngẫu nhiên, nên tàu nào cũng có cách xếp kín.
export function deck({seed,cls}){
 const key=seed+':'+cls
 if(cache.has(key))return cache.get(key)
 const roll=dice(seed^0x51ab),[,w,h]=classes[cls],used=new Set(),blocked=[]
 for(let k=0;k<cls;k++){
  const p=(k?w-2:1)+w*(1+roll(h-2))
  blocked.push(p);used.add(p)
 }
 const pieces=[],solution=[]
 for(let p=0;p<w*h;p++){
  if(used.has(p))continue
  const cells=[p],size=[2,3,3,4,4][roll(5)]
  used.add(p)
  while(cells.length<size){
   const next=[...new Set(cells.flatMap(q=>[q%w&&q-1,q%w<w-1&&q+1,q-w,q+w]))].filter(q=>Number.isInteger(q)&&q>=0&&q<w*h&&!used.has(q))
   if(!next.length)break
   const q=next[roll(next.length)]
   cells.push(q);used.add(q)
  }
  const spin=roll(4),placed=cells.map(q=>[q%w,Math.floor(q/w)])
  const k=pieces.length
  pieces.push({cells:turn(placed,spin),weight:1+roll(3)})
  solution.push({k,x:Math.min(...placed.map(c=>c[0])),y:Math.min(...placed.map(c=>c[1])),r:(4-spin)%4,item:null})
 }
 const made={w,h,blocked,pieces,solution,space:w*h-cls}
 cache.set(key,made)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return made
}
// Các ô một thùng sẽ chiếm, hoặc null nếu lọt ra ngoài.
export function cover(d,{k,x,y,r}){
 const cells=turn(d.pieces[k].cells,r).map(([a,b])=>[a+x,b+y])
 return cells.every(([a,b])=>a>=0&&b>=0&&a<d.w&&b<d.h&&!d.blocked.includes(b*d.w+a))?cells.map(([a,b])=>b*d.w+a):null
}
export function taken(d,load,skip=-1){
 const map=new Map()
 for(const v of load)if(v.k!==skip)for(const p of cover(d,v)||[])map.set(p,v.k)
 return map
}
// Tìm vị trí để thùng phủ lên ô vừa chạm: thử từng ô của thùng làm điểm neo.
export function snap(d,load,k,r,p){
 const used=taken(d,load,k)
 for(const [a,b] of turn(d.pieces[k].cells,r)){
  const v={k,r,x:p%d.w-a,y:Math.floor(p/d.w)-b},cells=cover(d,v)
  if(cells&&cells.every(q=>!used.has(q)))return v
 }
 return null
}
function inspect(d,load){
 check(Array.isArray(load)&&load.length<=d.pieces.length,'Cách xếp không hợp lệ.')
 const used=new Set(),seen=new Set()
 for(const v of load){
  check(v&&Number.isInteger(v.k)&&d.pieces[v.k]&&!seen.has(v.k)&&[0,1,2,3].includes(v.r)&&Number.isInteger(v.x)&&Number.isInteger(v.y),'Thùng hàng không hợp lệ.')
  check(v.item===null||Number.isInteger(v.item)&&products[v.item],'Món hàng không hợp lệ.')
  const cells=cover(d,v)
  check(cells&&cells.every(p=>!used.has(p)),'Thùng hàng bị chồng hoặc nằm ngoài boong.')
  seen.add(v.k);cells.forEach(p=>used.add(p))
 }
}
export const needs=(d,load)=>{
 const use={}
 for(const v of load)if(v.item!==null)use[v.item]=(use[v.item]||0)+d.pieces[v.k].cells.length
 return use
}
export function quote(ship,load,now=0,green=false,power=false,wing=0,care=0){
 const d=deck(ship),place=places[ship.place],rate=ship.rate/100
 let cells=0,base=0,mass=0,pull=0
 for(const v of load){
  const n=d.pieces[v.k].cells.length,own=v.item!==null
  cells+=n
  base+=own?n*handling*place[4]+n*products[v.item][2]*(liked(ship,v.item)?1.6:1.25)*rate:n*hireRate*place[4]
  const weight=own?heavy[v.item]??1:d.pieces[v.k].weight
  for(const p of cover(d,v)){mass+=weight;pull+=weight*(p%d.w+.5-d.w/2)}
 }
 const tilt=mass?pull/mass/(d.w/2):0
 const full=cells===d.space,balanced=mass>0&&Math.abs(tilt)<=.08,late=now>ship.due
 const order=(needs(d,load)[ship.order.i]||0)>=ship.order.count
 const factor=(full?1.2:1)*(balanced?1.15:1)*(late?.75:1)*(ship.sea===2&&!balanced?.8:1)*(green?1.15:1)*(power?1.1:1)*(1+.03*wing)*(now&&care>now?1.06:1)
 const fee=ship.own?0:classes[ship.cls][3]
 const gross=Math.round(base*factor)+(order?ship.order.bonus:0)
 return {cells,space:d.space,tilt,full,balanced,late,order,fee,pay:Math.max(0,gross-fee),ready:cells*2>=d.space}
}
export const voyage=(g,ship)=>Math.round(places[ship.place][3]*minute*(1-.15*g.up.light))

// ----- Nhiệm vụ chuỗi: mốc đếm lấy từ dữ liệu thật của cả mười bốn trò -----
export const errands=[
 ['farm','🌾','Kiếm kinh nghiệm ở Nông trại','nong-trai-vui-ve',n=>8+4*n],
 ['factory','🏭','Làm món ở Nhà máy','quan-ly-nha-may-che-bien',n=>1+n],
 ['freight','🚚','Hoàn thành chuyến xe','van-chuyen-hang-hoa',n=>n],
 ['bistro','🍜','Phục vụ khách ở Nhà hàng','nha-hang-hanh-phuc',n=>2+3*n],
 ['market','🛒','Tính tiền khách Siêu thị','quan-ly-sieu-thi',n=>1+n],
 ['town','🏡','Giao món tới Thị trấn','thi-tran-hanh-phuc',n=>1+n],
 ['tailor','🧵','May đồ ở Xưởng may','xuong-may-hanh-phuc',n=>1+n],
 ['recycle','♻️','Phân loại rác ở Nhà máy tái chế','nha-may-tai-che',n=>n],
 ['energy','⚡','Nối điện ở Đế chế năng lượng','de-che-nang-luong',n=>n],
 ['build','🏗️','Bàn giao nhà ở Công ty xây dựng','cong-ty-xay-dung',n=>n],
 ['garage','🚗','Trả xe ở Gara ô tô','gara-o-to',n=>n],
 ['airport','✈️','Đón chuyến bay ở Quản lý sân bay','quan-ly-san-bay',n=>n],
 ['furniture','🪑','Giao đồ gỗ ở Xưởng nội thất','xuong-noi-that',n=>n],
 ['port','⚓','Cho tàu xuất bến',null,n=>n]
]
export const questSize=g=>Math.min(6,1+g.quests)
export const questPay=g=>100+80*questSize(g)
export function progress(g,counts){
 return errands.map(([key,icon,name,path,goal])=>({key,icon,name,path,goal:goal(questSize(g)),
  have:g.quest?Math.max(0,(key==='port'?g.sent:counts[key]||0)-(g.quest[key]||0)):0}))
}

// ----- Thao tác -----
export function receive(g,i,count){
 check(Number.isInteger(i)&&products[i]&&Number.isInteger(count)&&count>0&&count<=100,'Chọn từ 1 đến 100 món.')
 check(held(g)+count<=room(g),'Kho cảng không đủ chỗ. Hãy chở bớt hàng hoặc mở rộng kho.')
 while(g.bag.length<products.length)g.bag.push(0)
 g.bag[i]+=count
}
export function take(g,i,count){
 check(Number.isInteger(i)&&Number.isInteger(count)&&count>0&&count<=100&&g.bag[i]>=count,'Kho cảng không đủ hàng.')
 g.bag[i]-=count
}
export function act(g,d,{now,seed,pop,counts}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 if(d.op==='dock'){
  check(Number.isInteger(d.i)&&d.i>=0&&d.i<offerCount(pop)&&g.offers[d.i],'Tàu này không còn chờ.')
  check(g.ships.length<berths(g),'Các bến đã kín. Hãy cho tàu xuất bến trước.')
  const offer=g.offers[d.i],own=[...g.ships,...g.away].filter(s=>s.own).length<g.up.fleet
  g.ships.push({...offer,id:++g.serial,own,at:now,due:now+(classes[offer.cls][4]+2*g.up.crane)*minute})
  g.offers[d.i]=makeOffer(g,seed)
  return own?'Tàu nhà đã cập bến, không tốn phí.':'Tàu đã cập bến.'
 }
 if(d.op==='refresh'){
  pay(refreshCost);fill(g,seed)
  return 'Có tàu mới ghé chào hàng.'
 }
 if(d.op==='upgrade'){
  check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
  const cost=upgrades[d.key][3][g.up[d.key]]
  check(cost,'Hạng mục này đã tối đa.')
  pay(cost);g.up[d.key]++
  if(d.key==='depth')fill(g,seed)
  return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
 }
 if(d.op==='quest'){
  const first=!g.quest
  if(!first){
   check(progress(g,counts).every(v=>v.have>=v.goal),'Nhiệm vụ chưa hoàn thành.')
   const prize=questPay(g)
   g.coins+=prize;g.earned+=prize;g.xp+=20;g.quests++
   g.quest={...counts,port:g.sent}
   return 'Cả chuỗi hoàn thành nhiệm vụ · +'+prize+' xu'
  }
  g.quest={...counts,port:g.sent}
  return 'Đã nhận nhiệm vụ. Chỉ tính phần làm từ bây giờ.'
 }
 if(d.op==='collect'){
  const s=g.away.find(v=>v.id===d.id)
  check(s&&s.until<=now,'Tàu chưa về tới cảng.')
  if(s.cargo)receive(g,s.cargo.i,s.cargo.count)
  const tour=greet(g,'port')
  g.coins+=s.pay+tour;g.earned+=s.pay+tour;g.xp+=s.xp
  g.away=g.away.filter(v=>v!==s)
  g.history.unshift({place:s.place,cls:s.cls,pay:s.pay,cells:s.cells,cargo:s.cargo})
  g.history=g.history.slice(0,8)
  return 'Tàu từ '+places[s.place][0]+' về · +'+s.pay+' xu'+(s.cargo?' và '+s.cargo.count+' '+products[s.cargo.i][1].toLowerCase():'')+(tour?' · ✈️ Khách ghé +'+tour+' xu':'')
 }
 const ship=g.ships.find(v=>v.id===d.id)
 check(ship,'Không tìm thấy tàu.')
 if(d.op==='release'){
  g.ships=g.ships.filter(v=>v!==ship)
  return 'Đã cho tàu rời bến, hàng vẫn ở trong kho.'
 }
 check(d.op==='sail','Thao tác không hợp lệ.')
 check(g.away.length<maxVoyages,'Nhiều tàu đang đi biển. Hãy nhận tiền tàu đã về trước.')
 const plan=deck(ship)
 inspect(plan,d.load)
 const use=needs(plan,d.load)
 for(const [i,n] of Object.entries(use))check(g.bag[i]>=n,'Kho cảng thiếu '+products[i][1].toLowerCase()+' để xếp lên tàu.')
 const q=quote(ship,d.load,now,g.green>0,g.power>0,g.wing,g.care)
 check(q.ready,'Hãy xếp ít nhất nửa boong tàu.')
 const back=d.back===true
 check(!back||q.pay>=ship.back.cost,'Tiền chuyến chưa đủ mua hàng chở về.')
 for(const [i,n] of Object.entries(use))g.bag[i]-=n
 g.ships=g.ships.filter(v=>v!==ship)
 g.sent++
 if(g.green>0)g.green--
 if(g.power>0)g.power--
 g.away.push({id:ship.id,cls:ship.cls,place:ship.place,own:ship.own,sea:ship.sea,at:now,until:now+voyage(g,ship),cells:q.cells,
  pay:q.pay-(back?ship.back.cost:0),cargo:back?{i:ship.back.i,count:ship.back.count}:null,
  xp:Math.ceil(q.cells/2)+(q.full?5:0)+(q.balanced?3:0)+(q.order?5:0)})
 return 'Tàu xuất bến đi '+places[ship.place][0]+'.'
}
