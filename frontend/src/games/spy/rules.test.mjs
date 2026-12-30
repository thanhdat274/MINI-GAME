import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lobby,defaults,view,act} from './rules.mjs'

function start(){
  const s=lobby(['An','Bình','Chi','Dũng','Lan'],{...defaults,white:true,topic:'Tự tạo',custom:'Cam/Chanh'})
  act(s,0,'start')
  return s
}
function vote(s){
  if(s.phase==='deal')s.names.forEach((_,i)=>act(s,i,'ready'))
  for(const i of s.order)act(s,i,'clue','gợi ý')
  act(s,0,'next')
}
test('Chỉ hiện bài của người nhận và giấu phiếu',()=>{
  const s=start()
  for(let i=0;i<5;i++){
    const v=view(s,i)
    assert.equal(v.pairs,undefined)
    assert.equal(v.words,undefined)
    assert.ok(v.roles.every(x=>x===null))
    assert.equal(v.card,s.words[s.roles[i]]||'Kẻ trắng • Không có từ khóa')
  }
  vote(s)
  act(s,0,'vote',1)
  assert.equal(view(s,1).votes,undefined)
  assert.throws(()=>act(s,0,'vote',2))
  for(let i=1;i<5;i++)act(s,i,'vote',(i+1)%5)
  assert.equal(s.round,2)
  assert.equal(s.out.length,0)
})
for(const correct of [true,false])test('Kẻ trắng đoán '+(correct?'đúng':'sai'),()=>{
  const s=start()
  vote(s)
  const w=s.roles.indexOf(2)
  for(const i of s.order)act(s,i,'vote',i===w?(w+1)%5:w)
  assert.equal(s.phase,'guess')
  assert.throws(()=>act(s,(w+1)%5,'guess',s.words[0]))
  act(s,w,'guess',s.words[correct?0:1])
  if(correct)assert.equal(s.win,'Kẻ trắng')
  else{
    assert.equal(s.round,2)
    vote(s)
    const spy=s.roles.indexOf(1)
    for(const i of s.order)act(s,i,'vote',i===spy?s.roles.indexOf(0):spy)
    assert.equal(s.win,'Dân thường')
  }
})
test('Hết giờ và phe gián điệp thắng khi đủ nửa bàn',()=>{
  const s=start()
  s.until=1
  act(s,1,'tick')
  assert.equal(s.phase,'clue')
  vote(s)
  const target=s.roles.indexOf(0)
  for(const i of s.order)act(s,i,'vote',i===target?(target+1)%5:target)
  assert.equal(s.win,'Phe gián điệp')
})
