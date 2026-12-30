import test from 'node:test'
import assert from 'node:assert/strict'
import {species,zones,fresh,level,advantage,encounter,chance,action} from './rules.mjs'

test('Khởi tạo thú cưng và đủ 6 vùng phiêu lưu',()=>{
 assert.equal(zones.length,6)
 assert.equal(species.length,12)
 const s=fresh(0)
 assert.equal(s.team.length,1)
 assert.equal(level(s.team[0]),1)
 assert.equal(advantage(0,3),true)
})

test('Gặp thú hoang và chiến đấu theo lượt',()=>{
 const s=fresh(0)
 encounter(s,0,'wild')
 assert.ok(s.battle)
 assert.ok(chance(s.battle)>=18&&chance(s.battle)<=95)
 action(s,0)
 assert.ok(!s.battle||s.battle.round>=2)
})
