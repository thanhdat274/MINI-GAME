// Mỗi cây: hình, tên, giá hạt, giây lớn, giá bán, cấp mở khóa, kinh nghiệm.
// Lãi mỗi giờ của các cây gần bằng nhau, cây cấp cao hơn cà rốt một chút.
export const crops=[
 ['🥕','Cà rốt',0,45,4,1,1],
 ['🌽','Ngô',4,120,16,1,3],
 ['🍅','Cà chua',10,300,45,2,8],
 ['🍓','Dâu tây',25,900,135,3,24],
 ['🎃','Bí đỏ',60,3600,480,4,95],
 ['🍉','Dưa hấu',150,14400,1650,5,360]
]
export const stock=[
 ['🐔','Gà',45,60,3,'🥚','Trứng',12,2],
 ['🐄','Bò',250,300,8,'🥛','Sữa',62,8],
 ['🐷','Heo',700,900,15,'🍄','Nấm truffle',190,24],
 ['🐑','Cừu',1500,1800,25,'🧶','Len',400,50]
]
export const buildings=[
 ['💦','Hệ thống tưới',900,'Tự tưới khi gieo hạt.'],
 ['🌾','Kho thức ăn',1200,'Giảm một nửa tiền thức ăn, làm tròn lên.'],
 ['🏪','Sạp nông sản',2500,'Bán hàng được thêm 25%, làm tròn xuống mỗi món.']
]
export const products=[...crops.map(([icon,name,,,price])=>[icon,name,price]),...stock.map(a=>a.slice(5,8))]
// Lên cấp n+1 cần 40·n² điểm, càng về sau càng lâu.
export const need=n=>40*(n-1)**2
export const level=f=>1+Math.floor(Math.sqrt(f.xp/40))
export const land=f=>[60,180,450,1000,2000][f.plots.length/4-1]
export const feed=(f,i)=>Math.ceil(stock[i][4]/(f.built[1]?2:1))
export const price=(f,i)=>Math.floor(products[i][2]*(f.built[2]?1.25:1))
export const day=now=>Math.floor((now+7*3600000)/86400000)
export function fresh(name){
 return {name,coins:120,xp:0,plots:Array(4).fill(null),pens:[null,null,null,null],built:[false,false,false],bag:products.map(()=>0),gift:-1,rev:0}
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
 switch(op){
 case 'plant':{
  check(plot&&!f.plots[i]&&Number.isInteger(seed)&&crops[seed])
  const [,name,cost,seconds,,from]=crops[seed]
  check(level(f)>=from,'Chưa mở khóa hạt giống này.')
  pay(cost)
  f.plots[i]={seed,wet:f.built[0],ready:now+seconds*(f.built[0]?500:1000)}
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
  f.bag[p.seed]++;f.plots[i]=null
  f.xp+=crops[p.seed][6]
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
  f.bag[crops.length+i]++;f.xp+=stock[i][8];f.pens[i].ready=0
  return '+1 '+stock[i][6]+' vào kho'
 case 'sell':{
  check(i===-1||Number.isInteger(i)&&products[i])
  let total=0
  f.bag.forEach((qty,j)=>{
   if(i===-1||i===j){total+=qty*price(f,j);f.bag[j]=0}
  })
  check(total>0,'Kho đang trống.')
  f.coins+=total
  return 'Đã bán · +'+total+' xu'
 }
 case 'daily':
  check(day(now)>f.gift,'Hôm nay đã nhận quà.')
  f.gift=day(now);f.coins+=35
  return 'Quà hôm nay · +35 xu'
 default:throw Error('Thao tác không hợp lệ.')
 }
}
