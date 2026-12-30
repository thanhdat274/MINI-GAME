import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,start,minimum,wealth,price,repair,act,advance,view} from './rules.mjs'

test('Khởi tạo đấu giá kho và kiểm tra tài sản',()=>{
 const now=1000
 const g=start(4,1,now,1,1,5,false)
 assert.equal(g.players.length,4)
 assert.ok(modes.length>=7)
 assert.ok(minimum(g)>=0)
 assert.ok(wealth(g,g.players[0])>0)
 const v=view(g,0)
 assert.ok(v&&typeof v==='object')
})

test('Trả giá và chuyển lượt đấu giá',()=>{
 const now=1000
 const g=start(3,1,now,1,1,5,false)
 const min=minimum(g)
 assert.ok(min>=0)
 advance(g,g.until+1000)
 assert.ok(g.day>=1)
 const sample={id:0,broken:true}
 assert.ok(price(g,sample)>=0)
 assert.ok(repair(sample)>0)
})
