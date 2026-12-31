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

test('Bàn tự chọn: ép về khoảng hợp lệ và luôn xếp được bàn không cần đoán', async () => {
  const {custom}=await import('./game.mjs')
  assert.deepEqual(custom({cols:99,rows:1,mines:900},false),{name:'Tùy chỉnh',cols:30,rows:6,mines:72})
  assert.deepEqual(custom({cols:'x',rows:'8',mines:''},true),{name:'Tùy chỉnh',cols:6,rows:8,mines:3})
  let g=move(fresh(custom({cols:14,rows:10,mines:99},true),true),40)
  for(let h;g.status==='playing'&&(h=hint(g));) g=move(g,h.cell)
  assert.equal(g.status,'won')
})

test('Bàn lục giác: 6 ô kề hai chiều, lần mở đầu an toàn, suy luận ra hết bàn',()=>{
  const small={cols:5,rows:5,hex:true}
  assert.deepEqual(around(small,12).sort((a,b)=>a-b),[6,7,11,13,16,17])
  assert.deepEqual(around(small,6).sort((a,b)=>a-b),[1,2,5,7,11,12])
  for(let i=0;i<25;i++) for(const j of around(small,i)) assert.ok(around(small,j).includes(i))
  for(const level of levels.map(l=>({...l,hex:true}))) for(let n=0;n<(level.cols===30?4:15);n++) {
    let game=move(fresh(level,true),Math.floor(level.cols*level.rows/2),false,0)
    assert.equal(game.cells.filter(c=>c.mine).length,level.mines)
    game.cells.forEach((c,i)=>assert.equal(c.count,around(level,i).filter(j=>game.cells[j].mine).length))
    while(game.status==='playing') {
      const step=hint(game)
      assert.ok(step&&!game.cells[step.cell].mine)
      game=move(game,step.cell)
    }
    assert.equal(game.status,'won')
  }
})
