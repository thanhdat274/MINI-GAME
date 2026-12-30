const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('8 người, chuyển chủ, chặn ghế 9 và không nhận kết quả do khách gửi',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./race')(db)
 let code
 function send(op,id,status=200,d={}){
  let result
  api(op,{name:'P'+id,code,car:0,...d},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=send('create',0).code
 send('start',0,400)
 for(let i=1;i<8;i++)assert.equal(send('join',i).seat,i)
 send('join',8,403)
 send('leave',0)
 assert.equal(send('sync',1).seat,0)
 send('join',8)
 send('start',2,400)
 const r=send('start',1)
 assert.equal(r.game.drivers.length,8)
 assert.equal(r.ids,undefined)
 const reply=send('sync',1,200,{dir:1,done:1,d:1760})
 assert.equal(reply.game.drivers[0].done,0)
 assert.equal(send('sync',2).keys[0].dir,1)
 for(let i=1;i<8;i++)send('leave',i)
 assert.ok(send('sync',8).game.end)
 db.close()
})
