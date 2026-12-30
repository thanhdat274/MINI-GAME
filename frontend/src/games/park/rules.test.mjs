import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,start,event,forecast,score,act,advance} from './rules.mjs'

test('Khởi tạo công viên và dự báo khách',()=>{
 const g=start(2,0,1000,1)
 assert.equal(modes.length,5)
 assert.ok(event(g)>=0)
 const p=g.parks[0]
 const fc=forecast(g,p)
 assert.ok(fc&&typeof fc==='object')
 assert.ok(score(p)>=0)
})

test('Xây công trình và qua ngày',()=>{
 const g=start(1,1,1000,1)
 assert.ok(g.parks[0].lots.length>0)
 advance(g,g.until+1000)
 assert.ok(g.day>=1)
})
