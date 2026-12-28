import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,move,levels} from './game.mjs'

for(const level of levels) test(level.name+' - every first click is safe',()=>{
  const initial=fresh(level)
  for(let i=0;i<initial.cells.length;i++){
    const {cells}=move(initial,i)
    assert.equal(cells.filter(c=>c.mine).length,level.mines)
    assert.equal(cells[i].count,0)
    assert.ok(cells[i].open)
    assert.ok(!cells.some(c=>c.mine&&c.open))
    cells.forEach((c,j)=>{
      if(Math.abs(i%level.cols-j%level.cols)<=1 &&
         Math.abs(Math.floor(i/level.cols)-Math.floor(j/level.cols))<=1)
        assert.ok(c.open&&!c.mine)
    })
  }
})

test('flags, clock, loss and victory',()=>{
  const flagged=move(fresh(levels[0]),0,true)
  assert.equal(move(flagged,0),flagged)
  assert.equal(flagged.status,'ready')
  let game=move(flagged,1,false,100)
  assert.equal(game.start,100)
  const mine=game.cells.findIndex(c=>c.mine)
  const lost=move(game,mine)
  assert.equal(lost.status,'lost')
  assert.equal(move(lost,0,true),lost)
  game=move(game,0,true)
  for(const [i,c] of game.cells.entries()) if(!c.mine) game=move(game,i)
  assert.equal(game.status,'won')
  assert.equal(game.cells.filter(c=>c.flag).length,10)
})
