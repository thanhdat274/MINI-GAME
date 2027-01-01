import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,advance,level,rank,stepMs,edge} from './rules.mjs'

test('Phục vụ tự động, khách vội rời đi, tiền boa và kinh nghiệm',()=>{
 const f=fresh('A',0)
 for(let i=1;i<=8;i++)advance(f,i*99000)
 assert.ok(f.served>0&&f.lost>0&&f.tips>0)
 assert.equal(f.cash,300+20*f.served+f.tips)
 assert.equal(f.xp,10*f.served)
})
test('Nghiên cứu, tuyển dụng, đào tạo và mở chi nhánh',()=>{
 const f=fresh('A',0)
 act(f,'study',{i:1},true)
 assert.throws(()=>act(f,'study',{i:1},true))
 advance(f,stepMs*30)
 assert.deepEqual(f.known,[0,1])
 f.cash=20000
 act(f,'hire',{kind:'cook'},true)
 act(f,'train',{i:2},true)
 assert.equal(f.staff[2].lv,2)
 assert.throws(()=>act(f,'branch',{},true))
 f.xp=5000
 assert.equal(level(f),50)
 assert.equal(rank(f),'Chuỗi nhà hàng quốc tế')
 act(f,'branch',{},true)
 assert.equal(f.branches,1)
})
test('Chuyển bàn có khách, bếp và cửa, mở rộng khi đang phục vụ',()=>{
 const f=fresh('A',0)
 f.cash=10000
 advance(f,6500)
 act(f,'move',{i:13,to:8},true)
 assert.equal(f.orders[0].seat,8)
 act(f,'move',{i:2,to:3},true)
 assert.throws(()=>act(f,'move',{i:32,to:7},true))
 act(f,'move',{i:32,to:17},true)
 for(let i=0;i<3;i++){
  act(f,'expand',{},true)
  assert.ok(edge(f.door,f.n))
  advance(f,99000*(i+1))
 }
 assert.equal(f.n,9)
 assert.ok(f.served>0)
})
test('Không thể bịt lối vào quán',()=>{
 const f=fresh('A',0)
 for(const to of [31,33])act(f,'place',{kind:'pot',to},true)
 assert.throws(()=>act(f,'place',{kind:'pot',to:26},true),/lối đi/)
})
test('Vắng mặt không nhân đôi thu nhập, giới hạn 8 giờ',()=>{
 const f=fresh('A',0)
 advance(f,86400000)
 assert.equal(f.bonus,480*9)
 const cash=f.cash
 advance(f,86400000)
 assert.equal(f.cash,cash)
 act(f,'collect',{},true)
 assert.equal(f.bonus,0)
 assert.equal(f.cash,cash)
})
