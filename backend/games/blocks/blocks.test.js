const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Phòng kín, đồng bộ lệnh một lần và xếp hạng',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./blocks')(db)
 let code
 function run(op,id,data={},status=200){
  let result
  api(op,{name:'Bạn '+id,code,...data},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=run('create',1).code
 assert.equal(run('join',2).seat,1)
 run('join',3,{},403)
 const cmd={seq:1,keys:['drop']}
 run('sync',1,cmd)
 const first=run('sync',1,cmd).game.boards[0].score
 assert.ok(first>0)
 assert.equal(run('sync',2).game.boards[0].score,first)
 assert.equal(run('leave',2).game.winner,0)
 run('leave',2)
 assert.deepEqual(run('rank',1).rows.map(r=>r.wins),[1])
 db.close()
})
