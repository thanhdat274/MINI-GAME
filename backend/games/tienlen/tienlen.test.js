const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {legalMoves}=require('../../../frontend/src/games/tienlen/rules.mjs')
function room(){
 const db=new DatabaseSync(':memory:'),s={db,now:Date.now(),code:''}
 const api=require('./tienlen')(db,()=>s.now)
 s.call=(i,op,d={},status=200)=>{
  let value
  api(op,{code:s.code,name:'P'+i,...d},'guest'+i,(r,c=200)=>{assert.equal(c,status,r.error);value=r})
  return value
 }
 s.open=(people,config)=>{s.code=s.call(0,'create',config).code;for(let i=1;i<people;i++)s.call(i,'join')}
 s.data=()=>JSON.parse(db.prepare('SELECT data FROM tienlen_rooms WHERE code=?').get(s.code).data)
 s.results=()=>db.prepare("SELECT player,res FROM game_results WHERE src='tienlen' ORDER BY player").all().map(r=>[r.player,r.res])
 // Người thật đánh lá đầu tiên hợp lệ, máy tự đi theo giờ.
 s.finish=people=>{
  for(let n=0;n<900;n++){
   s.now+=1000
   for(const i of people){
    const v=s.call(i,'sync')
    if(v.phase==='end')return v
    if(v.game.turn)continue
    const move=legalMoves(v.game)[0]
    s.call(i,move?'play':'pass',{match:v.match,move:v.game.move,cards:move?.cards})
   }
  }
  assert.fail('ván không dừng')
 }
 return s
}
test('bài người khác không bao giờ được gửi đi, mỗi người thấy mình ở ghế 0',()=>{
 const s=room();s.open(3,{instant:false})
 s.call(0,'start')
 const {game,ids}=s.data()
 assert.equal(ids[3],'bot:3')
 for(let i=0;i<3;i++){
  const v=s.call(i,'sync')
  assert.deepEqual(v.game.hands[0],game.hands[i])
  assert.deepEqual(v.game.hands.slice(1).map(h=>[h.length,h.some(c=>c!==null)]),Array(3).fill([13,false]))
  assert.equal(v.names[0],'P'+i)
  assert.equal((v.game.turn+i)%4,game.turn)
  // Không trường nào khác chứa lá trên tay người khác.
  assert.deepEqual([v.thrown,v.game.pile,v.game.pot,v.game.gain],[[],[],undefined,undefined])
  assert.equal(v.game.need,i===game.turn?game.need:null)
 }
 s.db.close()
})
test('phòng chờ: đủ chỗ, chỉ chủ đổi luật và bắt đầu, bỏ giá trị lạ',()=>{
 const s=room();s.open(2,{size:3,time:7,mode:'hack'})
 let v=s.call(0,'sync')
 assert.deepEqual([v.phase,v.time,v.mode,v.size],['lobby',30,'rank',3])
 s.call(1,'start',{},409);s.call(1,'configure',{mode:'count'},409)
 v=s.call(0,'configure',{mode:'count',time:15,stack:false,level:2})
 assert.deepEqual([v.mode,v.time,v.stack,v.level],['count',15,false,2])
 s.call(2,'join');s.call(3,'join',{},409);s.call(3,'sync',{},403)
 assert.equal(s.call(0,'configure',{size:2}).size,3)
 s.now+=20000;s.call(0,'sync');s.now+=30000
 // Hai người kia đóng trang đã lâu thì nhường chỗ.
 s.call(3,'join')
 assert.deepEqual(s.call(0,'sync').names,['P0','P3'])
 s.db.close()
})
test('nước sai, nước trễ và nước ngoài lượt không đổi ván',()=>{
 const s=room();s.open(2,{size:2,instant:false})
 s.call(0,'start')
 const g=s.data().game,turn=g.turn,other=1-turn,base={match:1,move:0}
 s.call(turn,'play',{...base,cards:g.hands[other].slice(0,1)},400)
 s.call(turn,'play',{...base,cards:'x'},400);s.call(turn,'pass',base,400)
 s.call(turn,'play',{...base,cards:[g.need,g.need]},400)
 s.call(other,'play',{...base,cards:g.hands[other].slice(0,1)})
 s.call(turn,'play',{match:0,move:0,cards:[g.need]})
 assert.equal(s.data().game.move,0)
 assert.equal(s.call(turn,'play',{...base,cards:[g.need]}).game.move,1)
 // Bấm hai lần: lần sau mang số nước cũ nên bị bỏ qua.
 assert.equal(s.call(turn,'play',{...base,cards:[g.need]}).game.move,1)
 s.db.close()
})
test('hết giờ thì tự đánh lá nhỏ nhất hoặc bỏ lượt, người vắng không giữ cả bàn chờ',()=>{
 const s=room();s.open(2,{size:2,time:15,instant:false})
 s.call(0,'start')
 const {turn,need}=s.data().game,other=1-turn
 s.now+=15000
 assert.equal(s.call(other,'sync').game.move,0)
 s.now+=1300
 assert.deepEqual(s.call(other,'sync').thrown,[need])
 s.now+=16300
 const v=s.call(turn,'sync')
 assert.deepEqual([v.game.last.type,v.game.last.seat,v.game.top],['pass',1,null])
 for(let k=0;k<3;k++){s.now+=16000;s.call(turn,'sync')}
 if(s.data().game.turn===turn){const w=s.call(turn,'sync');s.call(turn,'play',{match:1,move:w.game.move,cards:legalMoves(w.game)[0].cards})}
 const before=s.data().game.move
 s.now+=3300;s.call(turn,'sync')
 assert.equal(s.data().game.move,before+1)
 s.db.close()
})
test('đánh hết ván với máy, ghi kết quả một lần, cộng dồn điểm và người nhất đi trước ván sau',()=>{
 for(const mode of ['rank','count'])for(const size of [2,3,4]){
  const s=room();s.open(2,{mode,size})
  s.call(0,'start')
  const v=s.finish([0,1])
  assert.equal(v.game.scores.reduce((a,b)=>a+b),0)
  assert.ok(v.game.hands.flat().every(c=>c!==null))
  s.call(1,'sync')
  const win=s.data().game.result.winner,points=s.data().game.scores
  assert.deepEqual(s.results(),[['guest:guest0',win===0?1:-1],['guest:guest1',win===1?1:-1]])
  s.call(1,'start',{},409)
  s.call(0,'configure',{},409)
  const next=s.call(0,'start')
  assert.equal(next.match,2)
  if(next.phase==='play'){assert.equal(s.data().game.turn,win);assert.deepEqual(next.game.scores,points)}
  s.db.close()
 }
})
test('phòng miền Bắc và Sâm: đổi kiểu bài, báo sâm đúng lượt, đánh hết ván',()=>{
 for(const [law,size] of [['bac',13],['sam',10]])for(const n of [2,4]){
  const s=room();s.open(2,{size:n})
  s.call(1,'configure',{law},409)
  assert.equal(s.call(0,'configure',{law,instant:false}).law,law)
  assert.equal(s.call(1,'sync').law,law)
  let v=s.call(0,'start')
  assert.equal(v.game.hands[0].length,size)
  if(law==='sam'){
   s.now+=1100
   while(s.data().game.asking!==null&&s.data().game.turn>1&&s.data().game.sam===null){s.call(0,'sync');s.now+=1100}
   const g=s.data().game
   if(g.asking!==null){
    const base={match:1,move:g.move}
    s.call(g.turn,'play',{...base,cards:[g.hands[g.turn][0]]},400)
    s.call(1-g.turn,'sam',base)
    assert.equal(s.data().game.sam,null)
    v=s.call(g.turn,'sam',base)
    assert.deepEqual([v.game.sam,v.game.asking,v.game.turn],[0,null,0])
    assert.equal(s.call(1-g.turn,'sync').game.sam,n===2?1:(g.turn-(1-g.turn)+n)%n)
    s.call(g.turn,'sam',{...base,move:g.move+1},400)
   }
  }
  v=s.finish([0,1])
  assert.equal(v.game.scores.reduce((a,b)=>a+b),0)
  assert.equal(s.results().length,2)
  s.db.close()
 }
})
test('rời giữa ván tính thua, máy đánh thay, chủ phòng được chuyển; người cuối rời thì xóa phòng',()=>{
 const s=room();s.open(3,{size:3,instant:false})
 s.call(0,'start')
 assert.deepEqual(s.call(0,'leave'),{left:true})
 let v=s.call(1,'sync')
 assert.deepEqual([v.host,v.bots,v.names[2]],[0,[false,false,true],'Máy 1'])
 s.call(0,'join',{},409)
 v=s.finish([1,2])
 assert.equal(s.results().length,3)
 assert.deepEqual(s.results()[0],['guest:guest0',-1])
 // Người mới vào lúc hết ván: cả phòng về phòng chờ.
 assert.deepEqual([s.call(4,'join').phase,s.call(1,'sync').names],['lobby',['P1','P2','P4']])
 for(const i of [1,2,4])s.call(i,'leave')
 s.call(1,'sync',{},404)
 s.db.close()
})
test('đối thủ bỏ hết rồi mình rời thì ván hai người vẫn có kết quả',()=>{
 const s=room();s.open(2,{size:2,instant:false})
 s.call(0,'start');s.call(0,'leave')
 s.finish([1])
 assert.deepEqual(s.results(),[['guest:guest0',-1],['guest:guest1',1]])
 s.db.close()
})
test('phỏm online: giấu bài, chỉ người tới lượt được ăn hoặc đánh, ván chạy tới hết và cộng điểm',()=>{
 const phom=require('../../../frontend/src/games/tienlen/phom.mjs')
 const s=room();s.open(3,{law:'phom',size:4,level:0})
 s.call(0,'start')
 const first=s.data()
 if(first.game.phase==='play')for(let i=0;i<3;i++){
  const v=s.call(i,'sync')
  assert.deepEqual(v.game.hands[0],first.game.hands[i])
  assert.ok(v.game.hands.slice(1).flat().every(c=>c===null)&&v.game.stock.every(c=>c===null)&&!v.game.fed)
  // Chưa tới lượt thì lệnh bị bỏ qua.
  if(v.game.turn)assert.equal(s.call(i,'draw',{match:v.match,move:v.game.move}).game.move,v.game.move)
 }
 let over
 for(let n=0;n<400&&!over;n++){
  s.now+=1000
  for(const i of [0,1,2]){
   const v=s.call(i,'sync'),d={match:v.match,move:v.game.move}
   if(v.phase==='end'){over=v;break}
   if(v.game.turn)continue
   if(v.game.stage==='take'){
    s.call(i,'play',{...d,cards:[v.game.hands[0][0]]},400)
    if(!phom.canEat(v.game,0))s.call(i,'eat',d,400)
    s.call(i,phom.canEat(v.game,0)?'eat':'draw',d)
   }else{
    s.call(i,'draw',d,400);s.call(i,'play',{...d,cards:['x']},400)
    s.call(i,'play',{...d,cards:[phom.botDrop(phom.viewOf(v.game,0))]})
   }
  }
 }
 assert.ok(over)
 assert.equal(over.points.reduce((a,b)=>a+b,0),0)
 assert.ok(over.game.hands.flat().every(c=>c!==null))
 assert.equal(s.results().length,3)
 s.call(0,'start');assert.equal(s.data().game.round,2)
 s.db.close()
})
test('phỏm online: hết giờ thì máy bốc và đánh hộ, rời giữa ván tính thua',()=>{
 let s
 do{s?.db.close();s=room();s.open(2,{law:'phom',size:2});s.call(0,'start')}while(s.data().game.phase!=='play')
 const turn=s.data().game.turn
 s.now+=32000;s.call(1-turn,'sync')
 assert.equal(s.data().game.turns[turn],1)
 s.call(1,'leave')
 let v
 for(let n=0;n<200&&v?.phase!=='end';n++){s.now+=16000;v=s.call(0,'sync')}
 assert.equal(v.phase,'end')
 assert.equal(s.results().find(r=>r[0]==='guest:guest1')[1],-1)
 s.db.close()
})
