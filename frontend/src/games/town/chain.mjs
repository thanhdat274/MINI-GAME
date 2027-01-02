// Nhìn cả chuỗi từ thị trấn: tồn kho, việc cần làm, xe và tàu đang chạy. Chỉ máy chủ dùng tệp này.
import {wares,materials,usable,isClothes,isGreen,firstWare,firstGreen} from '../tailor/clothes.mjs'
import {upgrade,route,price as farmPrice} from '../farm/rules.mjs'
import {shelfId,specials} from '../farm/supply.mjs'
import {advance as runMill,formulas,rawIds,stock as shelfOf} from '../factory/rules.mjs'
import {goods,unlocked,availableItem,extendInventory} from '../market/rules.mjs'
import * as port from '../port/rules.mjs'
import * as tailor from '../tailor/rules.mjs'
import * as recycle from '../recycle/rules.mjs'
import * as energy from '../energy/rules.mjs'
import * as build from '../build/rules.mjs'
import * as garage from '../garage/rules.mjs'
import * as airport from '../airport/rules.mjs'
import * as furniture from '../furniture/rules.mjs'
import {canMove,canTruck} from './logistics.mjs'
import {stats} from './rules.mjs'

const sum=list=>list.reduce((a,b)=>a+(b||0),0)
const name=i=>wares[i][1].toLowerCase()
// Trò chưa mở thì phần tương ứng là null.
export function survey({farm,factory,freight,bistro,market,port:quay,tailor:shop,recycle:yard,energy:grid,build:crews,garage:cars,airport:sky,furniture:wood},town,now){
 const alerts={},warnings=[],tips=[],trucks=[],ships=[],rooms={}
 const note=(key,text)=>(alerts[key]??=[]).push(text)
 if(farm)upgrade(farm)
 if(factory)runMill(factory,now)
 if(market)extendInventory(market)

 // ----- Tồn kho từng món theo nơi cất -----
 const shelves={}
 if(market)shelfId.forEach((k,i)=>{const v=market.inventory[k];if(v)shelves[i]=v.back+v.shelf})
 const at={farm:farm?.bag,factory:factory?.bag,raw:factory?.raw,port:quay?.bag,tailor:shop?.bag,recycle:yard?.bag,market:market&&shelves,bistro:bistro&&(bistro.pantry||{})}
 const have=(key,i)=>at[key]?.[i]||0
 const stock=wares.flatMap(([icon,label,price],i)=>{
  const spots=Object.keys(at).flatMap(k=>have(k,i)>0?[[k,have(k,i)]]:[])
  return spots.length?[{id:i,icon,name:label,price,at:Object.fromEntries(spots),total:sum(spots.map(v=>v[1])),
   // Giá bán ngay đổi theo giờ nên lấy từ chính luật của từng trò.
   sell:{...have('farm',i)&&{farm:farmPrice(farm,i,now)},...have('tailor',i)&&isClothes(i)&&{tailor:tailor.shopPrice(shop,i-firstWare,now)},...have('recycle',i)&&isGreen(i)&&{recycle:recycle.shopPrice(i-firstGreen,now)}}}]:[]
 })
 const own=new Set(shelfId)
 if(market)market.inventory.forEach((v,k)=>{
  const total=v.back+v.shelf
  if(total&&!own.has(k))stock.push({id:'m'+k,icon:goods[k][0],name:goods[k][1],price:goods[k][2],at:{market:total},total})
 })
 const fabric=shop?shop.cloth*tailor.goods.cloth[2]+shop.wool*tailor.goods.wool[2]+shop.starch*tailor.goods.starch[2]+sum(shop.dye)*tailor.goods.dye[2]:0

 // ----- Việc cần làm ở từng cơ sở -----
 if(farm){
  const done=list=>list.filter(t=>t>0&&t<=now).length
  const ripe=done(farm.plots.map(p=>p?.ready))+done(farm.pens.map(p=>p?.ready))+done(farm.trees)+done(Object.values(farm.jobs).map(j=>j.ready))
  if(ripe)note('farm',ripe+' chỗ chờ thu hoạch')
  if(farm.plots.every(p=>!p))note('farm','Ruộng đang trống')
  for(const [i,trip] of Object.entries(farm.trips)){
   if(!trip.ready)continue
   const until=trip.ready,span=route(farm,Number(i)).seconds*1000
   trucks.push({id:'farm'+i,from:'farm',to:Number(i)===10?'port':'town',at:until-span,until,cargo:Number(i)===10?'🚢 Hàng xuất khẩu':'🧺 Nông sản'})
   if(until<=now)note('farm','Xe đã giao xong, chờ nhận tiền')
  }
 }
 if(factory){
  const ready=r=>r.parts.every(([i,n])=>shelfOf(factory,i)[i]>=n)
  const idle=factory.lines.filter(v=>!v.queue.length).length,can=formulas.some((r,k)=>!factory.lines[r.line].queue.length&&ready(r))
  if(can)note('factory',idle+' dây chuyền đang rảnh')
  else if(idle===factory.lines.length){note('factory','Thiếu nguyên liệu');warnings.push(['need','Nhà máy hết nguyên liệu, cả 4 dây chuyền đang dừng.'])}
 }
 if(freight?.job){
  const j=freight.job,house=key=>key==='harbor'?'port':key||'farm'
  trucks.push({id:'job',from:j.target==='port'?'freight':house(j.source),to:house(j.target),at:j.at,until:j.until,cargo:j.cargo+(j.count>1?' ×'+j.count:''),path:j.path?.length})
  if(j.until<=now)note('freight','Xe đã tới nơi')
 }
 if(bistro&&now-bistro.at>600000)note('bistro','Có doanh thu chờ bạn')
 if(market){
  if(market.bill&&!market.on.cashier)note('market','Khách chờ tính tiền')
  const empty=market.inventory.filter((v,k)=>k<unlocked(market)&&!v.shelf).length
  if(empty){note('market',empty+' kệ trống');warnings.push(['out','Siêu thị có '+empty+' kệ trống.'])}
 }
 if(quay){
  const home=quay.away.filter(s=>s.until<=now).length
  if(home)note('port',home+' tàu đã về, chờ nhận tiền')
  if(quay.ships.length)note('port',quay.ships.length+' tàu chờ xếp hàng')
  for(const s of quay.ships)ships.push({id:s.id,cls:s.cls,place:port.places[s.place][0],due:s.due,state:'dock'})
  for(const s of quay.away)ships.push({id:s.id,cls:s.cls,place:port.places[s.place][0],at:s.at,until:s.until,state:'away'})
  rooms.port=[port.held(quay),port.room(quay)]
 }
 if(shop){
  const done=shop.lines.filter(v=>v.until<=now).length
  if(done)note('tailor',done+' máy may xong')
  if(shop.job)note('tailor','Có món đang may dở')
  rooms.tailor=[tailor.held(shop),tailor.room(shop)]
 }
 if(yard){
  const done=yard.lines.filter(v=>v.until<=now).length,counts=recycle.tally({farm,factory,freight,bistro,market,port:quay,tailor:shop,town},now)
  const loads=Object.keys(recycle.sources).reduce((a,k)=>a+(k==='home'?0:recycle.pending(yard,counts,k)),0)
  if(done)note('recycle',done+' máy tái chế xong')
  if(loads)note('recycle',loads+' chuyến rác chờ phân loại')
  if(yard.job)note('recycle','Có chuyến đang phân loại dở')
  rooms.recycle=[recycle.held(yard),recycle.room(yard)]
 }
 if(grid){
  energy.advance(grid,now)
  const counts=energy.tally({farm,factory,freight,bistro,market,port:quay,tailor:shop,recycle:yard,town},now),dust=grid.plants.filter(p=>p&&energy.dusty(grid,p,now)).length
  const areas=Object.keys(energy.sources).reduce((a,k)=>a+(k==='home'?0:energy.pending(grid,counts,k)),0)
  if(areas)note('energy',areas+' khu chờ nối điện')
  if(dust)note('energy',dust+' trạm phát bám bụi')
  if(energy.charge(grid)>=energy.room(grid))note('energy','Pin đã đầy, hãy bán bớt điện')
  if(grid.job)note('energy','Có khu đang nối dở')
 }
 if(crews){
  const counts=build.tally({farm,factory,freight,bistro,market,port:quay,tailor:shop,recycle:yard,energy:grid,garage:cars,airport:sky,furniture:wood,town},now),at=k=>crews.sites.filter(v=>build.phase(v,now)===k).length
  const jobs=Object.keys(build.sources).reduce((a,k)=>a+(k==='home'?0:build.pending(crews,counts,k)),0)
  if(at('done'))note('build',at('done')+' công trình chờ bàn giao')
  if(at('plan'))note('build',at('plan')+' công trình chờ dựng khối')
  if(jobs&&crews.sites.length<build.yards(crews))note('build',jobs+' đơn đặt xây đang chờ')
 }
 if(cars){
  const counts=garage.tally({farm,factory,freight,bistro,market,port:quay,tailor:shop,recycle:yard,energy:grid,build:crews,airport:sky,furniture:wood,town},now),at=k=>cars.cars.filter(v=>garage.phase(v,now)===k).length
  const jobs=Object.keys(garage.sources).reduce((a,k)=>a+(k==='home'?0:garage.pending(cars,counts,k)),0)
  if(at('done'))note('garage',at('done')+' xe chờ trả khách')
  if(at('fix'))note('garage',at('fix')+' xe chờ lắp hộp máy')
  if(jobs&&cars.cars.length<garage.bays(cars))note('garage',jobs+' xe hỏng đang chờ')
 }
 if(sky){
  const counts=airport.tally({farm,factory,freight,bistro,market,port:quay,tailor:shop,recycle:yard,energy:grid,build:crews,garage:cars,furniture:wood,town},now),at=k=>sky.planes.filter(v=>airport.phase(v,now)===k).length
  const jobs=Object.keys(airport.sources).reduce((a,k)=>a+(k==='home'?0:airport.pending(sky,counts,k)),0)
  if(at('done'))note('airport',at('done')+' chuyến bay đã hạ cánh')
  if(at('seat'))note('airport',at('seat')+' chuyến chờ xếp chỗ')
  if(jobs&&sky.planes.length<airport.bays(sky))note('airport',jobs+' đoàn khách đang đặt vé')
 }
 if(wood){
  const counts=furniture.tally({farm,factory,freight,bistro,market,port:quay,tailor:shop,recycle:yard,energy:grid,build:crews,garage:cars,airport:sky,town},now),at=k=>wood.jobs.filter(v=>furniture.phase(v,now)===k).length
  const jobs=Object.keys(furniture.sources).reduce((a,k)=>a+(k==='home'?0:furniture.pending(wood,counts,k)),0),rent=furniture.rent(wood,counts)
  if(at('done'))note('furniture',at('done')+' món đã khô sơn, chờ giao')
  if(at('saw'))note('furniture',at('saw')+' món chờ xẻ gỗ')
  if(rent>=50)note('furniture',rent+' xu tiền thuê nội thất chờ thu')
  if(jobs&&wood.jobs.length<furniture.bays(wood))note('furniture',jobs+' nơi đang đặt đồ gỗ')
 }
 for(const [key,label] of [['port','Kho cảng'],['tailor','Tủ đồ may'],['recycle','Kho tái chế']])if(rooms[key]){
  const [n,max]=rooms[key]
  if(n>=max*.9){warnings.push(['full',label+' gần đầy, '+n+'/'+max+' chỗ.']);note(key,'Kho gần đầy')}
 }
 if(market)shelfId.forEach((k,i)=>{if(market.inventory[k]?.back>=90)warnings.push(['full','Siêu thị gần đầy '+name(i)+', hãy xếp bớt lên kệ.'])})
 const need=stats(town)
 const lowFood=town.food<need.food*10,lowGoods=town.goods<need.goods*10
 if(lowFood)warnings.push(['need','Thị trấn sắp hết lương thực, còn '+town.food+' suất.'])
 if(lowGoods)warnings.push(['need','Thị trấn sắp hết hàng chế biến, còn '+town.goods+' suất.'])

 // ----- Gợi ý ai đang cần món gì -----
 const senders=['farm','factory','port','tailor','recycle']
 // Mỗi món chỉ gợi ý một nơi nhận, ưu tiên kho gửi nhiều hàng nhất.
 const used=new Set()
 function suggest(to,i,count,why){
  const from=senders.filter(k=>k!==to&&have(k,i)>0&&!used.has(k+i)&&(canMove(k,to,i)||canTruck(k,to,i))).sort((a,b)=>have(b,i)-have(a,i))[0]
  if(!from)return false
  used.add(from+i)
  tips.push({from,to,i,count:Math.min(count,have(from,i)),why})
  return true
 }
 const many=(list,key)=>[...list].sort((a,b)=>Math.max(...senders.map(k=>have(k,b)))-Math.max(...senders.map(k=>have(k,a)))).some(key)
 const ids=wares.map((_,i)=>i)
 if(lowFood)many(ids.filter(i=>i<16&&i!==9),i=>suggest('town',i,6,'Dân cần lương thực'))
 if(lowGoods)many(ids.filter(i=>i>=16),i=>suggest('town',i,6,'Dân cần hàng chế biến'))
 if(quay)for(const s of quay.ships)if(have('port',s.order.i)<s.order.count)suggest('port',s.order.i,s.order.count-have('port',s.order.i),'Tàu đi '+port.places[s.place][0]+' đặt mua')
 if(factory)for(const i of rawIds)if(!have('raw',i)&&have('farm',i)>1)suggest('factory',i,10,'Nhà máy hết '+name(i))
 if(bistro&&!sum(Object.values(at.bistro)))many(ids.filter(i=>specials[i]),i=>suggest('bistro',i,5,'Bếp chưa có món đặc biệt'))
 if(shop)for(const i of Object.keys(materials).map(Number))if(usable(i)){
  const [kind,color]=materials[i]
  if((kind==='dye'?shop.dye[color]:shop[kind])<2)suggest('tailor',i,3,'Xưởng may sắp hết '+(kind==='dye'?'màu '+tailor.colors[color][0].toLowerCase():tailor.goods[kind][1].toLowerCase()))
 }
 if(market)for(const i of ids)if(availableItem(market,shelfId[i])&&!have('market',i))suggest('market',i,10,'Siêu thị hết '+name(i))
 return {
  alerts,warnings,tips:tips.slice(0,8),trucks,ships,rooms,stock,
  value:sum(stock.map(v=>v.total*v.price))+fabric,
  revs:{farm:farm?.rev,factory:factory?.rev,port:quay?.rev,tailor:shop?.rev,recycle:yard?.rev,energy:grid?.rev,build:crews?.rev,garage:cars?.rev,airport:sky?.rev,furniture:wood?.rev},
  open:Object.fromEntries(Object.entries({farm,factory,freight,bistro,market,port:quay,tailor:shop,recycle:yard,energy:grid,build:crews,garage:cars,airport:sky,furniture:wood}).map(([k,v])=>[k,!!v]))
 }
}
