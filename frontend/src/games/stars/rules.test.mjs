import test from 'node:test'
import assert from 'node:assert/strict'
import {canMove,modes,outcome,targets,start,slide,advance,directions,validSave} from './rules.mjs'

test('Kiểm tra dữ liệu lưu và lượt hoàn tác',()=>{
  const g = start()
  assert.ok(validSave(g))
  assert.ok(validSave({...g,previous:g}))
  for(const bad of [{stars:4},{stars:-1},{flash:{}},{cells:Array(20).fill(3)}]){
    assert.equal(validSave({...g,...bad}),false)
    assert.equal(validSave({...g,previous:{...g,...bad}}),false)
  }
})

const board = (...values)=>values.concat(Array(20-values.length).fill(0))

test('Gộp từ phía vuốt, mỗi ô chỉ gộp một lần',()=>{
  const b = board(2,2,2,4)
  assert.deepEqual(slide(b,'left').cells,board(4,2,4))
  assert.deepEqual(slide(b,'right').cells,board(0,2,4,4))
  assert.deepEqual(slide(board(2,2,4),'left').cells,board(4,4))
  assert.equal(slide(board(2,4),'left'),null)
})

test('Dồn qua khoảng trống theo cả hai chiều dọc',()=>{
  const b = board(1024,0,0,0,0,0,0,0,1024)
  assert.equal(slide(b,'down').cells[16],2048)
  assert.equal(slide(b,'up').cells[0],2048)
})

test('Sao, điểm, sinh ô và hoàn tác',()=>{
  const g = {...start(),stars:2,cells:board(2,2,2,2)}
  const next = advance(g,'left')
  assert.equal(next.score,8)
  assert.equal(next.stars,3)
  assert.equal(next.cells.filter(Boolean).length,3)
  const used = advance(next,'star')
  assert.equal(used.stars,0)
  assert.equal(used.cells.filter(Boolean).length,2)
  assert.deepEqual(advance(next,'undo'),{...g,best:8})
  assert.deepEqual(advance(used,'undo').cells,next.cells)
})

test('Bàn đầy chỉ hết nước khi không còn cặp liền kề',()=>{
  const b = Array.from({length:20},(_,i)=>(i+Math.floor(i/4))%2?2:4)
  assert.ok(directions.every(dir=>!slide(b,dir)))
  b[0]=2
  assert.ok(slide(b,'up'))
})

test('Bàn 5×5 gộp đúng hàng và cột',()=>{
  const b = Array(25).fill(0)
  b[4]=b[24]=8
  assert.equal(slide(b,'down',5).cells[24],16)
  assert.equal(slide([2,2,2,2,2,...Array(20).fill(0)],'left',5).cells.slice(0,5).join(),'4,4,2,0,0')
  assert.equal(start(0,'big').cells.length,25)
})

test('Hết giờ, hết lượt và đạt đích',()=>{
  const time = start(0,'time')
  assert.equal(outcome(time,'time'),null)
  assert.equal(outcome({...time,left:0},'time'),'over')
  assert.equal(outcome({...time,left:0,cells:board(512)},'time'),'won')
  assert.equal(outcome({...time,cells:board(512)},'time'),null)
  const [{goal,limit}] = targets, moves = start(0,'moves',goal)
  assert.equal(outcome({...moves,moves:limit-1},'moves'),null)
  assert.equal(outcome({...moves,moves:limit},'moves'),'over')
  assert.equal(outcome({...moves,moves:limit,cells:board(goal)},'moves'),'won')
  assert.equal(outcome({...start(),cells:board(2048)}),'won')
  assert.equal(outcome({...start(),continued:true,cells:board(2048)}),null)
  for(const m of modes) assert.ok(validSave(start(0,m.id,m.id==='moves'?goal:undefined),m.id))
})

// Người chơi dồn góc đơn giản phải đạt được đích, nếu không số lượt đặt ra là quá ít.
test('Số lượt cho phép là đủ',()=>{
  for(const {goal,limit} of targets){
    let wins = 0
    for(let n=0;n<100;n++){
      let g = start(0,'moves',goal)
      while(!outcome(g,'moves')){
        if(g.stars===3){ g = advance(g,'star'); continue }
        const options = ['left','down','up','right'].map(d=>[slide(g.cells,d),d]).filter(o=>o[0])
        const rate = o=>o[0].gain+o[0].cells.filter(v=>!v).length*4+({left:3,down:3}[o[1]]||0)
        if(!options.length) break
        g = advance(g,options.sort((a,b)=>rate(b)-rate(a))[0][1])
      }
      wins += outcome(g,'moves')==='won'
    }
    assert.ok(wins>=30,goal+': '+wins+'/100')
  }
})

test('Kiểm tra còn nước đi khớp kết quả trượt bốn hướng',()=>{
  for(const cols of [4,5]){
    const board=Array.from({length:cols*5},(_,i)=>2<<(i%cols+Math.floor(i/cols))%2)
    for(let i=-1;i<board.length;i++){
      for(const v of [0,2,4]){
        const cells=[...board]
        if(i>=0)cells[i]=v
        assert.equal(canMove(cells,cols),directions.some(d=>slide(cells,d,cols)))
      }
    }
  }
})