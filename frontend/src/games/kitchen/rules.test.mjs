import test from 'node:test'
import assert from 'node:assert/strict'
import {profile,buy,reward,create,advance,act,recipe,shops,shifts} from './rules.mjs'
function make(g,o){
 const send=(kind,value)=>assert.equal(act(g,0,{id:o.id,rev:o.rev,kind,value}),'')
 recipe(g,o).forEach(i=>send('pick',i))
 send('prep');send('prep');send('stove')
 return send
}
test('Phục vụ 15 món tại 5 quán, trả thưởng đúng một lần',()=>{
 const wallet=profile()
 for(let i=0;i<shops.length;i++){
  const g=create(i,wallet.levels,['A'])
  for(let dish=0;dish<3;dish++){
   const o=g.orders[0];o.dish=dish
   const send=make(g,o)
   advance(g,5);send('plate');if(o.drink)send('pour');send('serve');advance(g,6)
  }
  assert.equal(g.served,3)
  advance(g,90)
  assert.ok(reward(wallet,g,'ca'+i))
  assert.ok(!reward(wallet,g,'ca'+i))
 }
 assert.ok(buy(wallet,'shop',1))
 assert.ok(!buy(wallet,'shop',1))
 assert.ok(buy(wallet,'upgrade',0))
 assert.equal(wallet.levels[0],1)
})
test('Sai nguyên liệu, hỏng món, khách bỏ đi và hết giờ',()=>{
 const g=create(0,[0,0,0],['A']),o=g.orders[0]
 assert.ok(act(g,0,{kind:'pick',id:o.id,rev:0,value:2}))
 assert.equal(o.until,25.5)
 const send=make(g,o)
 advance(g,10);assert.equal(o.stage,'burnt')
 send('redo')
 advance(g,16);assert.equal(o.stage,'angry')
 assert.equal(g.burnt,1)
 advance(g,80);assert.ok(g.end)
})
test('Bếp có hạn, đồ uống, khách VIP và ba loại ca',()=>{
 const g=create(0,[0,0,0],['A']),[a,b,c]=[0,1].map(i=>g.orders[i])
 make(g,a);make(g,b)
 advance(g,4.1)
 const third=g.orders.find(o=>o?.id===3)
 assert.ok(third.drink)
 assert.throws(()=>make(g,third),/kín/)
 assert.equal(act(g,0,{id:1,rev:a.rev,kind:'plate'}),'')
 assert.equal(act(g,0,{id:3,rev:third.rev,kind:'stove'}),'')
 const pay=(vip,shift)=>{
  const g=create(0,[0,0,0],['A'],shift),o=g.orders[0]
  o.vip=vip;o.dish=1;make(g,o);advance(g,3.1);o.until=g.time;
  o.until+=o.patience/2
  act(g,0,{id:1,rev:o.rev,kind:'plate'});act(g,0,{id:1,rev:o.rev,kind:'serve'})
  return g.cash
 }
 assert.equal(pay(true,0),pay(false,0)*2)
 assert.ok(pay(false,1)>pay(false,0)&&pay(false,2)<pay(false,0))
 assert.equal(shifts.length,3)
})
test('Giới hạn nâng cấp và mở khóa đủ quán',()=>{
 const w=profile()
 assert.ok(!buy(w,'shop',1))
 w.coins=5000
 for(let i=1;i<=4;i++)assert.ok(buy(w,'shop',i))
 for(let i=0;i<3;i++){
  for(let j=0;j<3;j++)assert.ok(buy(w,'upgrade',i))
  assert.ok(!buy(w,'upgrade',i))
 }
})
