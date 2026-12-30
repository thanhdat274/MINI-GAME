const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {run,drop,use,duelTicks}=require('../../../frontend/src/games/orchard/rules.mjs')
function setup(t){
 t.mock.timers.enable({apis:['Date'],now:1e12})
 const db=new DatabaseSync(':memory:'),api=require('./orchard')(db)
 let code
 function send(op,id,d={},status=200){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status,JSON.stringify(r));result=JSON.parse(JSON.stringify(r))})
  code??=result.code
  return result
 }
 send('create',1,{box:2})
 return {db,send,later:ms=>t.mock.timers.tick(ms)}
}
test('Hộp ở trình duyệt và máy chủ khớp từng nhịp, thứ tự quả hai bên giống nhau, hết giờ so điểm',t=>{
 const {db,send,later}=setup(t)
 const b=send('join',2).game.board,a=send('join',1).game.board
 assert.equal(a.box,2)
 assert.deepEqual([a.current,a.next,a.seed],[b.current,b.next,b.seed])
 later(3000)
 let r
 for(let second=1;second<=121&&!r?.game.end;second++){
  later(1000)
  const tick=Math.min(duelTicks,second*120),ops=[]
  if(second===9){ops.push([a.tick,'shake']);use(a,'shake')}
  if(second%4===0){const x=60+second*37%240;ops.push([a.tick,'drop',x]);a.aim=x;drop(a)}
  run(a,[],tick)
  r=send('sync',1,{tick,ops})
  assert.equal(r.game.tick,a.tick)
  assert.equal(r.game.scores[0],a.score)
  if(!r.game.end)r=send('sync',2,{tick,ops:[]})
 }
 const kept=JSON.parse(db.prepare('SELECT data FROM orchard_rooms').get().data)
 assert.deepEqual(kept.game.boards[0],JSON.parse(JSON.stringify(a)))
 assert.ok(r.game.end&&!r.game.forfeit)
 assert.ok(a.score>0)
 assert.equal(r.game.winner,0)
 assert.equal(db.prepare('SELECT count(*) n FROM game_results').get().n,2)
 db.close()
})
test('Không chạy trước giờ, thao tác tới quá muộn bị bỏ và trả lại hộp thật',t=>{
 const {db,send,later}=setup(t)
 send('join',2)
 assert.equal(send('sync',1,{tick:9999}).game.tick,120)
 later(3000);later(12000)
 send('sync',2,{tick:1440})
 const r=send('sync',1,{tick:1440,ops:[[130,'drop',90],[1300,'drop',90],['x'],[1400,'drop','x']]})
 assert.equal(r.game.board.balls.length,1)
 assert.equal(send('sync',1,{tick:1450}).game.board,undefined)
 db.close()
})
test('Tràn hộp trước thì thua, mất mạng quá 15 giây bị xử thua',t=>{
 const {db,send,later}=setup(t)
 send('join',2);later(3000)
 let r
 for(let s=1;s<=60&&!r?.game.end;s++){
  later(1000)
  const from=(s-1)*120
  send('sync',2,{tick:s*120,ops:[[from,'drop',180],[from+60,'drop',180]]})
  r=send('sync',1,{tick:s*120})
 }
 assert.ok(r.game.end);assert.equal(r.game.winner,0);assert.deepEqual(r.game.over,[false,true])
 assert.equal(send('again',2).seat,0);send('again',1)
 for(let s=0;s<20&&!r?.game?.forfeit;s++){later(1000);r=send('sync',1,{tick:0})}
 assert.equal(r.game.winner,1);assert.equal(r.seat,1);assert.ok(r.game.forfeit)
 db.close()
})
