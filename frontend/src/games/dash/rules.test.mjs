import test from 'node:test'
import assert from 'node:assert/strict'
import {courses,courseOf,obstacles,pickMap,length,start,input,rank,advance} from './rules.mjs'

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


test('Mỗi ván chọn ngẫu nhiên ba đường khác nhau, đường sau không ngắn hơn đường trước',()=>{
 const seen=new Set()
 for(let i=0;i<400;i++){
  const map=pickMap()
  assert.equal(new Set(map).size,3)
  assert.ok(length(map[0])<=length(map[1])&&length(map[1])<=length(map[2]))
  map.forEach(c=>seen.add(c))
 }
 assert.equal(seen.size,courses.length)
 assert.equal(courseOf({round:2}),2) // phòng của bản cũ
 assert.equal(courseOf({round:1,map:[3,5,6]}),5)
})

test('Máy về đích được trên mọi đường trong 48 giây',()=>{
 const all=Array.from({length:12},(_,i)=>i)
 for(let c=0;c<courses.length;c++){
  const g=start(12,1000,all);g.map=[c,c,c]
  while(g.phase==='race')advance(g,g.at<g.begin?g.begin+50:g.at+50)
  assert.ok(g.time<48,courses[c][0]+' hết giờ')
  assert.equal(g.runners.filter(b=>b.done).length,g.limit)
  assert.equal(obstacles[c].length,courses[c].length-1)
 }
})
