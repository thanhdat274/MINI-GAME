const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,advance,input,blocked}=require('../../../frontend/src/games/chase/rules.mjs')
const game=()=>start(4,0,0,[],0)
test('Collision, speed, cooldown and authoritative movement',()=>{
 const g=game(),p=g.players[0]
 assert.equal(input(g,0,40),false)
 input(g,0,2|8|16)
 advance(g,3700)
 assert.ok(p.cool>g.tick)
 assert.ok(!blocked(0,p.x,p.y))
 assert.ok(p.x<43.36||p.y<3.36)
 const cd=p.cool
 input(g,0,16)
 advance(g,4000)
 assert.equal(p.cool,cd)
})
test('Jail, rescue, immunity, escape after 15s, capture and timeout',()=>{
 const g=game(),[a,b,c,d]=g.players
 b.x=a.x;b.y=a.y
 advance(g,3050)
 assert.ok(b.jail)
 Object.assign(d,{x:a.x+2,y:a.y})
 advance(g,3100)
 assert.equal(b.jail,0)
 assert.ok(b.safe)
 assert.equal(d.points,1)
 d.x=80
 advance(g,6100)
 assert.ok(b.jail)
 Object.assign(a,{x:20,y:0})
 advance(g,21200)
 assert.equal(b.jail,0)
 Object.assign(a,{x:b.x,y:b.y})
 Object.assign(c,{x:d.x,y:d.y})
 advance(g,24500)
 assert.equal(g.winner,0)
 const h=game()
 advance(h,123000)
 assert.equal(h.winner,0)
})
test('Team loot, unique pickup and exit',()=>{
 const g=game()
 for(let j=0;j<g.need;j++){
  const b=g.bags[j]
  for(const p of [g.players[1],g.players[3]])Object.assign(p,{x:b.x,y:b.y})
  advance(g,g.at+50)
  assert.equal(g.loot,j+1)
 }
 Object.assign(g.players[3],{x:0,y:0})
 advance(g,g.at+50)
 assert.equal(g.winner,1)
})
test('Bot routes across maps, both teams and sizes',()=>{
 for(const n of [2,6,10,20])for(let map=0;map<3;map++)for(const mode of [0,1]){
  const g=start(n,mode,map,Array.from({length:n},(_,i)=>i),0)
  for(let ms=3300;ms<124000&&g.phase==='play';ms+=300){
   advance(g,ms)
   for(const p of g.players)assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&!blocked(map,p.x,p.y))
  }
  assert.equal(g.phase,'end')
 }
})
test('Room capacity, team results, reconnect and rematch',()=>{
 const db=new DatabaseSync(':memory:'),api=require('./chase')(db)
 let code
 function call(i,op,d={},status=200){
  let result
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);result=r})
  return result
 }
 const old=Date.now
 let now=old()
 try{
  Date.now=()=>now
  code=call(0,'create',{mode:1,size:20}).code
  for(let i=1;i<20;i++)call(i,'join')
  call(20,'join',{},409);call(1,'start',{},409)
  const r=call(0,'start')
  assert.equal(r.players.length,20)
  assert.equal(r.players[0].team,1)
  assert.equal(r.ids,undefined)
  assert.equal(call(15,'join').me,15)
  for(let j=0;j<7;j++){
   now+=18000
   for(let i=0;i<20;i++)call(i,'sync')
  }
  assert.equal(call(1,'sync').winner,0)
  assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='chase' AND res=1").get().n,10)
  assert.equal(call(0,'start').match,2)
 }finally{Date.now=old;db.close()}
})
test('Người bỏ trận thua, đối thủ thật cuối cùng ở lại thắng, đồng đội thì theo kết quả đội',()=>{
 const old=Date.now
 let now=old()
 Date.now=()=>now
 try{
  for(const n of [2,3]){
   const db=new DatabaseSync(':memory:'),api=require('./chase')(db)
   let code
   const call=(i,op,d={})=>{let r;api(op,{code,name:'P'+i,...d},'guest'+i,(v,s=200)=>{assert.equal(s,200,v.error);r=v});return r}
   code=call(0,'create',{mode:1}).code
   for(let i=1;i<n;i++)call(i,'join')
   call(0,'start');now+=5000;call(0,'sync')
   for(let i=1;i<n;i++)call(i,'leave')
   let r
   for(let k=0;k<9;k++){now+=15000;r=call(0,'sync')}
   assert.equal(r.phase,'end')
   const rows=Object.fromEntries(db.prepare('SELECT player,res FROM game_results').all().map(v=>[v.player,v.res]))
   assert.equal(rows['guest:guest1'],-1)
   const mine=r.winner<0?0:r.winner===((0+r.mode)%2)?1:-1
   assert.equal(rows['guest:guest0'],n===2?1:mine)
   db.close()
  }
 }finally{Date.now=old}
})
