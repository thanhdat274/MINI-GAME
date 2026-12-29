import test from 'node:test'
import assert from 'node:assert/strict'
import {practice,update,levels,choose,botWatch} from './prismBot.mjs'
import {standard,friendly,quick,packsFor,QUICK_MS} from './prismRules.mjs'

const everything={...friendly,mix:true,untilPlayable:true,force:true,numberOut:true}
function playRound(r,now){
  let v=update(r,'start',{},now)
  for(let i=0;i<20000&&v.phase==='play';i++){
    now+=700
    const total=r.deck.length+r.pile.length+1+r.players.reduce((n,p)=>n+p.hand.length,0)
    assert.equal(total,108*packsFor(r.players.length,r.rules.cards))
    if(v.turn){ v=update(r,'tick',{},now); continue }
    if(v.chooseColor) v=update(r,'color',{color:1},now)
    if(v.canShout) v=update(r,'shout',{},now)
    const card=v.hand[v.playable.indexOf(true)]
    v=update(r,card?'play':'draw',{card,color:2,target:1},now)
  }
  assert.notEqual(v.phase,'play')
  assert.ok(v.result.winner)
  return [v,now]
}
test('Máy chơi hết ván với 1–19 đối thủ, mọi mức, cả hai chế độ luật',()=>{
  for(let level=0;level<levels.length;level++) for(const rules of [standard,friendly,everything]) for(let limit=2;limit<=20;limit++){
    const r=practice({mode:rules===standard?'standard':'friends',level,rules:{...rules,limit}})
    const [v]=playRound(r,0)
    assert.equal(v.players.length,limit)
  }
})
test('Chơi nhiều ván tới 500 điểm rồi chơi lại từ 0',()=>{
  const r=practice({rules:{...standard,limit:4}})
  let v,now=0,rounds=0
  do{ [v,now]=playRound(r,now); rounds++ }while(v.phase==='round')
  assert.ok(rounds>1&&v.winner)
  assert.ok(Math.max(...v.players.map(p=>p.score))>=500)
  assert.ok(update(r,'start',{},now).players.every(p=>p.score===0))
})
function arranged(rules={},level=1){
  const r=practice({level,rules:{...standard,limit:3,...rules}})
  update(r,'start',{},0)
  Object.assign(r,{turn:1,dir:1,debt:0,color:'0',top:'05',botAt:0,until:99999})
  delete r.dispute; delete r.drawn
  return r
}
test('Máy giữ +4 khi còn lá cùng màu, chỉ chồng lá phạt hợp lệ',()=>{
  let r=arranged()
  r.players[1].hand=['w+4','08']
  assert.equal(choose(r),'08')
  r=arranged({stack:true})
  Object.assign(r,{debt:2,top:'0+2'})
  r.players[1].hand=['08','w+4','2+2']
  assert.equal(choose(r),'2+2')
})
test('Máy bắt lỗi quên hô sau khi chờ, mỗi lần quên chỉ thử một lần',t=>{
  const r=arranged()
  r.players[0].hand=['02']
  r.players[0].open=1000
  let luck=0 // Chỉ giả lập một lần: giả lập chồng nhau thì Math.random không khôi phục đúng.
  t.mock.method(Math,'random',()=>luck)
  assert.equal(botWatch(r,2000),'')
  assert.equal(botWatch(r,2900),'call')
  assert.equal(r.players[0].hand.length,3)
  luck=.99
  r.players[0].open=4000
  assert.equal(botWatch(r,6000),'call')
  assert.equal(r.players[0].hand.length,3)
  assert.equal(botWatch(r,6500),'')
})
test('Người chơi không thấy bài hay việc đánh +4 sai luật của người khác',()=>{
  const r=arranged()
  r.players[1].hand=['w+4','08','11']
  r.dispute={seat:1,guilty:true}
  const v=update(r,'none',{},0)
  for(const k of ['dispute','deck','pile','drawn']) assert.equal(v[k],undefined)
  assert.ok(v.players.every(p=>Object.keys(p).join()==='name,count,score'))
})

test('Máy khó không đảo chiều để trao lượt cho người chỉ còn một lá',()=>{
  const r=arranged({},2)
  r.players[0].hand=['01']
  r.players[1].hand=['0↶','03']
  assert.equal(choose(r),'03')
  r.players[0].hand=['01','02','03']
  r.players[2].hand=['04']
  assert.equal(choose(r),'0↶')
})
test('Ván nhanh luôn có người thắng trong 4 phút, đấu lại thì tính giờ lại',()=>{
  for(let i=0;i<10;i++){
    const r=practice({mode:'quick',level:1,rules:{...quick,limit:4}})
    const [v,end]=playRound(r,0)
    assert.equal(v.phase,'lobby')
    assert.ok(v.winner)
    assert.ok(end<=QUICK_MS+700)
    assert.equal(update(r,'start',{},end+5000).endAt,end+5000+QUICK_MS)
  }
})
