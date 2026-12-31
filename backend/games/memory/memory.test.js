const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const memory = require('./memory')

test('validate rounds and rank only each player’s best per size', () => {
  const db = new DatabaseSync(':memory:')
  const handle = memory(db)
  function request(name,path,body) {
    const req = { method:body?'POST':'GET', url:'/memory/'+path, headers:{} }
    return handle(req,{},(data,status=200)=>({data,status}),name,body)
  }
  function play(name,size,misses,seconds) {
    const {id,deck} = request(name,'start',{size,name,type:'user'}).data
    const moves = []
    for(let i=0;i<misses;i++) moves.push(0,deck.findIndex(x=>x!==deck[0]))
    for(let i=0;i<size;i++) moves.push(deck.indexOf(i),deck.lastIndexOf(i))
    assert.equal(request('Other','finish',{id,moves}).status,409)
    assert.equal(request(name,'finish',{id,moves:[0,0]}).status,400)
    assert.equal(request(name,'finish',{id,moves:moves.slice(2*misses+2)}).status,400)
    assert.equal(request(name,'finish',{id,moves}).status,200)
    assert.equal(request(name,'finish',{id,moves}).status,409)
    db.prepare('UPDATE memory_results SET seconds=? WHERE game=?').run(seconds,id)
  }
  play('An',4,1,7)
  play('An',4,2,5)
  play('Binh',4,0,14)
  play('Chi',4,1,6)
  play('Dung',4,1,6)
  play('An',8,0,12)
  const rows = request('An','ranking/4').data
  assert.deepEqual(rows.map(r=>r.position),[1,2,2,4])
  assert.equal(rows[0].name,'Binh')
  assert.equal(rows.find(r=>r.mine).turns,5)
  assert.equal(request('An','ranking/6').data.length,0)
  assert.equal(request('An','ranking/8').data.length,1)
  db.close()
})

test('bộ ba: lật ba thẻ mỗi lượt, xếp hạng riêng', () => {
  const db = new DatabaseSync(':memory:'), handle = memory(db)
  const request = (url,body) => handle({method:body?'POST':'GET',url:'/memory/'+url,headers:{}},{},(data,status=200)=>({...data,data,status}),'An',body)
  const who = {name:'An',type:'user',group:3}
  assert.equal(request('start',{...who,size:18}).status,400)
  const {id,deck} = request('start',{...who,size:6})
  assert.equal(deck.length,18)
  const moves = [...new Set(deck)].flatMap(n=>deck.flatMap((v,i)=>v===n?[i]:[]))
  assert.equal(request('finish',{id,moves:moves.slice(0,17)}).status,400)
  assert.equal(request('finish',{id,moves:[moves[0],moves[1],moves[1],...moves.slice(3)]}).status,400)
  assert.equal(request('finish',{id,moves}).position,1)
  assert.deepEqual([request('ranking/306').data.map(r=>r.turns),request('ranking/6').data],[[6],[]])
  db.close()
})

test('new boards accept complete games and keep separate rankings', () => {
  const db = new DatabaseSync(':memory:')
  const handle = memory(db)
  for (const size of [10,12,15,18]) {
    const request = (url,body) => handle({method:body?'POST':'GET',url:'/memory/'+url,headers:{}},{},data=>data,'An',body)
    const {id,deck} = request('start',{size,name:'An',type:'user'})
    assert.equal(deck.length,size*2)
    const moves = [...new Set(deck)].flatMap(n=>[deck.indexOf(n),deck.lastIndexOf(n)])
    assert.equal(request('finish',{id,moves}).position,1)
    assert.deepEqual(request('ranking/'+size).map(row=>row.turns),[size])
  }
  db.close()
})
