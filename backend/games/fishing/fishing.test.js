const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('8 ghế, giấu thời điểm cắn câu, kiểm tra lượt và khóa kết quả sau 90 giây',t=>{
 t.mock.timers.enable({apis:['Date'],now:100000})
 const db=new DatabaseSync(':memory:')
 const api=require('./fishing')(db)
 let code
 function send(op,id,status=200,d={}){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=send('create',0).code
 for(let i=1;i<8;i++)assert.equal(send('join',i).seat,i)
 send('join',8,403)
 send('start',1,400)
 assert.equal(send('start',0).left,90000)
 const p=send('cast',1,200,{seq:0}).self
 assert.equal(p.bite,undefined)
 for(let i=0;i<65&&send('sync',1).self.phase!=='bite';i++)t.mock.timers.tick(100)
 const r=send('pull',1,200,{seq:1})
 assert.equal(r.self.log.length,1)
 assert.equal(send('pull',1,200,{seq:1}).self.log.length,1)
 assert.equal(send('sync',0).players[1].count,1)
 t.mock.timers.tick(90000)
 assert.equal(send('cast',1,200,{seq:1}).left,0)
 assert.equal(send('sync',1).self.seq,1)
 db.close()
})
