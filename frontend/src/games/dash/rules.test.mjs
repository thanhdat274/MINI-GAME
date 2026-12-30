import test from 'node:test'
import assert from 'node:assert/strict'
import {courses,length,start,input,rank,advance} from './rules.mjs'

test('Khởi tạo đường đua vượt chướng ngại 3D',()=>{
 const g=start(6,1000,[1,2,3,4,5])
 assert.equal(g.runners.length,6)
 assert.ok(courses.length>=3)
 assert.ok(length(0)>0)
})

test('Điều khiển đổi làn, nhảy và xếp hạng',()=>{
 const g=start(6,1000,[1,2,3,4,5])
 input(g,0,2,true)
 advance(g,g.begin+1000)
 const sorted=rank(g)
 assert.equal(sorted.length,6)
 assert.equal(g.phase,'race')
})
