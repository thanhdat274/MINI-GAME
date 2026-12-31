import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,play,level,land,price} from './rules.mjs'

test('Khởi tạo nông trại, gieo, tưới, thu hoạch và bán',()=>{
 const f=fresh('Lan')
 assert.equal(level(f),1)
 assert.ok(land(f)>0)
 assert.ok(price(f,0)>0)
 const now=1000000
 play(f,'plant',0,0,now,true)
 assert.equal(f.plots[0].seed,0)
 play(f,'water',0,0,now+100,true)
 assert.equal(f.plots[0].wet,true)
 f.plots[0].ready=now
 play(f,'harvest',0,0,now+1000,true)
 assert.ok(f.bag[0]>0)
 const coins=f.coins
 play(f,'sell',0,0,now+2000,true)
 assert.ok(f.coins>coins)
})
