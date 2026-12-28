const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
function setup(){
  let now=100000
  const db=new DatabaseSync(':memory:')
  const api=require('./prism')(db,()=>now)
  const seats={}
  function call(i,action,data={},expected=200){
    return api(action,{...seats[i],...data},'P'+i,(r,status=200)=>{
      assert.equal(status,expected,r.error)
      if(r.token) seats[i]={code:r.code,token:r.token}
      return r
    })
  }
  return {db,call,tick:ms=>now+=ms}
}
test('Private code, host controls, capacity, hidden hands, turn validation',()=>{
  const {call}=setup()
  const {code,rules}=call(0,'create')
  assert.deepEqual(call(1,'list').rooms,[])
  call(1,'join',{code:'000000'},404)
  call(0,'rules',{rules:{...rules,cards:8}})
  for(let i=1;i<20;i++) call(i,'join',{code})
  call(20,'join',{code},400)
  call(1,'start',{},400)
  call(1,'rules',{rules},400)
  const {turn,version}=call(0,'start')
  for(let i=0;i<20;i++){
    const r=call(i,'state')
    assert.equal(r.hand.length,8)
    assert.equal(r.deck,undefined)
    assert.equal(r.players.length,20)
    for(const p of r.players) assert.deepEqual(Object.keys(p),['name','count'])
  }
  call((turn+1)%20,'draw',{version},400)
  call(turn,'play',{version,card:'fake'},400)
  assert.equal(call(turn,'draw',{version}).hand.length,9)
  call(turn,'draw',{version},400)
})
test('Public discovery, timeout, disconnected host and rematch',()=>{
  const {call,tick}=setup()
  const {code}=call(0,'create',{public:true})
  assert.equal(call(1,'list').rooms[0].code,code)
  call(1,'join',{code})
  const r=call(0,'start')
  assert.deepEqual(call(2,'list').rooms,[])
  tick(21000)
  assert.notEqual(call(1,'state').turn,r.turn)
  tick(40000)
  assert.equal(call(1,'state').me,0)
  call(2,'join',{code})
  assert.equal(call(1,'start').phase,'play')
  call(2,'leave')
  assert.equal(call(1,'state').winner,'P1')
})
test('Two seats play through to a winner',()=>{
  const {call}=setup()
  const {code}=call(0,'create')
  call(1,'join',{code})
  let r=call(0,'start')
  for(let i=0;i<1000 && r.phase==='play';i++){
    const {hand,version,turn,playable,callBy,match}=call(r.turn,'state')
    if(callBy) call(turn,'shout',{match})
    const card=hand[playable.indexOf(true)]
    r=call(turn,card?'play':'draw',{version,card})
  }
  assert.ok(r.winner)
})

function table(options={}){
  const {db,call,tick}=setup()
  const {code,rules}=call(0,'create')
  call(0,'rules',{rules:{...rules,...options}})
  call(1,'join',{code})
  call(2,'join',{code})
  const {version,match}=call(0,'start')
  const state=JSON.parse(db.prepare('SELECT state FROM prism_rooms').get().state)
  state.turn=0
  state.top='01'
  state.players[0].hand=['0+2','0⊘','01']
  state.players[1].hand=['3+4','02']
  state.players[2].hand=['3+2','32']
  db.prepare('UPDATE prism_rooms SET state=?').run(JSON.stringify(state))
  return {call,tick,version,match}
}
test('Mixed stack, reject ordinary card, timeout draws total',()=>{
  const {call,tick,version}=table()
  const a=call(0,'play',{version,card:'0+2'})
  assert.equal(a.debt,2)
  call(1,'play',{version:a.version,card:'02'},400)
  const b=call(1,'play',{version:a.version,card:'3+4'})
  assert.equal(b.debt,6)
  tick(20000)
  const c=call(2,'state')
  assert.equal(c.hand.length,8)
  assert.equal(c.turn,0)
  assert.equal(c.debt,0)
})
test('Without stacking draw immediately and skip',()=>{
  const {call,version}=table({stack:false})
  const a=call(0,'play',{version,card:'0+2'})
  assert.equal(a.players[1].count,4)
  assert.equal(a.turn,2)
  assert.equal(a.debt,0)
})
test('Skip and out-of-turn shout preserve clock',()=>{
  const {call,version,tick,match}=table()
  const a=call(0,'play',{version,card:'0⊘'})
  assert.equal(a.turn,2)
  const b=call(2,'play',{version:a.version,card:'3+2'},400)
  assert.ok(b.error)
  call(2,'draw',{version:a.version})
  const c=call(0,'state')
  const d=call(0,'play',{version:c.version,card:'01'})
  assert.ok(d.callBy)
  tick(2000)
  const e=call(0,'shout',{match})
  assert.equal(e.until,d.until)
  assert.equal(e.version,d.version)
  tick(4000)
  assert.equal(call(0,'state').hand.length,1)
})
test('Missed call costs two only once, optional shout',()=>{
  for(const shout of [true,false]){
    const {call,tick,version}=table({shout})
    const a=call(0,'play',{version,card:'0+2'})
    call(1,'play',{version:a.version,card:'3+4'})
    tick(5001)
    for(let i=0;i<2;i++) assert.equal(call(1,'state').hand.length,shout?3:1)
  }
})
test('Disabled special cards are absent from deck and hands',()=>{
  const {call,db}=setup()
  const {code,rules}=call(0,'create')
  call(1,'join',{code})
  call(0,'rules',{rules:{...rules,plus2:false,plus4:false,skip:false}})
  call(0,'start')
  const r=JSON.parse(db.prepare('SELECT state FROM prism_rooms').get().state)
  assert.ok([...r.deck,...r.players.flatMap(p=>p.hand)].every(x=>!/[+⊘]/.test(x)))
})
