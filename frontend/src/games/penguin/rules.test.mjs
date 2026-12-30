import test from 'node:test'
import assert from 'node:assert/strict'
import {R,start,move,bot,live,nextRadius,simulate,tick} from './rules.mjs'

test('Khởi tạo sân băng và thu nhỏ bán kính',()=>{
 const g=start(4,1000)
 assert.equal(g.pieces.length,4)
 assert.equal(g.radius,R)
 assert.equal(nextRadius(g),R-16)
 assert.equal(live(g).length,4)
})

test('Đẩy chim cánh cụt, mô phỏng và kết thúc vòng',()=>{
 const g=start(4,1000)
 move(g,0,0,80)
 assert.ok(g.moves[0])
 for(const p of live(g))if(p.i)bot(g,p.i)
 const res=simulate(g,true)
 assert.ok(Array.isArray(res.film)&&res.film.length>0)
 assert.equal(tick(g,g.until+1),true)
})
