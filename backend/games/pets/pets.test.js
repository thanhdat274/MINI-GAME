const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,hit,advance,fresh,encounter,camp,action,level,chance}=require('../../../frontend/src/games/pets/rules.mjs')
test('bắt thú, đổi đội, huấn luyện và tiến hóa hai lần',t=>{
 t.mock.method(Math,'random',()=>.01)
 const s=fresh(1)
 encounter(s,0,'wild')
 const low=chance(s.battle)
 action(s,0)
 assert.ok(chance(s.battle)>low)
 action(s,4)
 assert.equal(s.seals,5)
 assert.equal(s.team.length,2)
 camp(s,'pick',1)
 const p=s.team[1]
 camp(s,'evolve')
 assert.equal(p.form,0)
 s.coins=200
 for(let i=0;i<8;i++){
  camp(s,'train');camp(s,'evolve')
  assert.equal(p.form,i<2?0:i<7?1:2)
 }
 assert.equal(level(p),9)
 assert.equal(s.coins,0)
})
test('mở bốn vùng, thưởng thủ lĩnh và ngăn vượt vùng',()=>{
 const s=fresh(1)
 encounter(s,3,'boss')
 assert.ok(!s.battle)
 s.team[0].xp=570;s.team[0].form=2
 for(let z=0;z<4;z++){
  encounter(s,z,'boss')
  for(let i=0;s.battle&&i<8;i++)action(s,s.battle.you.energy>=2?1:0)
  assert.equal(s.stars,z+1)
  assert.equal(s.team.at(-1).id,8+z)
 }
})
test('đấu tay đôi, khóa lượt, hết thời gian, không đủ năng lượng',()=>{
 const g=start([0,0],false,100)
 const d={match:1,round:1,kind:1}
 assert.equal(hit(g,0,d),false)
 d.kind=2
 assert.equal(hit(g,0,d),true)
 assert.equal(hit(g,0,d),false)
 assert.equal(advance(g,20099),false)
 assert.equal(advance(g,20100),true)
 assert.equal(hit(g,1,d),false)
 assert.equal(g.players[1].hp,g.players[1].max)
 for(let j=0;j<20;j++)advance(g,g.until)
 assert.equal(g.phase,'end')
})
test('phòng săn 10 người, khán giả, giấu chiêu, đồng đội và chơi lại',()=>{
 const db=new DatabaseSync(':memory:')
 let now=Date.now(),code
 const api=require('./pets')(db,()=>now)
 function call(i,op,d={},status=200){
  let out
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);out=r})
  return out
 }
 code=call(0,'create',{size:10}).code
 for(let i=1;i<10;i++)assert.equal(call(i,'join',{pet:i%4}).me,i)
 assert.equal(call(10,'join').me,-1)
 call(1,'start',{},409)
 let g=call(0,'start').game
 assert.equal(g.players.length,10)
 call(10,'move',{},403)
 for(let round=1;round<=5&&g.phase==='play';round++){
  for(let i=0;i<10;i++){
   g=call(i,'move',{round,match:1,kind:round===2?1:0}).game
   if(i===0&&round===1)assert.equal(call(1,'sync').game.orders[0],true)
  }
 }
 assert.equal(g.phase,'end')
 assert.equal(g.winner,0)
 assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='pets' AND res=1").get().n,10)
 now+=1000
 assert.equal(call(0,'start').game.match,2)
 call(0,'leave')
 assert.equal(call(1,'sync').host,1)
 db.close()
})
