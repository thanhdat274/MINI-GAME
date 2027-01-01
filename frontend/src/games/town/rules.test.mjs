import test from 'node:test'
import assert from 'node:assert/strict'
import {addMissing,fresh,stats,act,advance,minute,festival,zone} from './rules.mjs'
test('Giữ đường thông, chỗ ở và các cơ sở ban đầu',()=>{
 const g=fresh('A',0)
 for(const p of [13,57,36,14])assert.throws(()=>act(g,{op:'remove',p}))
 assert.throws(()=>act(g,{op:'build',kind:'park',p:0}))
 act(g,{op:'move',from:13,p:24})
 assert.equal(g.land[24],'farm')
 assert.equal(g.coins,180)
 act(g,{op:'build',kind:'school',p:13})
 assert.equal(stats(g).jobs,39)
 assert.throws(()=>act(g,{op:'expand'}))
})
test('Thị trấn cũ được thêm cảng và xưởng may vào ô trống sát đường',()=>{
 const g=fresh('A',0)
 delete g.land[50];delete g.land[2]
 assert.ok(addMissing(g))
 assert.ok(['port','tailor'].every(k=>Object.values(g.land).includes(k)))
 assert.equal(addMissing(g),false)
 act(g,{op:'build',kind:'park',p:2})
})
test('Lễ hội, giới hạn 8 giờ và mở rộng',()=>{
 const g=fresh('A',0)
 advance(g,minute*9)
 assert.ok(festival(g.tick))
 const tax=g.tax
 advance(g,minute*10)
 assert.equal(g.tax-tax,6)
 advance(g,minute*1000)
 assert.equal(g.events,49)
 assert.equal(advance(g,minute*1000),false)
 act(g,{op:'collect'})
 act(g,{op:'expand'})
 act(g,{op:'expand'})
 assert.equal(g.n,11)
 assert.throws(()=>act(g,{op:'expand'}))
 assert.deepEqual([8,15,40,90].map(zone),[0,1,2,3])
})
