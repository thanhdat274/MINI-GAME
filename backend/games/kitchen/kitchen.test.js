const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {recipe}=require('../../../frontend/src/games/kitchen/rules.mjs')
test('4 người, chuyển chủ, chặn lệnh trùng khi cùng phục vụ',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./kitchen')(db)
 let code
 function send(op,id,status=200,d={}){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=send('create',0).code
 send('start',0,400)
 for(let i=1;i<4;i++)assert.equal(send('join',i).seat,i)
 send('join',4,403)
 send('leave',0)
 assert.equal(send('sync',1).seat,0)
 send('join',4);send('start',2,400)
 let r=send('start',1)
 const o=r.game.orders[0]
 let rev=0
 for(const value of recipe(r.game,o))r=send('act',1,200,{kind:'pick',value,id:1,rev:rev++})
 for(const kind of ['prep','prep','stove'])r=send('act',2,200,{kind,id:1,rev:rev++})
 db.prepare('UPDATE kitchen_rooms SET data=json_set(data,\'$.at\',?) WHERE code=?').run(Date.now()-4000,code)
 r=send('act',3,200,{kind:'plate',id:1,rev:rev++})
 const cmd={kind:'serve',id:1,rev}
 r=send('act',4,200,cmd)
 assert.equal(r.game.served,1)
 const duplicate=send('act',2,200,cmd)
 assert.ok(duplicate.notice)
 assert.equal(duplicate.game.cash,r.game.cash)
 db.close()
})
