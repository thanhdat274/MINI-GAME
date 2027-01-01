const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const market=require('./market')
const {fresh,tick,act,unlocked,capacity,total,limit}=require('../../../frontend/src/games/market/rules.mjs')
test('Demand, stock, price lock and precise change',()=>{
 const g=fresh('Shop',0)
 for(let i=0;i<3;i++)act(g,{op:'price',i,value:99},0)
 tick(g,10)
 assert.equal(g.bill,null)
 act(g,{op:'price',i:0,value:5})
 tick(g,20)
 const b=g.bill
 assert.equal(total(b),10)
 act(g,{op:'price',i:0,value:8})
 assert.equal(total(b),10)
 assert.throws(()=>act(g,{op:'stock',i:10}))
 assert.throws(()=>act(g,{op:'order',i:0,value:-1}))
 const data={bill:b.id}
 assert.throws(()=>act(g,{op:'pay',...data,value:10},20))
 for(let i=0;i<2;i++)act(g,{op:'scan',...data,i},20)
 assert.throws(()=>act(g,{op:'pay',...data,value:0},20))
 act(g,{op:'pay',...data,value:10},20)
 assert.equal(g.money,150)
 assert.throws(()=>act(g,{op:'pay',...data,value:10},20))
})
test('Expansion, staff, fees, scanner, decorations and daily books',()=>{
 const g=fresh('A',0)
 g.opening=g.money=5000
 for(let i=0;i<3;i++)act(g,{op:'expand',i})
 assert.equal(unlocked(g),12)
 assert.throws(()=>act(g,{op:'expand',i:3}))
 const max=limit(g,0)
 for(const key of ['scanner','cashier','stocker','racks','neon','plants'])act(g,{op:'upgrade',key},0)
 assert.equal(limit(g,0),max+1)
 assert.equal(capacity(g),12)
 assert.throws(()=>act(g,{op:'upgrade',key:'scanner'}))
 for(let i=0;i<12;i++)act(g,{op:'order',i,value:10})
 for(let n=0;n<8;n++){
  tick(g,n*10000)
  assert.ok(g.bill)
  if(!n){
   act(g,{op:'scan',i:0,bill:g.bill.id})
   assert.equal(g.bill.items.length,g.bill.scanned)
   tick(g,6500)
   assert.ok(g.bill)
   act(g,{op:'pay',bill:g.bill.id,value:g.bill.cash-total(g.bill)},6500)
  }else tick(g,n*10000+6000)
 }
 assert.equal(g.customers,8)
 assert.equal(g.day,2)
 assert.equal(g.history[0].fees,22)
 assert.equal(g.history[0].net,g.money-5000)
 act(g,{op:'toggle',key:'cashier'})
 assert.equal(g.on.cashier,false)
})
test('4 shared seats, stale checkout, reconnect, guest expiry',()=>{
 const db=new DatabaseSync(':memory:')
 let now=10000,api=market(db,()=>now),code
 function call(id,op='sync',d={},status=200){
  let out
  api(op,{code,name:'P'+id,...d},'guest'+id,(r,s=200)=>{
   assert.equal(s,status,r.error)
   out=r
  })
  return out
 }
 const first=call(0)
 code=first.code
 for(let i=1;i<4;i++)assert.equal(call(i).guests.length,i)
 call(4,'sync',{},409)
 let g=first.g
 for(let i=0;i<2;i++)g=call(i,'scan',{i,bill:1,rev:g.rev}).g
 const sold=total(g.bill),payment={rev:g.rev,bill:1,value:g.bill.cash-sold}
 call(3,'pay',payment)
 call(0,'pay',payment,409)
 api=market(db,()=>now)
 assert.equal(call(0).g.money,140+sold)
 now+=31000
 assert.deepEqual(call(4).guests,['P4'])
 db.close()
})
test('Shelf edits do not interrupt a pending scan or pay an order twice',()=>{
 const db=new DatabaseSync(':memory:')
 const api=market(db,()=>500)
 let code
 function call(id,op,d={},expected=200){
  let state
  api(op,{code,...d},id,(r,status=200)=>{assert.equal(status,expected);state=r})
  return state
 }
 const initial=call('owner','sync')
 code=initial.code
 call('partner','sync')
 const rev=initial.g.rev,bill=initial.g.bill,change=bill.cash-total(bill)
 call('partner','order',{i:0,value:1,rev})
 call('owner','scan',{i:0,bill:1,rev})
 call('partner','scan',{i:0,bill:1,rev},409)
 call('owner','scan',{i:1,bill:1,rev})
 assert.equal(call('owner','pay',{bill:1,value:change,rev}).g.money,140-3+total(bill))
 call('partner','pay',{bill:1,value:change,rev},409)
 db.close()
})
