const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {speeds,CHECK}=require('../../../frontend/src/games/loto/rules.mjs')
function room(){
 const db=new DatabaseSync(':memory:'),s={db,now:Date.now(),code:''}
 const api=require('./loto')(db,()=>s.now)
 s.call=(i,op,d={},status=200)=>{
  let value
  api(op,{code:s.code,name:'P'+i,...d},'guest'+i,(r,c=200)=>{assert.equal(c,status,r.error);value=r})
  return value
 }
 s.data=()=>JSON.parse(db.prepare('SELECT data FROM loto_rooms WHERE code=?').get(s.code).data)
 s.save=r=>db.prepare('UPDATE loto_rooms SET data=? WHERE code=?').run(JSON.stringify(r),s.code)
 s.results=()=>db.prepare("SELECT player,res FROM game_results WHERE src='loto' ORDER BY player").all().map(r=>[r.player,r.res])
 return s
}
test('phòng 30 người: chỉ chủ phòng bắt đầu, vé khác nhau, giấu số sắp gọi',()=>{
 const s=room(),{call}=s
 s.code=call(0,'create',{tickets:3,goal:2,speed:9,auto:true,size:30}).code
 for(let i=1;i<30;i++)call(i,'join')
 call(30,'join',{},409);call(30,'sync',{},403);call(1,'start',{},409)
 const g=call(0,'start')
 assert.deepEqual([g.phase,g.goal,g.speed,g.auto,g.card.length,g.names.length],['ready',2,1,true,9,30])
 assert.notDeepEqual(call(1,'sync').card,g.card)
 const old=call(2,'sync').card
 assert.notDeepEqual(call(2,'swap',{match:g.match}).card,old)
 for(let i=0;i<30;i++)call(i,'ready',{match:g.match})
 const v=call(0,'sync')
 assert.equal(v.begin,s.now+1500)
 s.now=v.begin+speeds[1][1]*3+10
 for(let i=0;i<30;i++){
  const p=call(i,'sync')
  assert.equal(p.called.length,4)
  for(const k of ['order','cards','done'])assert.equal(p[k],undefined)
 }
 s.db.close()
})
test('hô nhầm, Kinh chung, ghi kết quả một lần, đếm số lần thắng và chơi lại',()=>{
 const s=room(),{call}=s
 s.code=call(0,'create',{auto:false}).code
 call(1,'join');call(2,'join')
 const {match}=call(0,'start'),r=s.data()
 r.game.cards[1]=r.game.cards[0];r.game.done[1]=r.game.done[0]
 r.game.done[2]=90
 s.save(r)
 s.now=r.game.begin+10
 assert.deepEqual([call(2,'claim',{match,marks:[]}).note,call(0,'sync').foul.i],['false',2])
 assert.equal(call(2,'claim',{match:match-1,marks:[]}).note,undefined)
 s.now=r.game.begin+(r.game.done[0]-1)*5000+800
 for(const i of [0,1,2])call(i,'sync')
 const marks=r.game.cards[0].flat()
 assert.equal(call(0,'claim',{match,marks:[]}).note,'miss')
 assert.equal(call(0,'claim',{match,marks}).phase,'check')
 s.now+=600
 assert.equal(call(1,'claim',{match,marks}).note,'win')
 s.now+=CHECK
 const end=call(2,'sync')
 assert.deepEqual([end.phase,end.winners,end.wins],['end',[0,1],[1,1,0]])
 call(0,'sync')
 assert.deepEqual(s.results(),[['guest:guest0',1],['guest:guest1',1],['guest:guest2',-1]])
 call(1,'lobby',{},409)
 assert.equal(call(0,'lobby').phase,'lobby')
 assert.equal(call(0,'configure',{goal:3}).goal,3)
 call(1,'configure',{goal:1},409)
 const again=call(0,'start')
 assert.deepEqual([again.match,again.goal,again.wins],[match+1,3,[1,1,0]])
 s.db.close()
})
test('bỏ ván giữa chừng: máy ngồi thay, chuyển chủ phòng, người ở lại được tính thắng',()=>{
 const s=room(),{call}=s
 s.code=call(0,'create',{size:5}).code
 call(1,'join')
 const g=call(0,'start')
 assert.equal(g.names.length,5)
 s.now=g.begin+20000
 call(1,'sync')
 assert.equal(call(0,'leave').left,true)
 const v=call(1,'sync')
 assert.deepEqual([v.host,v.names[0],v.bots.includes(0)],[1,'Máy 1',true])
 call(0,'join',{},409)
 for(let k=0;k<120&&call(1,'sync').phase!=='end';k++)s.now+=5000
 assert.equal(call(1,'sync').phase,'end')
 assert.deepEqual(s.results(),[['guest:guest0',-1],['guest:guest1',1]])
 // Khách mới vào sau khi xong ván thì cả phòng về phòng chờ.
 assert.deepEqual([call(3,'join').phase,call(1,'sync').names],['lobby',['P1','P3']])
 call(1,'leave');assert.equal(call(3,'sync').host,0)
 call(3,'leave');call(3,'sync',{},404)
 s.db.close()
})
