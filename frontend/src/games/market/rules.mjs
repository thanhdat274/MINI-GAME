import {greet} from '../airport/visit.mjs'
import {demand} from '../town/rules.mjs'
import {farmGoods} from '../farm/supply.mjs'
export const goods=[
 ['🍎','Táo',3,6],['🥛','Sữa',5,9],['🍞','Bánh mì',4,8],
 ['🥚','Trứng',7,12],['🥕','Cà rốt',3,7],['🧃','Nước ép',6,11],
 ['🧀','Phô mai',10,18],['🍗','Gà quay',14,25],['🍫','Sô-cô-la',9,17],
 ['🦐','Tôm',20,34],['🍰','Bánh kem',18,32],['☕','Cà phê',12,23],...farmGoods
]
export const tiers=['Tiệm tạp hóa','Cửa hàng tiện lợi','Siêu thị','Đại siêu thị']
export const expansion=[100,280,650]
export const upgrades={
 stocker:['📦 Nhân viên xếp kệ',85,'Tự chuyển hàng từ kho lên kệ. Phí 1 xu mỗi hóa đơn.'],
 cashier:['👩‍💼 Nhân viên thu ngân',145,'Tự thanh toán sau 12 giây nếu bạn chưa quét. Phí 2 xu mỗi đơn tự động.'],
 scanner:['🔎 Máy quét đa tia',110,'Quét cả giỏ trong một lần. Thu ngân tự động chỉ cần 6 giây.'],
 racks:['🛒 Kệ đôi',90,'Tăng sức chứa mỗi kệ từ 6 lên 12 món.'],
 neon:['🌈 Biển hiệu neon',65,'Đổi mặt tiền và tăng sức mua của khách.'],
 plants:['🪴 Vườn cây',45,'Trang trí cửa hàng và thu hút khách mua thêm.']
}
export const capacity=g=>g.owned.racks?12:6
export const unlocked=g=>(g.tier+1)*3
// Cứ 3 ngày bán hàng đổi một mùa. Món hợp mùa được tìm nhiều và khách chịu giá cao hơn 20%.
export const seasons=[['🌸','Mùa xuân',[0,3,8,10]],['☀️','Mùa hạ',[1,5,9]],['🍂','Mùa thu',[2,6,11]],['❄️','Mùa đông',[4,7,8,11]]]
export const season=g=>Math.floor((g.day-1)/3)%4
// Ngày đầu luôn bình thường để người mới làm quen.
export const happenings=[['🛍️','Ngày thường','Khách ghé như mọi khi.'],['💰','Ngày lĩnh lương','Khách chịu giá cao hơn 15%.'],['🎊','Lễ hội phố','Mỗi khách mua thêm 1 món.'],['🚚','Hàng về nhiều','Giá nhập giảm 20%.']]
export const happening=g=>(g.day-1)*3%4
// Cứ 5 khách có một khách đặc biệt.
export const guests=[null,['🤑','Khách sộp','Trả đúng thì thưởng thêm 20%.'],['📦','Khách mua sỉ','Mua nhiều hơn 3 món.'],['🧐','Nhà phê bình','Tự tay thanh toán trong 30 giây được thưởng 12 xu.']]
export const buyPrice=(g,i)=>Math.max(1,Math.floor(goods[i][2]*(happening(g)===3?.8:1)))
export const inSeason=(g,i)=>seasons[season(g)][2].includes(i)
export const limit=(g,i)=>Math.floor(goods[i][3]*1.5*(inSeason(g,i)?1.2:1)*(happening(g)===1?1.15:1))+Number(!!g.owned.neon)
export const total=b=>b.items.reduce((sum,v)=>sum+v.price,0)
export function fresh(name,now){
 return {name,money:140,tier:0,owned:{},on:{},inventory:goods.map((v,i)=>({price:v[3],back:i<3?2:0,shelf:i<3?3:0})),
  day:1,sales:0,revenue:0,cost:0,fees:0,history:[],customers:0,bill:null,rev:0,next:now,serial:0,opening:140}
}
function check(ok,msg='Thao tác không hợp lệ.'){if(!ok)throw Error(msg)}
function pay(g,cost){
 check(g.money>=cost,'Không đủ xu. Hãy bán thêm hàng.')
 g.money-=cost;g.cost+=cost
}
function fill(g,v){
 const n=Math.min(v.back,capacity(g)-v.shelf)
 v.shelf+=n;v.back-=n
 return n
}
export function extendInventory(g){
 while(g.inventory.length<goods.length)g.inventory.push({price:goods[g.inventory.length][3],back:0,shelf:0})
}
export const availableItem=(g,i)=>i>=0&&(i<unlocked(g)||!!g.inventory[i]?.fromFarm||!!g.inventory[i]?.fromFactory||!!g.inventory[i]?.fromPort||!!g.inventory[i]?.fromTailor||!!g.inventory[i]?.fromRecycle)
function customer(g,now){
 const list=g.inventory.flatMap((v,i)=>{
  if(!availableItem(g,i)||!v.shelf||v.price>limit(g,i))return []
  const weight=Math.max(1,goods[i][3]+3-v.price)
  return Array(Math.min(9,weight)*(inSeason(g,i)?2:1)).fill(i)
 })
 if(!list.length)return
 const items=[]
 let seed=(g.serial+1)*113
 const kind=(g.serial+1)%5?0:1+Math.floor(g.serial/5)%3
 const count=2+demand(g.residents)+g.serial%3+g.tier+Number(!!g.owned.plants)+(happening(g)===2?1:0)+(kind===2?3:0)
 for(let j=0;j<count;j++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const available=list.filter(i=>g.inventory[i].shelf>0)
  if(!available.length)break
  const i=available[seed%available.length],v=g.inventory[i]
  if(j>0&&v.price>goods[i][3]&&seed%3===0)break
  items.push({i,price:v.price});v.shelf--
 }
 const bill={id:++g.serial,items,scanned:0,arrived:now,kind}
 bill.cash=Math.ceil((total(bill)+g.serial%7)/10)*10
 g.bill=bill
}
function settle(g,now,auto){
 const {kind,arrived}=g.bill,tip=kind===1?Math.ceil(total(g.bill)*.2):kind===3&&!auto&&now-arrived<=30000?12:0
 const green=g.green>0?4:0,power=g.power>0?3:0,care=g.care>now?2:0,tour=greet(g,'market'),value=total(g.bill)+tip+green+power+(g.wing||0)+care+tour,fee=Math.min(g.money+value,Number(!!g.on.stocker)+(auto?2:0))
 g.money+=value-fee;g.revenue+=value;g.fees+=fee;g.sales++;g.customers++
 if(green)g.green--
 if(power)g.power--
 g.bill=null;g.next=now+2500
 if(g.sales===8){
  g.history.unshift({day:g.day,revenue:g.revenue,cost:g.cost,fees:g.fees,net:g.revenue-g.cost-g.fees})
  g.history.length=Math.min(7,g.history.length)
  g.day++;g.sales=g.revenue=g.cost=g.fees=0
 }
 return 'Đã thu '+value+' xu'+(tip?' · '+guests[kind][1]+' thưởng '+tip+' xu':'')+(green?' · Hộp giấy tái chế +4 xu':'')+(power?' · Tủ mát chạy điện sạch +3 xu':'')+(g.wing?' · Gian hàng mới +'+g.wing+' xu':'')+(care?' · Giao hàng tận nhà +2 xu':'')+(tour?' · ✈️ Khách du lịch +'+tour+' xu':'')+(fee?' · Phí nhân viên '+fee+' xu':'')
}
export const delay=g=>g.owned.scanner?6000:12000
export function tick(g,now){
 let changed=false
 if(g.on.stocker)for(const v of g.inventory)if(fill(g,v))changed=true
 if(!g.bill&&now>=g.next){
  customer(g,now)
  if(g.bill)changed=true
 }else if(g.bill&&g.on.cashier&&!g.bill.scanned&&now-g.bill.arrived>=delay(g)){
  settle(g,now,true);changed=true
 }
 return changed
}
export function act(g,d,now){
 const {op,i,value,key}=d
 const v=Number.isInteger(i)&&availableItem(g,i)?g.inventory[i]:null
 switch(op){
 case 'order':
  check(v&&i<unlocked(g)&&[1,5,10].includes(value))
  check(v.back+value<=100,'Kho chứa tối đa 100 món mỗi loại.')
  pay(g,buyPrice(g,i)*value);v.back+=value
  return 'Đã nhập '+value+' '+goods[i][1]
 case 'stock':
  check(v&&v.back>0&&v.shelf<capacity(g),'Kho trống hoặc kệ đã đầy.')
  return 'Đã xếp '+fill(g,v)+' món'
 case 'price':
  check(v&&Number.isInteger(value)&&value>=1&&value<=99,'Giá phải từ 1 đến 99 xu.')
  v.price=value
  return 'Đã đổi giá. Giỏ khách đang chờ giữ giá cũ.'
 case 'scan':
  check(g.bill&&g.bill.id===d.bill&&g.bill.scanned===i&&i<g.bill.items.length,'Giỏ hàng vừa thay đổi.')
  g.bill.scanned=g.owned.scanner?g.bill.items.length:i+1
  return ''
 case 'pay':
  check(g.bill&&g.bill.id===d.bill&&g.bill.scanned===g.bill.items.length,'Hãy quét đủ hàng trước khi thu tiền.')
  check(value===g.bill.cash-total(g.bill),'Tiền thừa chưa đúng. Hãy tính lại nhé!')
  return settle(g,now,false)
 case 'expand':
  check(g.tier<3&&g.tier===i)
  pay(g,expansion[g.tier]);g.tier++
  return 'Đã mở '+tiers[g.tier]+' và 3 mặt hàng mới!'
 case 'upgrade':
  check(typeof key==='string'&&Object.hasOwn(upgrades,key)&&!g.owned[key])
  pay(g,upgrades[key][1]);g.owned[key]=true;g.on[key]=true
  if(key==='cashier'&&g.bill)g.bill.arrived=now
  return 'Đã mở '+upgrades[key][0]
 case 'toggle':
  check(['stocker','cashier'].includes(key)&&g.owned[key])
  g.on[key]=!g.on[key]
  if(key==='cashier'&&g.bill)g.bill.arrived=now
  return g.on[key]?'Đã vào ca':'Đã nghỉ ca'
 case 'aid':
  check(!g.bill&&g.money<3&&g.inventory.every(v=>!v.shelf&&!v.back))
  g.inventory[0].back=3
  return 'Nhà cung cấp tặng 3 quả táo để bạn bán tiếp.'
 default:check(false)
 }
}
