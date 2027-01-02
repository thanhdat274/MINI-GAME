import {greet} from '../airport/visit.mjs'
// Mỗi cây: hình, tên, giá hạt, giây lớn, giá bán, cấp mở khóa, kinh nghiệm.
// Lãi mỗi giờ của các cây gần bằng nhau, cây cấp cao hơn cà rốt một chút.
export const crops=[
 ['🥕','Cà rốt',0,45,4,1,1],
 ['🌽','Ngô',4,120,16,1,3],
 ['🍅','Cà chua',10,300,45,2,8],
 ['🍓','Dâu tây',25,900,135,3,24],
 ['🎃','Bí đỏ',60,3600,480,4,95],
 ['🍉','Dưa hấu',150,14400,1650,5,360],
 ['🌾','Lúa mì',2,60,9,1,2],
 ['🎋','Mía',6,150,25,2,5]
]
export const stock=[
 ['🐔','Gà',45,60,3,'🥚','Trứng',12,2],
 ['🐄','Bò',250,300,8,'🥛','Sữa',62,8],
 ['🐷','Heo',700,900,15,'🍄','Nấm truffle',190,24],
 ['🐑','Cừu',1500,1800,25,'🧶','Len',400,50],
 ['🐝','Ong',95,110,4,'🍯','Mật ong',25,4],
 ['🐟','Cá',135,180,6,'🐠','Cá tươi',38,6]
]
export const buildings=[
 ['💦','Hệ thống tưới',900,'Tự tưới khi gieo hạt.'],
 ['🌾','Kho thức ăn',1200,'Giảm một nửa tiền thức ăn, làm tròn lên.'],
 ['🏪','Sạp nông sản',2500,'Bán hàng được thêm 25%, làm tròn xuống mỗi món.'],
 ['🚜','Máy kéo',80,'Gieo đồng loạt các ô trống.'],
 ['🚜','Máy gặt',160,'Thu đồng loạt và tăng 1 kinh nghiệm mỗi ô.'],
 ['⚙️','Cối xay',50,'Xay lúa mì và ép mía thành đường.'],
 ['🥐','Lò bánh',90,'Làm bánh mì và hamburger.'],
 ['🥛','Xưởng sữa',250,'Làm phô mai từ sữa.'],
 ['🧃','Xưởng nước ép',140,'Ép táo, cam và dâu tây.'],
 ['🚚','Xe tải',65,'Chở hàng đến thị trấn.'],
 ['⚓','Bến cảng',300,'Xuất khẩu hàng chế biến.']
]
// Các mã 0–9 đã lưu trong kho và đơn hàng của trại cũ.
export const cropId=i=>i<6?i:i+4
export const animalId=i=>i<4?6+i:8+i
export const products=[]
crops.forEach(([icon,name,,,price],i)=>products[cropId(i)]=[icon,name,price])
stock.forEach((a,i)=>products[animalId(i)]=a.slice(5,8))
products.push(['🍎','Táo',26],['🍊','Cam',42],['🥣','Bột mì',26],['🍚','Đường',62],
 ['🍞','Bánh mì',48],['🧀','Phô mai',95],['🍔','Hamburger',230],['🧃','Nước ép',140])
// Lên cấp n+1 cần 40·n² điểm, càng về sau càng lâu.
export const need=n=>40*(n-1)**2
export const level=f=>1+Math.floor(Math.sqrt(f.xp/40))
export const land=f=>[60,180,450,1000,2000][f.plots.length/4-1]
export const feed=(f,i)=>Math.ceil(stock[i][4]/(f.built[1]?2:1))
// Đếm số món đã thu theo mã hàng để tính nhiệm vụ của cả chuỗi.
const count=(f,id,n=1)=>{f.got??={};f.got[id]=(f.got[id]||0)+n}
export const day=now=>Math.floor((now+7*3600000)/86400000)
// Mùa đổi mỗi tuần, sự kiện đổi mỗi ngày, tính từ ngày Việt Nam nên ai cũng như nhau.
// Mỗi mùa có vài món bán được thêm 30%.
export const seasons=[['🌸','Mùa xuân',[3,6]],['☀️','Mùa hạ',[1,5,7]],['🍂','Mùa thu',[4,8]],['❄️','Mùa đông',[0,2,9]]]
export const happenings=[['🌤️','Ngày thường','Khách đặt hàng trả cao hơn giá chợ.'],['🎪','Phiên chợ','Mọi món bán thêm 20%.'],['🌧️','Mưa rào','Cây gieo hôm nay được tưới sẵn.'],['⭐','Ngày hội mùa','Thu hoạch được gấp đôi kinh nghiệm.']]
export const season=now=>Math.floor(day(now)/7)%4
export const happening=now=>day(now)*5%7%4
export const price=(f,i,now)=>Math.floor(products[i][2]*(f.built[2]?1.25:1)*(now===undefined?1:(seasons[season(now)][2].includes(i)?1.3:1)*(happening(now)===1?1.2:1)))
// Ba vị khách đặc biệt mỗi ngày, chỉ hỏi món trại đã làm được.
const callers=[['👵','Bà Tư'],['👨‍🍳','Đầu bếp Nam'],['👩‍🏫','Cô giáo Mai'],['🧑‍🌾','Chú Bảy'],['👸','Tiểu thư Ngọc'],['🎅','Ông già vui tính'],['🧙','Thầy thuốc Lâm'],['🤠','Cao bồi Jack']]
export function orders(f,now){
 const today=day(now)
 if(f.orders?.day===today)return f.orders
 const can=[...crops.flatMap((c,i)=>i<6&&level(f)>=c[5]?[cropId(i)]:[]),...stock.flatMap((_,i)=>f.pens[i]?[animalId(i)]:[])]
 return {day:today,list:[0,1,2].map(k=>{
  const i=can[(today*3+k*5)%can.length],base=products[i][2],n=Math.max(1,Math.min(6,Math.round(90/base)+k))
  return {who:(today*3+k)%callers.length,i,n,coins:Math.ceil(base*n*(1.6+k*.2))+6,xp:4+k*4+Math.round(base*n/20),done:false}
 })}
}
export const caller=o=>callers[o.who]
export function fresh(name){
 return {name,coins:120,xp:0,plots:Array(4).fill(null),pens:stock.map(()=>null),built:buildings.map(()=>false),bag:products.map(()=>0),gift:-1,rev:0}
}
function check(ok,message='Thao tác không hợp lệ.'){
 if(!ok)throw Error(message)
}
export function play(f,op,i,seed,now,owner){
 check(owner||op==='water','Bạn chỉ có thể tưới giúp chủ trại.')
 function pay(amount){
  check(f.coins>=amount,'Chưa đủ xu. Hãy thu hoạch rồi bán trong Kho.')
  f.coins-=amount
 }
 const plot=Number.isInteger(i)&&i>=0&&i<f.plots.length
 const animal=Number.isInteger(i)&&i>=0&&i<stock.length
 upgrade(f)
 if(owner)f.orders=orders(f,now)
 switch(op){
 case 'plant':{
  check(plot&&!f.plots[i]&&Number.isInteger(seed)&&crops[seed])
  const [,name,cost,seconds,,from]=crops[seed]
  check(level(f)>=from,'Chưa mở khóa hạt giống này.')
  pay(cost)
  const wet=f.built[0]||happening(now)===2
  // Phân hữu cơ từ Nhà máy tái chế giúp cây lớn nhanh hơn 35%.
  const green=f.green>0
  if(green)f.green--
  // Điện từ Đế chế năng lượng thắp sáng nhà kính.
  const power=f.power>0
  if(power)f.power--
  f.plots[i]={seed,wet,ready:now+Math.ceil(grow(seed,now,wet)*(green?.65:1)*(power?.8:1)*(1-.04*(f.wing||0))*(f.care>now?.88:1))}
  return 'Đã gieo '+name
 }
 case 'water':{
  const p=plot&&f.plots[i]
  check(p&&!p.wet&&p.ready>now,'Ô này không cần tưới nữa.')
  p.wet=true;p.ready=now+Math.ceil((p.ready-now)/2)
  return 'Đã giảm một nửa thời gian còn lại!'
 }
 case 'harvest':{
  const p=plot&&f.plots[i]
  check(p&&p.ready<=now,'Cây chưa chín.')
  f.bag[cropId(p.seed)]++;count(f,cropId(p.seed));f.plots[i]=null
  f.xp+=crops[p.seed][6]*(happening(now)===3?2:1)
  return '+1 '+crops[p.seed][1]+' vào kho'
 }
 case 'expand':
  check(f.plots.length<24)
  pay(land(f));f.plots.push(null,null,null,null)
  return 'Mở thêm 4 ô đất!'
 case 'build':
  check(Number.isInteger(i)&&buildings[i]&&!f.built[i])
  pay(buildings[i][2]);f.built[i]=true
  return 'Đã xây '+buildings[i][1]
 case 'buy':
  check(animal&&!f.pens[i])
  pay(stock[i][2]);f.pens[i]={ready:0}
  return 'Đã xây chuồng và mua '+stock[i][1]
 case 'feed':
  check(animal&&f.pens[i]?.ready===0)
  pay(feed(f,i));f.pens[i].ready=now+stock[i][3]*1000
  return 'Đã cho ăn!'
 case 'collect':
  check(animal&&f.pens[i]?.ready>0&&f.pens[i].ready<=now)
  f.bag[animalId(i)]++;count(f,animalId(i));f.xp+=stock[i][8];f.pens[i].ready=0
  return '+1 '+stock[i][6]+' vào kho'
 case 'sell':{
  check(i===-1||Number.isInteger(i)&&products[i])
  let total=0
  f.bag.forEach((qty,j)=>{
   if(i===-1||i===j){total+=qty*price(f,j,now);f.bag[j]=0}
  })
  check(total>0,'Kho đang trống.')
  const tour=greet(f,'farm')
  f.coins+=total+tour
  return 'Đã bán · +'+total+' xu'+(tour?' · ✈️ Khách ghé +'+tour+' xu':'')
 }
 case 'order':{
  const o=f.orders.list[i]
  check(Number.isInteger(i)&&o&&!o.done,'Khách này đã nhận hàng.')
  check(f.bag[o.i]>=o.n,'Kho chưa đủ '+products[o.i][1]+'.')
  const tour=greet(f,'farm'),coins=Math.round(o.coins*(f.uniform>0?1.3:1))+tour
  if(f.uniform>0)f.uniform--
  f.bag[o.i]-=o.n;o.done=true;f.coins+=coins;f.xp+=o.xp
  return caller(o)[1]+' cảm ơn bạn · +'+coins+' xu'+(tour?' · có khách du lịch':'')
 }
 case 'daily':
  check(day(now)>f.gift,'Hôm nay đã nhận quà.')
  f.gift=day(now);f.coins+=35
  return 'Quà hôm nay · +35 xu'
 default:return extra(f,op,i,seed,now,pay)
 }
}

// [xưởng, thành phẩm, số giây, nguyên liệu]
export const recipes=[
 [5,16,20,[[10,2]]],[5,17,35,[[11,2]]],[6,18,35,[[16,1]]],
 [7,19,50,[[7,1]]],[6,20,60,[[18,1],[19,1],[2,1]]],
 [8,21,45,[[14,1],[15,1],[17,1]]],[8,21,45,[[3,1],[0,1]]]]
export const fruit=[[14,60,120],[15,100,210]]
export const styles=[['🏡','Nhà gỗ',45],['🟫','Đường',3],['🪵','Hàng rào',6],['💧','Hồ nước',25],['🌻','Hoa',5],['🌲','Thông',10]]
export const weather=now=>happening(now)===2?'🌧️ Mưa':day(now)%3===1?'🌞 Nắng ấm':'⛅ Dịu mát'
export const grow=(i,now,wet)=>Math.ceil(crops[i][3]*(wet?500:1000)*(weather(now)==='🌞 Nắng ấm'?.9:1)*(seasons[season(now)][2].includes(cropId(i))?.9:1))
export function upgrade(f){
 while(f.bag.length<products.length)f.bag.push(0)
 while(f.pens.length<stock.length)f.pens.push(null)
 while(f.built.length<buildings.length)f.built.push(false)
 f.trees??=[0,0];f.jobs??={};f.trips??={}
 f.yard??={0:5,2:4,4:5,5:2,7:0,9:2,12:1,14:2,15:4,16:4,17:1,18:1}
 return f
}
export function route(f,i){
 const cycle=f.trips[i]?.count||0
 const loads=i===9?[[[0,3]],[[10,2]],[[1,2]],[[6,2]],[[14,2]]]:[[[18,2],[12,1]],[[21,1],[15,2]],[[20,1],[19,1]]]
 const load=loads[cycle%loads.length]
 return {load,seconds:i===9?45:120,reward:Math.ceil(load.reduce((a,[k,n])=>a+products[k][2]*n,0)*(i===9?2:2.6))}
}
function extra(f,op,i,seed,now,pay){
 const consume=list=>{
  check(list.every(([k,n])=>f.bag[k]>=n),'Chưa đủ nguyên liệu trong kho.')
  for(const [k,n] of list)f.bag[k]-=n
 }
 check(Number.isInteger(i))
 switch(op){
 case 'tractor':case 'reap':{
  const plant=op==='tractor'
  check(f.built[plant?3:4])
  let count=0
  for(const [j,p] of f.plots.entries()){
   if(plant?!p&&f.coins>=crops[i]?.[2]:p&&p.ready<=now){
    play(f,plant?'plant':'harvest',j,i,now,true)
    if(!plant)f.xp++
    count++
   }
  }
  check(count,'Chưa có ô phù hợp hoặc chưa đủ xu.')
  return (plant?'Đã gieo ':'Đã gặt ')+count+' ô'
 }
 case 'tree':{
  check(fruit[i]&&f.trees[i]<=now)
  const [id,cost,time]=fruit[i],owned=f.trees[i]>0
  if(!owned)pay(cost)
  else {f.bag[id]+=2;count(f,id,2);f.xp+=5}
  f.trees[i]=now+time*1000
  return owned?'Thu 2 '+products[id][1]+' · cây tiếp tục ra quả':'Đã trồng cây '+products[id][1]
 }
 case 'make':{
  check(recipes[i])
  const [b,id,time,list]=recipes[i]
  check(f.built[b]&&!f.jobs[b],'Xưởng chưa sẵn sàng.')
  consume(list);f.jobs[b]={id,ready:now+time*1000}
  return 'Đang làm '+products[id][1]
 }
 case 'take':{
  const job=f.jobs[i]
  check(job?.ready<=now)
  f.bag[job.id]++;f.xp+=7;delete f.jobs[i]
  return '+1 '+products[job.id][1]
 }
 case 'ship':{
  check([9,10].includes(i)&&f.built[i])
  const {load,reward,seconds}=route(f,i),trip=f.trips[i]??={count:0}
  if(trip.ready){
   check(trip.ready<=now,'Chưa về tới trại.')
   trip.count++;trip.ready=0;f.coins+=reward;f.xp+=i===9?8:30
   return 'Giao thành công · +'+reward+' xu'
  }
  consume(load);trip.ready=now+seconds*1000
  return 'Đã xuất phát!'
 }
 case 'decorate':
  check(i>=0&&i<20&&Number.isInteger(seed))
  if(seed===-1){check(f.yard[i]!==undefined);delete f.yard[i];return 'Đã dỡ đồ trang trí.'}
  check(styles[seed]&&f.yard[i]===undefined,'Hãy chọn ô trống.')
  pay(styles[seed][2]);f.yard[i]=seed
  return 'Đã đặt '+styles[seed][1]
 case 'offer':
  check(products[i]&&Number.isInteger(seed)&&seed>0&&seed<=products[i][2]*5&&!f.offer,'Giá từ 1 đến 5 lần giá gốc, mỗi trại một tin.')
  consume([[i,1]]);f.offer={i,cost:seed,token:f.rev}
  return 'Đã đăng bán một món.'
 case 'cancel':
  check(f.offer);f.bag[f.offer.i]++;delete f.offer
  return 'Đã trả hàng về kho.'
 default:throw Error('Thao tác không hợp lệ.')
 }
}
