import test from 'node:test'
import assert from 'node:assert/strict'
import {create,action,landing,level,advance,tool,place,finish,quests,shapes} from './rules.mjs'

test('Giữ một lần, thả rồi giữ tiếp',()=>{
 const g=create('twist'),a=g.boards[0],first=a.k
 action(g,0,'hold')
 assert.equal(a.hold,first)
 action(g,0,'hold')
 assert.equal(a.hold,first)
 action(g,0,'drop')
 assert.equal(a.score,10)
 assert.ok(!a.used)
 action(g,0,'hold')
 assert.equal(a.k,first)
})
test('Xóa hàng và cột giao nhau, giới hạn vật phẩm',()=>{
 const g=create('free'),a=g.boards[0]
 a.grid[0].fill(1)
 a.grid.forEach(r=>r[0]=1)
 a.grid[0][0]=0
 a.tray=[9,0,1]
 assert.ok(place(g,0,0,0))
 assert.equal(a.lines,2)
 assert.equal(a.score,405)
 assert.ok(!a.grid.flat().some(Boolean))
 assert.ok(place(g,1,0,0))
 assert.ok(tool(g,'hammer',0,0))
 assert.ok(!tool(g,'hammer',1,0))
 assert.ok(tool(g,'bomb',1,0))
 assert.ok(tool(g,'swap'))
})
test('Gửi rác khi xóa hai hàng',()=>{
 const g=create('duo'),[a,b]=g.boards
 a.k=1;a.m=shapes[1];a.x=0
 for(const j of [14,15])a.grid[j].fill(1,2)
 action(g,0,'drop')
 assert.equal(a.lines,2)
 assert.equal(b.grid.at(-1).filter(Boolean).length,8)
})
test('Đủ 8 nhiệm vụ và giới hạn 120 giây',()=>{
 quests.forEach(([key,n],i)=>{
  const g=create('quest',i+1)
  g.boards[0][key]=n
  finish(g)
  assert.equal(g.winner,0)
 })
 const g=create('rush')
 g.time=119.9;advance(g,.2)
 assert.ok(g.end)
})
test('Ba mức máy tự đặt khối',()=>{
 for(const level of [1,2,3]){
  const g=create('bot',level)
  advance(g,4)
  assert.ok(g.boards[1].score>=10)
 }
})

test('Cổ điển: bảng 10×20, mỗi túi đủ 7 khối khác nhau',()=>{
 const g=create('classic'),b=g.boards[0]
 assert.equal(b.grid.length,20);assert.equal(b.grid[0].length,10)
 const seen=[]
 for(let i=0;i<14;i++){seen.push(b.k);action(g,0,'drop');b.grid.forEach(r=>r.fill(0))}
 assert.equal(new Set(seen.slice(0,7)).size,7)
 assert.equal(new Set(seen.slice(7)).size,7)
})
test('Cổ điển: chạm đáy còn nửa giây, xóa 4 hàng được 800 và gửi 4 hàng rác',()=>{
 const g=create('duo',1,true),[a,b]=g.boards
 a.k=13;a.m=shapes[13];a.x=3;a.y=-1;a.turns=0
 action(g,0,'turn')
 for(let i=0;i<9;i++)action(g,0,'right')
 for(const r of a.grid.slice(-4))r.fill(1,0,9)
 while(a.y<landing(a))action(g,0,'down')
 const before=a.score
 action(g,0,'down');advance(g,.4)
 assert.equal(a.lines,0)
 advance(g,.2)
 assert.equal(a.lines,4)
 assert.equal(a.score,before+800)
 assert.equal(b.grid.slice(-4).filter(r=>r.filter(Boolean).length===9).length,4)
 a.lines=10;assert.equal(level(a),2)
})
test('Cổ điển: xoay sát tường được đẩy ra, không khóa mãi khi xoay liên tục',()=>{
 const g=create('classic'),b=g.boards[0]
 b.k=13;b.m=shapes[13];b.x=3;b.y=5;b.turns=0
 action(g,0,'turn')
 for(let i=0;i<9;i++)action(g,0,'left')
 action(g,0,'turn')
 assert.equal(b.turns,2)
 b.k=14;b.m=shapes[14];b.turns=0;b.y=landing(b);b.rest=0;b.moves=0
 for(let i=0;i<60&&b.grid.flat().every(v=>!v);i++){advance(g,.3);action(g,0,i%2?'left':'right')}
 assert.ok(b.grid.flat().some(Boolean))
})
test('Máy chơi được bộ gạch tiêu chuẩn',()=>{
 const g=create('bot',3,true)
 g.boards[0].grid.forEach(r=>r.fill(0))
 for(let i=0;i<40&&!g.boards[1].end;i++){advance(g,1.4);g.boards[0].grid.forEach(r=>r.fill(0))}
 assert.ok(g.boards[1].lines>=5,String(g.boards[1].lines))
})
