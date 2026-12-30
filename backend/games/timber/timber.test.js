const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,play,choices,slots,tick,bot,color}=require('../../../frontend/src/games/timber/rules.mjs')
function move(g,d){
 return play(g,g.turn,{rev:g.rev,match:g.match,force:0,...d},100)
}
test('rút, đặt, bảo vệ đỉnh, từ chối lượt cũ, đổ khi lệch',()=>{
 const g=start(1,0,0)
 assert.ok(!move(g,{id:44}))
 assert.ok(move(g,{id:0}))
 assert.ok(!move(g,{slot:1,rev:0}))
 assert.ok(move(g,{slot:1}))
 assert.equal(g.best,16)
 assert.deepEqual(slots(g),[0,2])
 assert.ok(!move(g,{id:42}))
 assert.ok(move(g,{id:1}))
 assert.equal(g.phase,'end')
 assert.equal(g.winner,-1)
})
test('bot ba mức và thử thách đúng màu, đúng số',()=>{
 for(const level of [0,1,2]){
  const g=start(2,1,0)
  for(let i=0;i<180&&g.phase==='play';i++)assert.ok(move(g,bot(g,level)))
  assert.equal(g.phase,'end')
 }
 const g=start(3,5,0)
 assert.ok(!move(g,{id:[0,1,2].find(id=>color(id)!==g.target)}))
 assert.ok(move(g,{id:choices(g)[0]}))
 assert.ok(move(g,{slot:1}))
 assert.deepEqual(choices(g),[g.target])
})
test('đếm ngược và sinh tồn',()=>{
 const g=start(2,4,0,10)
 assert.ok(!tick(g,9999))
 assert.ok(tick(g,10000))
 assert.equal(g.winner,1)
 const h=start(3,6,0)
 for(let i=0;i<2;i++){
  move(h,{id:0});move(h,{slot:1});move(h,{id:1})
  assert.equal(h.alive.length,2-i)
  if(!i){assert.equal(h.phase,'fall');tick(h,5000);assert.equal(h.turn,2)}
 }
 assert.equal(h.winner,2)
})
test('12 ghế, khán giả, đổi lượt, ghi kết quả và tái đấu',()=>{
 const db=new DatabaseSync(':memory:')
 let now=Date.now(),code
 const api=require('./timber')(db,()=>now)
 function call(i,op,d={},status=200){
  let out
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);out=r})
  return out
 }
 code=call(0,'create').code
 for(let i=1;i<12;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(12,'join').me,-1)
 call(1,'start',{},409)
 const g=call(0,'start').game
 const d={match:g.match,rev:0,id:0,force:0}
 call(12,'move',d,403)
 assert.equal(call(1,'move',d).game.held,null)
 assert.equal(call(0,'move',d).game.held,0)
 assert.equal(call(0,'move',{...d,slot:1,rev:1}).game.turn,1)
 assert.equal(call(1,'move',{...d,id:1,rev:2}).game.winner,0)
 assert.equal(call(12,'sync').game.phase,'end')
 assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='timber'").get().n,12)
 assert.equal(call(0,'start').game.match,2)
 call(0,'leave')
 assert.equal(call(1,'sync').host,1)
 db.close()
})
