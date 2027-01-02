import test from 'node:test'
import assert from 'node:assert/strict'
import {survey} from './chain.mjs'
import {canMove,canTruck,moveCall,waysOut,truckLink,canSell} from './logistics.mjs'
import {fresh as town} from './rules.mjs'
import * as farm from '../farm/rules.mjs'
import * as factory from '../factory/rules.mjs'
import * as freight from '../freight/rules.mjs'
import * as bistro from '../bistro/rules.mjs'
import * as market from '../market/rules.mjs'
import * as port from '../port/rules.mjs'
import * as tailor from '../tailor/rules.mjs'
import * as recycle from '../recycle/rules.mjs'
import * as energy from '../energy/rules.mjs'
import * as build from '../build/rules.mjs'
import * as garage from '../garage/rules.mjs'
import * as airport from '../airport/rules.mjs'
import * as furniture from '../furniture/rules.mjs'

const now=1e9
const none={farm:null,factory:null,freight:null,bistro:null,market:null,port:null,tailor:null,recycle:null,energy:null,build:null,garage:null,airport:null,furniture:null}
const all=()=>({farm:farm.upgrade(farm.fresh('A')),factory:factory.fresh('A'),freight:freight.fresh(),bistro:bistro.fresh('A',now),market:market.fresh('A',now),port:port.fresh(1),tailor:tailor.fresh(1),recycle:recycle.fresh(1),energy:energy.fresh(1,now),build:build.fresh(1,now),garage:garage.fresh(1,now),airport:airport.fresh(1,now),furniture:furniture.fresh(1,now)})
test('Thị trấn chưa mở trò nào vẫn xem được',()=>{
 const r=survey(none,town('A',now),now)
 assert.deepEqual([r.stock,r.tips,r.trucks,r.ships,r.value],[[],[],[],[],0])
 assert.equal(Object.values(r.open).some(Boolean),false)
})
test('Một món nằm ở nhiều kho gộp thành một dòng, đúng giá trị',()=>{
 const s=all()
 s.farm.bag[0]=5;s.tailor.bag[22]=2;s.recycle.bag[32]=3
 const r=survey(s,town('A',now),now),carrot=r.stock.find(v=>v.id===0)
 assert.deepEqual(carrot.at,{farm:5,raw:2,port:4})
 assert.equal(carrot.total,11)
 assert.deepEqual(r.stock.find(v=>v.id===22).at,{tailor:2})
 assert.deepEqual(r.stock.find(v=>v.name==='Bánh mì').at,{market:5})
 assert.deepEqual(r.stock.find(v=>v.id===32).at,{recycle:3})
 assert.ok(r.value>=11*4+2*24+3*34)
 assert.equal(new Set(r.stock.map(v=>v.id)).size,r.stock.length)
})
test('Báo việc cần làm, xe và tàu đang chạy',()=>{
 const s=all()
 s.farm.plots[0]={seed:0,ready:now-1};s.farm.trips[9]={count:0,ready:now+10000}
 s.freight.job={source:'harbor',target:'market',i:0,count:2,cargo:'🥕 Cà rốt',at:now-5000,until:now-1,path:[5]}
 s.bistro.at=now-700000
 market.tick(s.market,now)
 s.port.ships.push({...s.port.offers[0],id:1,at:now,due:now+60000})
 s.port.away.push({id:2,cls:0,place:0,at:now-90,until:now-1})
 s.tailor.lines.push({id:1,i:0,count:1,at:0,until:now})
 s.energy.cell=600
 s.garage.cars.push({id:1,source:'home',size:0,step:'dry',until:now})
 s.airport.planes.push({id:1,source:'home',size:0,step:'fly',until:now})
 s.furniture.jobs.push({id:1,source:'home',size:0,step:'dry',until:now})
 s.build.sites.push({id:1,source:'home',size:0,step:'trim',until:now})
 s.recycle.lines.push({id:1,k:0,count:1,at:0,until:now})
 s.port.bag[0]=40
 const r=survey(s,town('A',now),now)
 for(const k of ['farm','factory','freight','bistro','market','port','tailor','recycle','energy','build','garage','airport','furniture'])assert.ok(r.alerts[k]?.length,k)
 assert.deepEqual(r.trucks.map(v=>[v.from,v.to]),[['farm','town'],['port','market']])
 assert.equal(r.trucks[0].until-r.trucks[0].at,45000)
 assert.deepEqual(r.ships.map(v=>v.state),['dock','away'])
 assert.ok(r.warnings.some(([k])=>k==='full'))
})
test('Gợi ý chỉ nêu tuyến có thật và không vượt số hàng đang có',()=>{
 const s=all(),g=town('A',now)
 s.farm.bag=s.farm.bag.map(()=>3);s.factory.bag=s.factory.bag.map((_,i)=>i>15?4:0)
 s.tailor.bag=s.tailor.bag.map((_,i)=>i>21?1:0)
 g.food=g.goods=1
 const {tips}=survey(s,g,now),seen=new Set()
 assert.ok(tips.length>3)
 for(const t of tips){
  assert.ok(canMove(t.from,t.to,t.i)||canTruck(t.from,t.to,t.i))
  assert.ok(t.count>0&&t.count<=s[t.from].bag[t.i])
  assert.ok(!seen.has(t.from+t.i));seen.add(t.from+t.i)
 }
 assert.ok(tips.some(t=>t.to==='town'))
})
test('Mỗi món chỉ hiện nơi nhận hợp lệ',()=>{
 assert.deepEqual(waysOut('farm',9),['market','port','tailor'])
 assert.deepEqual(waysOut('tailor',22),['market','town','port'])
 assert.deepEqual(waysOut('recycle',30),['market','town','port'])
 assert.deepEqual(waysOut('raw',0),[])
 assert.throws(()=>moveCall('factory','market',16,1,{}))
 assert.deepEqual(moveCall('farm','port',0,2,{port:3}),['port/import',{rev:3,source:'farm',i:0,count:2}])
 assert.equal(truckLink('port','market',4),'/van-chuyen-hang-hoa?don=harbor&to=market&item=4')
 assert.equal(canSell('port',0),false)
})
