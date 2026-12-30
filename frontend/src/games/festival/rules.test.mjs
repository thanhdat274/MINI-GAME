import test from 'node:test'
import assert from 'node:assert/strict'
import {games,lengths,start,input,ranking,advance,view,needle} from './rules.mjs'

test('Khởi tạo đại hội và kiểm tra view/ranking',()=>{
 const now=1000
 const g=start(4,0,[1,2,3],now,1,42)
 assert.equal(g.order.length,lengths[0])
 assert.equal(g.totals.length,4)
 assert.equal(g.phase,'play')
 assert.ok(games.length>=8)
 assert.ok(needle(now+500,now)>=0&&needle(now+500,now)<=100)
 const v=view(g,0,now+4000)
 assert.ok(v&&typeof v==='object')
 assert.equal(v.order.length,lengths[0])
 const ranks=ranking([10,30,30,5])
 assert.equal(ranks[0].rank,1)
 assert.equal(ranks[1].rank,1)
 assert.equal(ranks[3].rank,4)
})

test('Chuyển vòng khi hết giờ',()=>{
 const now=1000
 const g=start(2,0,[1],now,1,7)
 input(g,0,{key:0,at:g.begin+100})
 advance(g,g.until+10)
 assert.equal(g.phase,'break')
 assert.equal(g.history.length,1)
})
