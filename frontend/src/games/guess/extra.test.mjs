import test from 'node:test'
import assert from 'node:assert/strict'
import {extra,checkIn,recordWords,shuffleWord} from './extra.mjs'
test('Điểm danh không lặp, về ngày đầu sau 7 lần hoặc nghỉ một ngày',()=>{
  let p={coins:0}
  for(let i=1;i<=7;i++){
    const date=new Date(2026,0,i)
    p=checkIn(p,date)
    assert.equal(p.streak,i)
    assert.equal(checkIn(p,date),p)
  }
  assert.equal(p.coins,140)
  assert.equal(checkIn(p,new Date(2026,0,8)).streak,1)
  assert.equal(checkIn(p,new Date(2026,0,9)).streak,1)
})
test('Nhiệm vụ chỉ trả một lần và bộ sưu tập không trùng',()=>{
  const p=recordWords({coins:0},Array(10).fill('cá'),'a',5)
  assert.equal(p.coins,45)
  assert.deepEqual(p.book,['cá'])
  assert.equal(recordWords(p,['cá'],'a',6).coins,45)
  assert.equal(recordWords(p,[],'b',0).solved,0)
})
test('Đảo chữ bảo toàn từng chữ cái có dấu',()=>{
  for(const [word] of extra.scramble){
    assert.deepEqual(shuffleWord(word).toLowerCase().split(' · ').sort(),[...word.replaceAll(' ','')].sort())
  }
})
