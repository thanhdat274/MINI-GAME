const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Room authorization, bot seats, rejoin and host handoff',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./props')(db)
 let code
 function call(op,id,data={}){
  let result
  api(op,{code,...data},id,(body,status)=>{result=status||body})
  return result
 }
 code=call('create','a',{size:4}).code
 assert.equal(call('start','a'),409)
 assert.equal(call('join','b').me,1)
 assert.equal(call('start','b'),409)
 const view=call('start','a')
 assert.equal(view.players.length,4)
 assert.equal(view.players[1].x,undefined)
 assert.equal(call('join','b').phase,'play')
 assert.equal(call('join','c'),409)
 assert.equal(call('sync','c'),403)
 call('leave','a')
 const next=call('sync','b')
 assert.equal(next.host,1)
 assert.match(next.names[0],/Máy/)
 db.close()
})
