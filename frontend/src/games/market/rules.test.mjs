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
