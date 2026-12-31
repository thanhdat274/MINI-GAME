const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,input,batch,view,advance}=require('../../../frontend/src/games/festival/rules.mjs')
function move(g){
 const p=g.players[0],q=p.q
 return [{match:g.match,round:g.round,serial:p.serial,key:p.seq?.[0]??p.answer??0},
  q.show||q.green&&q.green+100||q.center&&q.at+q.center*10||g.begin+200]
}
test('8 trò, đúng thời điểm, loại lượt trùng và giấu đáp án',()=>{
 const g=start(2,2,[],100000)
 assert.equal(new Set(g.order).size,8)
 for(let i=0;i<8;i++){
  const [d,t]=move(g)
  assert.equal(input(g,0,d,g.begin-1),false)
  for(const k of ['answer','players','seq','seed'])assert.equal(view(g,0,t)[k],undefined)
  assert.ok(input(g,0,d,t))
  assert.ok(g.players[0].score>0)
  assert.equal(input(g,0,d,t+500),false)
  advance(g,g.until)
  if(g.phase==='break')advance(g,g.until)
 }
 assert.deepEqual(g.totals,[800,0])
 assert.deepEqual(g.winners,[0])
})
function only(kind){
 for(let seed=1;;seed++){const g=start(2,2,[],100000,1,seed);if(g.order[0]===kind)return g}
}
const send=(g,moves,now)=>batch(g,0,{match:g.match,round:g.round,serial:g.players[0].serial,moves},now)
test('mạng chậm vẫn chấm đúng lúc bấm, nhưng không nhận giờ quá cũ hay ở tương lai',()=>{
 for(const lag of [0,150,300,1000]){
  const g=only(4),at=g.begin+g.players[0].q.center*10
  assert.ok(send(g,[{key:0,at}],at+lag))
  assert.equal(g.players[0].score,1,'trễ '+lag)
 }
 const g=only(7),q=g.players[0].q
 send(g,[{key:0,at:q.green+100}],q.green-200)
 assert.equal(g.players[0].score,0)
 const run=only(2),t=run.begin+3000
 assert.ok(send(run,[0,1,0,1].map((key,i)=>({key,at:t+i*100})),t+700))
 assert.equal(run.players[0].score,4)
 assert.equal(send(run,'x',t+800),false)
 assert.equal(batch(run,0,{match:1,round:0,serial:0,moves:[{key:0,at:t+900}]},t+900),false)
 send(run,[{key:0,at:run.begin}],t+5000)
 assert.equal(run.players[0].last,t+3500)
})
test('nhớ dãy hình: sai thì đổi dãy, không lặp lại dãy cũ để kiếm điểm',()=>{
 const g=only(3),p=g.players[0],old=p.seq
 let t=p.q.show
 send(g,[{key:p.seq[0],at:t},{key:(p.seq[1]+1)%4,at:t+=100}],t)
 assert.notEqual(p.seq,old)
 assert.equal(p.pos,0)
 assert.ok(p.q.show>t)
 assert.equal(send(g,[{key:p.seq[0],at:t+100}],t+100),false)
})
test('máy chơi hết giải ở cả ba thể thức',()=>{
 for(const [mode,n] of [3,5,8].entries()){
  const g=start(30,mode,Array.from({length:29},(_,i)=>i+1),100000)
  advance(g,400000)
  assert.equal(g.history.length,n)
  assert.ok(g.winners.length)
  assert.equal(g.totals[0],0)
 }
})
test('30 khách, quyền chủ phòng, đồng hạng và chơi lại',()=>{
 const db=new DatabaseSync(':memory:')
 let now=Date.now(),code
 const api=require('./festival')(db,()=>now)
 function call(i,op,d={},status=200){
  let value
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);value=r})
  return value
 }
 code=call(0,'create',{mode:0,size:30}).code
 for(let i=1;i<30;i++)call(i,'join')
 call(30,'join',{},409)
 call(1,'start',{},409)
 const first=call(0,'start')
 const g=JSON.parse(db.prepare('SELECT data FROM festival_rooms WHERE code=?').get(code).data).game
 const [d,t]=move(g)
 now=t
 for(const i of [0,1])assert.ok(call(i,'answer',{...d,moves:[{key:d.key,at:t}]}).score)
 for(let step=0;step<7;step++){
  now+=10000
  for(let i=0;i<30;i++)call(i,'sync')
 }
 const end=call(0,'sync')
 assert.deepEqual(end.winners,[0,1])
 assert.deepEqual(end.totals.slice(0,3),[100,100,0])
 assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='festival'").get().n,30)
 assert.equal(call(0,'start').match,first.match+1)
 call(0,'leave')
 assert.equal(call(1,'sync').host,1)
 db.close()
})
