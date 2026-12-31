const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {dropMs}=require('../../../frontend/src/games/claw/rules.mjs')
function room(){
 const c={now:Date.now(),db:new DatabaseSync(':memory:'),code:''}
 const api=require('./claw')(c.db,()=>c.now)
 c.call=(i,op,d={},status=200)=>{
  let result
  api(op,{code:c.code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);result=JSON.parse(JSON.stringify(r))})
  return result
 }
 return c
}
test('phòng 8 người: quyền chủ, luân phiên, chặn sai lượt, kết quả và chơi lại',()=>{
 const c=room(),{call}=c
 c.code=call(0,'create',{rounds:3,theme:2}).code
 call(0,'start',{},409)
 for(let i=1;i<8;i++)call(i,'join')
 assert.equal(call(8,'join').me,-1)
 call(1,'start',{},409)
 let r=call(0,'start')
 assert.equal(r.theme,2)
 for(let k=0;k<24;k++){
  const g=r.game,i=g.turn,q=g.board[0],move={op:'drop',match:g.match,seq:g.seq,x:i?0:q.x,z:i?1.02:q.z}
  assert.equal(i,k%8)
  assert.equal(call((i+1)%8,'move',move).rejected,true)
  assert.equal(call(i,'move',move).rejected,false)
  assert.equal(call(i,'move',move).rejected,true)
  c.now+=dropMs
  r=call(i,'sync')
 }
 assert.equal(r.phase,'end')
 assert.ok(r.game.winners.includes(0))
 assert.equal(c.db.prepare("SELECT count(*) n FROM game_results WHERE src='claw'").get().n,8)
 assert.equal(call(0,'start').game.match,2)
 c.db.close()
})
test('hết giờ mất lượt, người xem vào ván sau, rời phòng đổi chủ',()=>{
 const c=room(),{call}=c
 c.code=call(0,'create').code;call(1,'join')
 call(0,'start')
 assert.equal(call(2,'join').me,-1)
 assert.equal(call(2,'seat').phase,'aim')
 c.now+=25001
 let r=call(1,'sync')
 assert.equal(r.game.drop.timeout,true)
 c.now+=dropMs
 r=call(1,'sync')
 assert.equal(r.game.turn,1)
 assert.equal(r.game.players[0].score,0)
 call(0,'leave')
 r=call(1,'sync')
 assert.equal(r.phase,'end')
 assert.equal(r.host,1)
 assert.deepEqual(r.game.winners,[1])
 r=call(2,'seat')
 assert.deepEqual([r.phase,r.names.length,r.me,r.host],['lobby',2,1,0])
 call(3,'leave',{},403)
 assert.equal(call(1,'start').game.players.length,2)
 c.db.close()
})
