const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,advance,input,zone}=require('../../../frontend/src/games/stick/rules.mjs')
const duel=(mode=0)=>start(2,mode,0,[0,1],[],0)
test('All maps and game types decide a result by 90 seconds',()=>{
 for(let mode=0;mode<3;mode++)for(let map=0;map<3;map++){
  const g=start(8,mode,map,[0,1,2,3,0,1,2,3],[0,1,2,3,4,5,6,7],0)
  advance(g,94000)
  assert.equal(g.phase,'end')
  assert.ok(g.tick<=3600)
  assert.ok(g.winner>=-1&&g.winner<(mode===1?2:8))
 }
})
test('Double jump, pickup, spikes, platform damage and bombs',()=>{
 const g=duel(),p=g.fighters[0]
 assert.equal(input(g,0,32),false)
 p.x=165
 input(g,0,4);advance(g,2225)
 assert.equal(p.weapon,1)
 assert.equal(p.jumps,1)
 input(g,0,0);advance(g,2250)
 input(g,0,4);advance(g,2275)
 assert.equal(p.jumps,0)
 p.y=292;p.vy=0
 input(g,0,8);advance(g,2300)
 assert.equal(g.platforms[0].hp,1)
 g.shots.push({x:135,y:310,vx:0,vy:0,gravity:0,w:4,ttl:1,i:0})
 advance(g,2325)
 assert.equal(g.platforms[0].hp,0)
 p.x=g.traps[0];p.y=433
 advance(g,2350)
 assert.ok(p.hp<100&&p.vy<0)
})
test('All skills, no friendly fire, zone and lives',()=>{
 const g=start(4,1,1,[0,1,2,3],[],0)
 const [a,b,c,d]=g.fighters
 a.x=260;b.x=390;c.x=450;d.x=498;c.hp=50
 for(let i=0;i<4;i++)input(g,i,16)
 advance(g,2225)
 assert.ok(a.dash>0)
 assert.ok(b.shield>0)
 assert.ok(c.hp>50&&c.hp<80)
 assert.equal(b.hp,100)
 assert.ok(g.fx.length)
 const h=duel(2)
 advance(h,10000)
 assert.ok(zone(h)>0)
 h.fighters[0].x=-20;advance(h,10100)
 assert.equal(h.winner,1)
})
test('8 guest room and team scoring, no injected positions',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./stick')(db)
 let code
 function call(i,op,d={},status=200){
  let result
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{
   assert.equal(s,status,r.error);result=r
  })
  return result
 }
 const clock=Date.now
 let now=clock()
 try{
  Date.now=()=>now
  code=call(0,'create',{mode:1}).code
  for(let i=1;i<8;i++)call(i,'join')
  call(8,'join',{},409);call(2,'start',{},409)
  const r=call(0,'start')
  assert.equal(r.fighters.length,8)
  assert.equal(r.ids,undefined)
  now+=2300
  call(0,'sync',{keys:2,match:1,x:900})
  now+=100
  const a=call(1,'sync')
  assert.ok(a.fighters[0].x>130&&a.fighters[0].x<200)
  for(let j=0;j<5;j++){
   now+=19000
   for(let i=0;i<8;i++)call(i,'sync')
  }
  assert.equal(call(0,'sync').phase,'end')
  assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='stick'").get().n,8)
  assert.equal(call(0,'start').match,2)
 }finally{Date.now=clock;db.close()}
})
test('Người bỏ trận thua, đối thủ thật cuối cùng ở lại thắng, đồng đội thì theo kết quả đội',()=>{
 const old=Date.now
 let now=old()
 Date.now=()=>now
 try{
  for(const n of [2,3]){
   const db=new DatabaseSync(':memory:'),api=require('./stick')(db)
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
   const mine=r.winner<0?0:r.winner===(0)?1:-1
   assert.equal(rows['guest:guest0'],n===2?1:mine)
   db.close()
  }
 }finally{Date.now=old}
})
