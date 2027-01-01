import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,advance,formulas,rawIds} from './rules.mjs'
test('Xếp hàng, hủy mẻ cuối, tăng tốc một lần và chạy khi đóng trang',()=>{
 const g=fresh('A')
 g.raw[10]=4
 act(g,{op:'produce',i:0,recipe:0,count:2},0)
 assert.equal(g.raw[10],0)
 act(g,{op:'cancel',i:0,recipe:10000},1000)
 assert.equal(g.raw[10],2)
 assert.throws(()=>act(g,{op:'cancel',i:0,recipe:0},2000))
 act(g,{op:'produce',i:0,recipe:0,count:1},2500)
 act(g,{op:'boost',i:0,recipe:0},3000)
 assert.throws(()=>act(g,{op:'boost',i:0,recipe:0},3500))
 assert.equal(g.lines[0].queue[1].start,8000)
 advance(g,8000)
 assert.equal(g.bag[16],1)
 advance(g,18000);advance(g,19000)
 assert.equal(g.bag[16],2)
 assert.equal(g.made,2)
})
test('Mọi công thức dùng mã hàng hợp lệ và trừ nguyên liệu đúng một lần',()=>{
 for(const [recipe,r] of formulas.entries()){
  const g=fresh('A')
  g.raw.fill(0)
  for(const [k,n] of r.parts){
   if(k<16)assert.ok(rawIds.includes(k))
   ;(k<16?g.raw:g.bag)[k]=n
  }
  const cmd={op:'produce',i:r.line,recipe,count:1}
  act(g,cmd,0)
  assert.throws(()=>act(g,cmd,0))
  advance(g,999999)
  assert.equal(g.bag[r.out],r.yield||1)
  assert.equal(g.raw.reduce((a,b)=>a+b,0),0)
 }
})
test('Bốn máy chạy đồng thời, dùng bán thành phẩm cho hamburger',()=>{
 const g=fresh('An')
 g.raw[10]=2;g.raw[2]=1;g.raw[7]=1;g.bag[16]=1
 for(const [i,recipe] of [0,2,3,7].entries())act(g,{op:'produce',i,recipe,count:1},0)
 assert.ok(g.lines.every(l=>l.queue.length===1))
 advance(g,30000)
 act(g,{op:'produce',i:1,recipe:4,count:1},30000)
 advance(g,60000)
 assert.equal(g.bag[20],1)
 assert.equal(g.bag[18]+g.bag[19]+g.raw[2],0)
})
