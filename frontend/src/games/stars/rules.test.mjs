import test from 'node:test'
import assert from 'node:assert/strict'
import {start,slide,advance,directions,validSave} from './rules.mjs'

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
