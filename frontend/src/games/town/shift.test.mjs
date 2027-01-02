import test from 'node:test'
import assert from 'node:assert/strict'
import {work,manage} from './shift.mjs'
import {fresh as freshCrew,crew,shift,prices} from './crew.mjs'
import {fresh as town} from './rules.mjs'
import {fresh as farm,level} from '../farm/rules.mjs'
import {fresh as factory} from '../factory/rules.mjs'
import {fresh as freight} from '../freight/rules.mjs'
import {fresh as bistro} from '../bistro/rules.mjs'
import {fresh as market} from '../market/rules.mjs'
import {fresh as port} from '../port/rules.mjs'
import {fresh as tailor} from '../tailor/rules.mjs'
import {fresh as recycle} from '../recycle/rules.mjs'
import {fresh as energy} from '../energy/rules.mjs'
import {fresh as build} from '../build/rules.mjs'
import {fresh as garage} from '../garage/rules.mjs'
import {fresh as airport} from '../airport/rules.mjs'
import {fresh as furniture} from '../furniture/rules.mjs'
import {visits} from '../airport/visit.mjs'

const t0=1_800_000_000_000
const make=()=>({farm:farm('A'),factory:factory('A'),freight:freight(),bistro:bistro('A',t0),market:market('A',t0),port:port(7),tailor:tailor(9),recycle:recycle(5),energy:energy(5,t0),build:build(5,t0),garage:garage(5,t0),airport:airport(5,t0),furniture:furniture(5,t0),town:town('A',t0)})
const hire=(lv,...who)=>({...freshCrew(),keep:0,at:t0,staff:Object.fromEntries(who.map(k=>[k,{lv,on:true}]))})
const money=s=>s.farm.coins+s.factory.coins+s.freight.coins+s.bistro.cash+s.market.money+s.port.coins+s.tailor.coins+s.recycle.coins+s.energy.coins+s.build.coins+s.garage.coins+s.airport.coins+s.furniture.coins+s.town.coins
const half=()=>.5
test('Chưa tới ca hoặc đang nghỉ thì không làm gì',()=>{
 const s=make(),c=hire(3,'farm'),old=JSON.stringify(s)
 assert.equal(work(c,s,t0+shift-1,half),false)
 c.staff.farm.on=false
 assert.equal(work(c,s,t0+shift*9,half),false)
 assert.equal(JSON.stringify(s),old)
})
test('Làm từng người ở cấp 1 và cấp 3',()=>{
 const expect={farm:['Thu hoạch','Gieo hạt'],factory:['Xếp mẻ','Lấy nguyên liệu'],freight:['Hoàn thành chuyến','Xuất phát'],bistro:['Trông quán'],market:['Xếp kệ','Tính tiền khách'],port:['Cho tàu xuất bến','Nhận tiền tàu'],tailor:['Cất đồ may','Chạy máy may','Mua vải','Bán đồ may'],recycle:['Cất hàng xanh','Chạy máy tái chế','Phân loại rác'],energy:['Lau trạm phát','Nối điện','Giao hợp đồng điện'],build:['Bàn giao công trình','Mua vật liệu','Dựng khối','Khởi công'],garage:['Trả xe','Mua đồ nghề','Lắp hộp máy','Nhận xe'],airport:['Đón máy bay','Mua đồ dùng','Xếp chỗ khách','Nhận chuyến bay'],furniture:['Giao đồ gỗ','Mua vật liệu gỗ','Xẻ gỗ','Nhận đơn đồ gỗ'],town:['Thu thuế']}
 for(const k of Object.keys(crew)){
  const s=make(),c=hire(3,k),before=money(s)
  s.farm.bag=s.farm.bag.map(()=>9);s.tailor.best[0]=3;s.energy.plants[0].clean=0;s.factory.made=s.market.customers=99
  work(c,s,t0+shift*20,half)
  for(const did of expect[k])assert.ok(c.log[k].did[did],k+' chưa '+did+' '+JSON.stringify(c.log[k]))
  assert.equal(c.log[k].net,money(s)-before,k)
  assert.equal(c.at,t0+shift*20)
  assert.equal(s.town.rev,0)
 }
 const s=make(),c=hire(1,'farm')
 work(c,s,t0+shift*4,half)
 assert.equal(c.log.farm.jobs,0)
 assert.ok(s.farm.plots.every(p=>!p))
})
test('Cả đội mười bốn người chạy bù tối đa 8 giờ, ví luôn đủ và tăng',()=>{
 const s=make(),c=hire(3,...Object.keys(crew)),before=money(s),began=performance.now()
 s.tailor.best[0]=3
 work(c,s,t0+shift*1000,half)
 assert.ok(performance.now()-began<3000)
 assert.equal(c.at,t0+shift*1000)
 assert.ok(money(s)>before)
 assert.ok(c.log.farm.jobs<=14*96)
 assert.ok(level(s.farm)>1)
 assert.ok(s.town.delivered>0)
 if(process.env.SHOW)console.log(money(s)-before,JSON.stringify(c.log,null,1))
})
test('Khách du lịch từ sân bay được cả đội tiếp, riêng Xưởng may chờ chủ tự may',()=>{
 const s=make(),c=hire(3,...Object.keys(crew))
 for(const k of Object.keys(visits))s[k].tour=3
 work(c,s,t0+shift*1000,half)
 // Thợ chỉ may sẵn để bán, khách du lịch muốn món chủ tự may.
 assert.deepEqual(Object.keys(visits).filter(k=>!(s[k].tour<3)),['tailor'])
})
test('Giữ lại tiền để dành và không để ví âm',()=>{
 const s=make(),c=hire(3,...Object.keys(crew))
 const have=money(s)
 c.keep=1000000
 work(c,s,t0+shift,half)
 assert.equal(s.bistro.staff.length,2)
 assert.ok(money(s)>=have-14*14)
 const poor=make(),d=hire(3,'farm','market','tailor')
 poor.farm.coins-=money(poor)
 assert.equal(money(poor),0)
 for(let k=1;k<30;k++){work(d,poor,t0+shift*k,half);assert.ok(money(poor)>=0)}
})
test('Không đụng vào việc chủ đang làm dở',()=>{
 const s=make(),c=hire(3,'freight','port','market')
 s.freight.job={source:'farm',target:'market',i:0,count:1,path:[5],until:t0,reward:9,cargo:'x'}
 s.port.ships=[{...s.port.offers[0],id:50,at:t0,due:t0+9e6}]
 s.market.bill={id:5,items:[{i:0,price:6}],scanned:0,cash:10,arrived:t0+shift-1000,kind:0}
 work(c,s,t0+shift,half)
 assert.equal(s.freight.job.target,'market')
 assert.equal(s.port.ships.length,1)
 assert.equal(s.port.away.length,0)
 assert.equal(s.market.bill.id,5)
})
test('Thuê, nâng cấp, cho nghỉ và chọn cây',()=>{
 const c=freshCrew(),o={money:1000,open:['farm'],now:t0}
 assert.equal(manage(c,{op:'hire',key:'farm'},o)[0],prices[0])
 assert.equal(c.at,t0)
 assert.equal(manage(c,{op:'hire',key:'farm'},{...o,now:t0+9})[0],prices[1])
 assert.equal(c.at,t0)
 assert.throws(()=>manage(c,{op:'hire',key:'farm'},{...o,money:10}),/chưa đủ/)
 assert.throws(()=>manage(c,{op:'hire',key:'port'},o),/mở cơ sở/)
 assert.throws(()=>manage(c,{op:'hire',key:'constructor'},o),/Chọn/)
 assert.throws(()=>manage(c,{op:'keep',value:-5},o))
 assert.throws(()=>manage(c,{op:'crop',value:99},o))
 manage(c,{op:'toggle',key:'farm'},o);assert.equal(c.staff.farm.on,false)
 // Nghỉ rồi vào ca lại thì không được tính bù lúc nghỉ.
 manage(c,{op:'toggle',key:'farm'},{...o,now:t0+1e7});assert.equal(c.at,t0+1e7)
 manage(c,{op:'crop',value:0},o)
 const s=make();c.keep=0;c.staff.farm.lv=2
 work(c,s,t0+1e7+shift,half)
 assert.ok(s.farm.plots.every(p=>p.seed===0))
})
