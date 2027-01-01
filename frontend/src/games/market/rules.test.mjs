import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,tick,capacity,unlocked} from './rules.mjs'

test('Khởi tạo siêu thị, nhập hàng, xếp kệ và chỉnh giá',()=>{
 const now=10000
 const g=fresh('Minh',now)
 assert.equal(capacity(g),6)
 assert.equal(unlocked(g),3)
 const money=g.money
 act(g,{op:'order',i:0,value:1},now+100)
 assert.ok(g.money<money)
 assert.ok(g.inventory[0].back>=1)
 act(g,{op:'stock',i:0},now+200)
 assert.ok(g.inventory[0].shelf>0)
 act(g,{op:'price',i:0,value:5},now+300)
 assert.equal(g.inventory[0].price,5)
 tick(g,now+15000)
 assert.ok(g.rev>=0)
})

test('Mùa, sự kiện theo ngày và khách đặc biệt',async()=>{
 const {limit,season,happening,guests,buyPrice,total,goods}=await import('./rules.mjs')
 const g=fresh('Minh',0)
 assert.deepEqual([season(g),happening(g)],[0,0])
 assert.deepEqual([1,4,7,10,13].map(day=>season({day})),[0,1,2,3,0])
 assert.ok(limit(g,0)>limit({...g,day:9},0))
 const cheap=[1,2,3,4].find(day=>happening({day})===3)
 assert.ok(buyPrice({day:cheap},5)<goods[5][2])
 const kinds=new Set();let now=0
 for(let k=0;k<20;k++){
  for(const v of g.inventory)v.shelf=12
  tick(g,now+=5000)
  const b=g.bill,money=g.money,value=total(b)
  if(b.kind)kinds.add(b.kind)
  while(b.scanned<b.items.length)act(g,{op:'scan',i:b.scanned,bill:b.id},now)
  act(g,{op:'pay',bill:b.id,value:b.cash-value},now)
  assert.equal(g.money-money,value+(b.kind===1?Math.ceil(value*.2):b.kind===3?12:0))
 }
 assert.equal(kinds.size,guests.length-1)
})
