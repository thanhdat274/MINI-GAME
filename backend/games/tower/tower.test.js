const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Hai người cùng xây và nâng chỉ trả một lần',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./tower')(db)
 let code
 function send(op,id,status=200,d={}){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=send('create',0).code
 send('join',1)
 send('join',2);send('join',3)
 send('join',4,403)
 const build={op:'build',i:0,kind:0}
 send('act',0,200,build)
 const r=send('act',1,200,build)
 assert.ok(r.notice)
 assert.equal(r.game.gold,180)
 const up={op:'upgrade',i:0,id:1,level:1}
 send('act',1,200,up)
 assert.equal(send('act',0,200,up).game.gold,105)
 send('leave',1)
 assert.equal(send('act',0,200,{op:'wave',wave:0}).game.phase,'fight')
 db.close()
})
