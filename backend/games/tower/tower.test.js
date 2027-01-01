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
test('Phòng thử thách tuần: bản đồ và luật do máy chủ chốt, chơi lại vẫn giữ',()=>{
 const {weekGame}=require('../../../frontend/src/games/tower/rules.mjs')
 const db=new DatabaseSync(':memory:'),api=require('./tower')(db)
 let out
 const send=(op,d={})=>{api(op,{name:'A',...d},'1',(r,s=200)=>{assert.equal(s,200);out=r});return out}
 const week=weekGame(),r=send('create',{weekly:true,map:(week.map+1)%3,hard:2,endless:true,rule:99})
 assert.deepEqual([r.game.map,r.game.rule,r.game.week,r.game.endless],[week.map,week.rule,week.week,false])
 assert.equal(send('create',{map:1}).game.week,undefined);db.close()
})
