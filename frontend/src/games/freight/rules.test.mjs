import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,dispatch,finish,improve,quote,layout} from './rules.mjs'

test('Đường bị chặn, nhảy nút, lặp, xe quá tải và hàng không phù hợp',()=>{
 const g=fresh(),bag=Array(22).fill(5)
 for(const path of [[5,6,7,8,9],[5,9],[5,0,5,6,1,2,3,4,9],[5,0,1,2,3,4]]){
  assert.throws(()=>dispatch(g,{target:'port',path},bag,0))
 }
 const path=[5,0,1,2,3,4]
 for(const [i,count] of [[9,1],[1,4],[1,-1],[0,1.5]])assert.throws(()=>dispatch(g,{target:'bistro',path,i,count},bag,0))
 assert.ok(bag.every(n=>n===5))
})
test('Lái qua sao, nâng cấp động cơ, nhận cước đúng giờ',()=>{
 const g=fresh(),path=[5,0,1,2,3,4,9]
 assert.ok(path.includes(layout(0).stars[0]))
 const base=quote(g,path,1)
 assert.ok(base.bonus>0)
 g.coins=90;improve(g,'engine')
 dispatch(g,{target:'port',path,reward:999},[],0)
 assert.ok(g.job.duration<base.duration)
 const {until,reward}=g.job
 assert.throws(()=>finish(g,until-1))
 finish(g,until)
 assert.equal(g.coins,reward)
 assert.throws(()=>finish(g,until))
})
test('Ba vùng bản đồ và thưởng đơn hỏa tốc ×1.5 ở chuyến thứ 3',()=>{
 const g=fresh(),path=[5,0,1,2,3,4,9]
 const r0=quote(g,path,1)
 assert.equal(r0.region,0)
 assert.equal(r0.express,false)
 g.done=1
 const r1=quote(g,path,1)
 assert.equal(r1.region,1)
 assert.equal(r1.starVal,12)
 g.done=2
 const r2=quote(g,path,1)
 assert.equal(r2.region,2)
 assert.equal(r2.express,true)
 assert.ok(r2.reward>r0.reward)
})
