import test from 'node:test'
import assert from 'node:assert/strict'
import {lowest,highest,payout,newShip,loaded,score,prize,week,weekEnds} from './trade.mjs'
import {held,take,put} from './stores.mjs'
import {fresh as town} from './rules.mjs'
import {fresh as farm} from '../farm/rules.mjs'
import {fresh as factory} from '../factory/rules.mjs'
import {fresh as tailor,room} from '../tailor/rules.mjs'

test('Giá chợ, phí và tuần',()=>{
 assert.deepEqual([lowest(1),highest(1),lowest(0)],[8,32,2])
 assert.equal(payout(100),95);assert.equal(payout(1),0)
 const t=1_800_000_000_000
 assert.equal(week(weekEnds(t)-1),week(t));assert.equal(week(weekEnds(t)),week(t)+1)
})
test('Tàu chung luôn ra cùng một kết quả và lớn theo nhóm',()=>{
 assert.deepEqual(newShip(3,9,0,4,1),newShip(3,9,0,4,1))
 const goal=s=>s.items.reduce((a,v)=>a+v[1],0)
 assert.ok(goal(newShip(3,9,0,10,0))>goal(newShip(3,9,0,1,0)))
 const s=newShip(3,9,0,1,0);assert.equal(loaded(s),false)
 s.have=s.items.map(v=>v[1]);assert.equal(loaded(s),true)
})
test('Lấy từ nhiều kho, cất đúng nơi, kho đầy thì không mất hàng',()=>{
 const s={farm:farm('A'),factory:factory('A'),tailor:tailor(9),port:null}
 s.farm.bag[16]=2;s.factory.bag[16]=3
 assert.throws(()=>take(s,16,6));assert.equal(held(s,16),5)
 take(s,16,4);assert.equal(held(s,16),1)
 assert.ok(put(s,0,3));assert.equal(s.farm.bag[0],3)
 assert.ok(put(s,22,room(s.tailor)));assert.equal(put(s,22,1),false)
 assert.equal(put({farm:null,factory:s.factory},0,1),false)
 assert.equal(put({farm:null,factory:s.factory},16,1),true)
})
test('Điểm thi đua và phần thưởng',()=>{
 const g=town('A',0),a=score(g,100)
 assert.equal(a.wealth,10);assert.equal(score(g,-5).wealth,0);assert.equal(score(g,9e9).wealth,200)
 g.lv[1]=2;assert.equal(score(g,100).beauty,a.beauty+10)
 assert.deepEqual([prize(1,3),prize(3,3),prize(4,9),prize(1,2)],[500,200,50,50])
})
