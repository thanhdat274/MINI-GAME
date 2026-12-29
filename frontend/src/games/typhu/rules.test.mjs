import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,step,worth,rent,winner,auto} from './rules.mjs'

test('Đi thêm qua bến dùng vé và nhận lại vé',()=>{
  const g=fresh()
  g.players[0].pos=18
  const s=step(step(g,'roll'),'extra')
  assert.deepEqual(s.players[0],{pos:0,cash:880,tickets:2})
  assert.equal(g.players[0].pos,18)
})
test('Mua cùng vùng và xây giữ nguyên tổng tài sản',()=>{
  const g=step(step(fresh(),'roll'),'move')
  g.land[2]={id:0,level:0}
  const s=step(g,'buy')
  assert.equal(rent(s,1),90)
  assert.equal(rent(s,2),110)
  assert.equal(worth(s,0),worth(g,0))
  s.turn=2
  s.phase='deal'
  const built=step(s,'buy')
  assert.equal(rent(built,1),150)
  assert.equal(worth(built,0),worth(s,0))
})
test('Tiền thuê chuyển cho chủ đất, âm tiền kết thúc ngay',()=>{
  const g=fresh()
  g.land[1]={id:1,level:1}
  g.players[0].cash=109
  const s=step(step(g,'roll'),'move')
  assert.equal(s.players[1].cash,810)
  assert.equal(s.phase,'end')
  assert.equal(winner(s),1)
})
test('Chơi đủ số lượt và hòa khi tài sản bằng nhau',()=>{
  for(const n of [16,30]){
    let g=fresh(true,n)
    for(let i=0;i<6*n;i++) g=step(g,g.turn%2?auto(g):g.phase==='deal'?'pass':g.phase,0.7)
    assert.equal(g.phase,'end')
    assert.equal(g.turn,n*2)
    assert.equal(winner(fresh()),-1)
  }
})
