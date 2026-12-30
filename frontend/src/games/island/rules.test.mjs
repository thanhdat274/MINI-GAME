import test from 'node:test'
import assert from 'node:assert/strict'
import {world,spawn,land,night,weather,act,advance} from './rules.mjs'

test('Bản đồ đảo hoang, ngày đêm và thời tiết',()=>{
 const g=world(1000,1)
 assert.equal(land(0,0),true)
 assert.equal(land(30,30),false)
 assert.equal(night(10),false)
 assert.equal(night(180),true)
 assert.ok(typeof weather(0)==='string')
 const p=spawn('Minh')
 g.people=[p]
 assert.equal(p.hp,100)
 act(g,p,{op:'eat',key:'fruit'})
 assert.equal(p.bag.fruit,1)
 advance(g,2000)
 assert.ok(g.t>=0)
})
