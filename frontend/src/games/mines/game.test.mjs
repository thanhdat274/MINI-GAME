import test from 'node:test'
import assert from 'node:assert/strict'
import {around,deduce,fresh,hint,move,levels} from './game.mjs'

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

test('fair boards can be finished by reasoning alone',()=>{
  for(const level of levels) for(let n=0;n<(level.cols===30?4:15);n++) {
    let game=move(fresh(level,true),Math.floor(level.cols*level.rows/2),false,0)
    assert.equal(game.cells.filter(c=>c.mine).length,level.mines)
    game.cells.forEach((c,i)=>assert.equal(c.count,around(level,i).filter(j=>game.cells[j].mine).length))
    for(let turn=0;game.status==='playing';turn++) {
      const step=hint(game)
      assert.ok(step&&!game.cells[step.cell].mine&&!game.cells[step.cell].open)
      game=move(game,step.cell)
    }
    assert.equal(game.status,'won')
  }
})

test('chording opens the rest once enough flags are placed',()=>{
  const level={cols:3,rows:3,mines:1}
  const cells=Array.from({length:9},(_,i)=>({count:Number([1,3,4].includes(i)),mine:i===0,open:i===4}))
  const game={level,cells,status:'playing',start:0}
  assert.equal(move(game,4),game)
  assert.equal(move(move(game,0,true),4).status,'won')
  const lost=move(move(game,1,true),4)
  assert.equal(lost.status,'lost')
  assert.ok(lost.cells[0].hit)
})

test('hints never look at the hidden mines',()=>{
  const level={cols:2,rows:2,mines:1}
  const cells=[{count:1,open:true},{count:0,mine:true},{count:1},{count:1}]
  assert.equal(deduce(cells,level),null)
  assert.equal(hint({level,cells,status:'playing'}),null)
})
