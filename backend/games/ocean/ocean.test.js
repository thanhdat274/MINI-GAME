const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('20 người, chặn ghế 21, chuyển chủ và chỉ chủ phòng bắt đầu',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./ocean')(db)
 let code
 function send(op,id,status=200,d={}){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=send('create',0).code
 for(let i=1;i<20;i++)assert.equal(send('join',i).seat,i)
 send('join',20,403)
 send('leave',0)
 assert.equal(send('sync',1).seat,0)
 send('join',20)
 send('start',2,400)
 const r=send('start',1)
 assert.equal(r.game.players.length,20)
 assert.equal(r.ids,undefined)
 for(let i=1;i<=20;i++){
  const v=send('sync',i,200,{x:1,y:0,use:true})
  assert.equal(v.game.players[i-1].dx,1)
 }
 send('join',21,403)
 for(let i=1;i<20;i++)send('leave',i)
 assert.ok(send('sync',20).game.end)
 db.close()
})
