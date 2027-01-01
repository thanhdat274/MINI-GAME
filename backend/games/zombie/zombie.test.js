const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Chủ phòng, 4 ghế, chặn ghế thứ năm, tiếp tục sau khi có người rời',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./zombie')(db)
 let code
 function send(op,id,status=200,d={}){
  let result
  api(op,{name:'P'+id,code,gun:id,...d},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=send('create',0).code
 send('start',0,400)
 for(let i=1;i<4;i++)assert.equal(send('join',i).seat,i)
 send('join',4,403)
 send('leave',0)
 assert.equal(send('sync',1).seat,0)
 send('join',4)
 send('start',2,400)
 const r=send('start',1)
 assert.equal(r.game.players.length,4)
 assert.equal(r.ids,undefined)
 send('sync',1,200,{x:1,y:0})
 assert.equal(send('sync',2).game.players[0].dx,1)
 send('leave',2)
 assert.ok(send('sync',1).game.players[1].left)
 assert.equal(send('sync',3).game.phase,'play')
 db.close()
})
test('Phòng thử thách tuần: cả đội cùng súng, cùng luật',()=>{
 const {weekGame}=require('../../../frontend/src/games/zombie/rules.mjs')
 const db=new DatabaseSync(':memory:'),api=require('./zombie')(db),week=weekGame()
 let code
 const send=(op,id,d={})=>{let out;api(op,{name:'P'+id,code,gun:id,...d},String(id),(r,s=200)=>{assert.equal(s,200);out=r});return out}
 code=send('create',0,{endless:true}).code;send('join',1)
 assert.equal(send('configure',0,{weekly:true}).rule.weekly,true)
 const {game}=send('start',0)
 assert.deepEqual([game.map,game.rule,game.week,!!game.endless],[week.map,week.rule,week.week,false])
 assert.deepEqual(game.players.map(p=>p.gun),[week.gun,week.gun]);db.close()
})
