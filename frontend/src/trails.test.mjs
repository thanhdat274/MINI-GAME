import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gameIds,stages} from './trails.mjs'
import {PUZZLES,isLogical} from './games/nonogram/puzzles.mjs'
import {LEVELS, freshGame} from './games/breakout/rules.mjs'
import {DIFFICULTIES as pong} from './games/pingpong/rules.mjs'
import {DIFFICULTIES as shuttle} from './games/dacau/rules.mjs'
import {DIFFICULTIES as sticks} from './games/danhchuyen/rules.mjs'
import {DIFFICULTIES as bubbles} from './games/bubbles/rules.mjs'
test('Mỗi trò và hướng dẫn có đủ ba mục tiêu khác nhau',()=>{
 const src=file=>readFileSync(new URL(file,import.meta.url),'utf8')
 const ids=Array.from(src('Home.jsx').matchAll(/\{id:\s*'([^']+)',\s*group:/g),m=>m[1])
 const covers=Array.from(src('hall/guides.jsx').matchAll(/cover:\s*'([^']+)'/g),m=>m[1])
 assert.deepEqual(new Set(gameIds),new Set(ids))
 assert.deepEqual(new Set(gameIds),new Set(covers))
 for(const id of ids){
  const list=stages(id)
  assert.deepEqual(list.map(s=>s.level),['Dễ','Vừa','Khó'])
  assert.equal(new Set(list.map(s=>s.goal)).size,3)
  assert.ok(list.every(s=>s.goal&&s.seconds>0))
 }
})
test('Sáu tranh bổ sung giải được bằng suy luận hàng và cột',()=>{
 for(const p of PUZZLES.slice(24))assert.ok(isLogical(p.grid),p.id)
})
test('Cao thủ siết cửa sổ bắt bóng, tăng tốc và rút ngắn thời gian phản ứng',()=>{
 assert.ok(pong.master.reaction<pong.kho.reaction)
 assert.ok(shuttle.master.aimError<shuttle.kho.aimError)
 assert.ok(sticks.master.catchEnd-sticks.master.catchStart<sticks.kho.catchEnd-sticks.kho.catchStart)
 assert.ok(bubbles.master.dropEvery<bubbles.kho.dropEvery)
 assert.ok(freshGame({difficulty:'master'}).ballSpeed>freshGame({difficulty:'kho'}).ballSpeed)
 for(const level of LEVELS.slice(10))assert.ok(level.rows.every(r=>r.length===10))
})
