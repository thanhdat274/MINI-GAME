import test from 'node:test'
import assert from 'node:assert/strict'
import { packs, fold, pool, feedback, draw, reward } from './show.mjs'
import { alphabet, tidy } from './rules.mjs'
import {settle,route} from './show.mjs'

test('10 chặng đủ 40 thẻ, thưởng sự kiện một lần, giữ sao và vật phẩm',()=>{
  assert.equal(route.length,40)
  assert.equal(new Set(route.map(([,card])=>card)).size,40)
  let p={xp:0,coins:0,hints:2}
  for(const score of [300,100]) p=settle(p,'map',true,score,'Mon','emoji',0)
  assert.equal(p.stars[0],3)
  for(let i=0;i<2;i++) p=settle(p,'emoji',true,100,'Mon','emoji')
  assert.equal(p.coins,70)
  assert.equal(p.hints,2)
  assert.equal(p.best,4)
  assert.equal(settle(p,'emoji',false,0,'Mon','emoji').combo,0)
})

test('Mỗi bộ đủ dữ kiện, không trùng thẻ, mọi chữ vòng quay đều mở được',()=>{
  for(const [id,list] of Object.entries(packs)){
    assert.equal(new Set(draw(list,list.length)).size,list.length)
    for(const card of list){
      assert.equal(card.length,id==='clues'?6:3)
      assert.ok(card.every(Boolean))
      if(id==='emoji') for(const c of fold(card[0].split('/')[0])) assert.ok(fold(alphabet).includes(c))
    }
  }
  assert.equal(fold('Đầu Voi'), 'dauvoi')
})
test('Mỗi đáp án có thể nhập và bot luôn giữ lại từ đúng',()=>{
  const words=pool.map(([w])=>w).filter(w=>w.length===4)
  assert.ok(words.length>=3)
  for(const w of words){
    assert.equal(feedback(w,tidy(w)),'🟩🟩🟩🟩')
    assert.equal(words.filter(g=>feedback(w,g)==='🟩🟩🟩🟩').length,1)
  }
})
test('Thưởng đúng một lần khi thắng ván thứ ba trong ngày',()=>{
  let p={coins:0,xp:0}
  for(let i=0;i<4;i++) p=reward(p,100,'Mon')
  assert.deepEqual(p,{coins:50,xp:400,date:'Mon',count:4})
  assert.deepEqual(reward(p,20,'Tue'),{coins:55,xp:420,date:'Tue',count:1})
})

test('từ cấm so theo tiếng, không bắt nhầm chữ nằm trong tiếng khác', async () => {
  const { mentions } = await import('./show.mjs')
  assert.equal(mentions('món này rất ngon', 'ổ'), false)
  assert.equal(mentions('con chó nhà tôi', 'hồ'), false)
  assert.equal(mentions('da mặt mịn màng', 'đá'), false)
  assert.equal(mentions('bánh miễn phí', 'bánh mì'), false)
  assert.equal(mentions('cho thêm đá!', 'đá'), true)
  assert.equal(mentions('uong voi da', 'đá'), true)
  for (const s of ['ăn bánh mì', 'ăn banh mi đi', 'ăn bánhmì', 'ăn bánh-mì']) assert.equal(mentions(s, 'bánh mì'), true, s)
})
