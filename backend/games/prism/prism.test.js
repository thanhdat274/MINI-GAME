const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
function setup(){
  let now=100000
  const db=new DatabaseSync(':memory:')
  const api=require('./prism')(db,()=>now)
  const seats={}
  function call(i,action,data={},expected=200){
    return api(action,{...seats[i],...data},'P'+i,(r,status=200)=>{
      assert.equal(status,expected,r.error)
      if(r.token) seats[i]={code:r.code,token:r.token}
      return r
    })
  }
  return {db,call,tick:ms=>now+=ms}
}
const stored=db=>JSON.parse(db.prepare('SELECT state FROM prism_rooms').get().state)
const store=(db,r)=>db.prepare('UPDATE prism_rooms SET state=?').run(JSON.stringify(r))

test('Rút lá trùng, kết nối lại, đánh lá vừa rút rồi chốt mỗi ván đúng một lần',()=>{
  const {db,call}=setup()
  const {code}=call(0,'create')
  call(1,'join',{code})
  call(0,'start')
  const r=stored(db)
  Object.assign(r,{turn:0,color:'0',top:'05',dir:1,debt:0,deck:['13','08']})
  r.players[0].hand=['08']
  r.players[1].hand=['21']
  store(db,r)
  const drawn=call(0,'draw',{version:r.version})
  assert.deepEqual(drawn.playable,[false,true])
  assert.equal(call(0,'join',{code}).drawnIndex,1)
  call(0,'draw',{version:r.version},400)
  const played=call(0,'play',{version:drawn.version,card:'08'})
  assert.equal(played.turn,1)
  const pass=call(1,'draw',{version:played.version})
  assert.equal(pass.turn,0)
  assert.equal(pass.drawnIndex,-1)
  const end=call(0,'play',{version:pass.version,card:'08'})
  assert.equal(end.phase,'round')
  call(0,'state')
  call(1,'state')
  assert.deepEqual(db.prepare("SELECT player,res,online FROM plays WHERE src='prism' ORDER BY player").all()
    .map(x=>[x.player,x.res,x.online]),[['user:P0',1,1],['user:P1',-1,1]])
})

test('Mã riêng, quyền chủ phòng, đủ 20 ghế, giấu bài, kiểm tra lượt',()=>{
  const {call,db}=setup()
  const {code,rules,mode}=call(0,'create')
  assert.equal(mode,'standard')
  assert.equal(rules.cards,7)
  assert.deepEqual(call(1,'list').rooms,[])
  call(1,'join',{code:'000000'},404)
  for(let i=1;i<20;i++) call(i,'join',{code})
  call(20,'join',{code},400)
  call(1,'start',{},400)
  call(1,'rules',{rules},400)
  call(1,'mode',{mode:'friends'},400)
  call(0,'start')
  const state=stored(db)
  Object.assign(state,{top:'05',color:'0',turn:0})
  state.players[0].hand=['11','12']
  store(db,state)
  const {version}=call(0,'state')
  for(let i=1;i<20;i++){
    const r=call(i,'state')
    assert.equal(r.players.length,20)
    for(const k of ['deck','pile','drawn','dispute','friendRules']) assert.equal(r[k],undefined)
    for(const p of r.players) assert.deepEqual(Object.keys(p),['name','count','score'])
  }
  call(1,'draw',{version},400)
  call(0,'play',{version,card:'fake'},400)
  call(0,'play',{version,card:'11'},400)
  assert.equal(call(0,'draw',{version}).hand.length,3)
  call(0,'draw',{version},400)
})
test('Phòng công khai, hết giờ, chủ phòng mất kết nối',()=>{
  const {call,tick}=setup()
  const {code}=call(0,'create',{public:true})
  assert.equal(call(1,'list').rooms[0].code,code)
  call(1,'join',{code})
  const r=call(0,'start')
  assert.deepEqual(call(2,'list').rooms,[])
  tick(23000)
  assert.notEqual(call(1,'state').version,r.version)
  tick(40000)
  const left=call(1,'state')
  assert.equal(left.me,0)
  assert.equal(left.winner,'P1')
  call(2,'join',{code})
  assert.equal(call(1,'start').phase,'play')
})
test('Luật chuẩn khóa luật nhà, chế độ bạn bè bật tắt từng luật',()=>{
  const {call}=setup()
  const {code,rules}=call(0,'create')
  call(1,'join',{code})
  call(0,'bots',{count:18,level:2})
  call(0,'rules',{rules:{...rules,stack:true}},400)
  call(0,'rules',{rules:{...rules,scoring:'low',seconds:30}})
  const friends=call(0,'mode',{mode:'friends'})
  assert.equal(friends.players.length,20)
  for(const k of ['stack','mix','seven','zero','jump','untilPlayable','force','replay','dispute','shout','numberOut'])
    for(const on of [true,false]) assert.equal(call(0,'rules',{rules:{[k]:on}}).rules[k],on)
  call(0,'rules',{rules:{cards:9}},400)
  call(0,'rules',{rules:{limit:10}},400)
  call(0,'start')
  call(0,'mode',{mode:'standard'},400)
})
test('Thách đấu +4 qua mạng: chỉ người thách thấy bài',()=>{
  const {call,db}=setup()
  const {code}=call(0,'create')
  call(1,'join',{code}); call(2,'join',{code})
  call(0,'start')
  const state=stored(db)
  Object.assign(state,{top:'05',color:'0',turn:0,dir:1,debt:0})
  state.players[0].hand=['w+4','07','12']
  state.players[1].hand=['11','12']
  store(db,state)
  let r=call(0,'state')
  r=call(0,'play',{version:r.version,card:'w+4',color:2})
  assert.equal(r.canChallenge,false)
  assert.equal(call(1,'state').canChallenge,true)
  call(2,'challenge',{version:r.version},400)
  r=call(1,'challenge',{version:r.version})
  assert.deepEqual(r.reveal.hand,['07','12'])
  assert.equal(r.players[0].count,6)
  assert.equal(r.turn,1)
  for(const i of [0,2]) assert.equal(call(i,'state').reveal,null)
})
test('Hô và bắt lỗi ngoài lượt không đổi đồng hồ',()=>{
  const {call,db,tick}=setup()
  const {code}=call(0,'create')
  call(1,'join',{code}); call(2,'join',{code})
  call(0,'start')
  const state=stored(db)
  Object.assign(state,{top:'05',color:'0',turn:0,dir:1})
  state.players[0].hand=['07','12']
  store(db,state)
  let r=call(0,'state')
  r=call(0,'play',{version:r.version,card:'07'})
  assert.equal(r.mustShout,true)
  tick(1000)
  assert.deepEqual(call(2,'state').catchSeats,[0])
  const c=call(2,'catch',{version:r.version,match:r.match,seat:0})
  assert.equal(c.players[0].count,3)
  assert.deepEqual([c.until,c.version,c.turn],[r.until,r.version,r.turn])
  assert.deepEqual(call(1,'state').catchSeats,[])
})
test('Phòng lưu theo kiểu cũ coi như hết hạn',()=>{
  const {call,db}=setup()
  call(0,'create',{public:true})
  const state=stored(db)
  delete state.format
  store(db,state)
  call(0,'state',{},404)
  assert.deepEqual(call(1,'list').rooms,[])
})

test('Shared seats, host transfer and cleanup in mixed rooms',()=>{
  const {call,db}=setup()
  const {code,rules}=call(0,'create',{public:true})
  const bots={count:18,level:2}
  call(0,'bots',bots)
  const full=call(1,'join',{code})
  assert.equal(full.me,1)
  assert.equal(full.players.length,20)
  assert.equal(full.botCount,18)
  assert.equal(call(2,'list').rooms.length,0)
  call(2,'join',{code},400)
  call(1,'bots',{count:0,level:0},400)
  call(0,'bots',{count:19,level:0},400)
  call(0,'bots',{count:1,level:1})
  call(0,'rules',{rules:{...rules,limit:3}})
  call(0,'bots',{count:2,level:0},400)
  call(0,'leave')
  const r=call(1,'bots',{count:2,level:1})
  assert.equal(r.me,0)
  assert.equal(r.players[0].name,'P1')
  call(1,'start')
  call(1,'bots',bots,400)
  call(1,'leave')
  assert.equal(db.prepare('SELECT count(*) AS n FROM prism_rooms').get().n,0)
})

test('Người và máy chung bàn chơi nhiều ván tới người thắng trận',()=>{
  const {call,tick}=setup()
  const {code}=call(0,'create')
  call(1,'join',{code})
  call(0,'mode',{mode:'friends'})
  call(0,'bots',{count:18,level:2})
  let r=call(0,'start'),rounds=1,moves=0
  for(let i=0;i<40000 && r.phase!=='lobby';i++){
    if(r.phase==='round'){
      call(1,'start',{},400)
      call(2,'join',{code},400)
      r=call(0,'start')
      assert.equal(r.round,++rounds)
      assert.equal(r.players.length,20)
    }
    const {turn}=r
    if(turn>=2){ tick(1700); moves++ }
    else{
      const {hand,playable,chooseColor,version}=call(turn,'state')
      const card=hand[playable.indexOf(true)]
      call(turn,chooseColor?'color':card?'play':'draw',{card,version,color:1,target:2})
    }
    r=call(0,'state')
    assert.deepEqual(r.players,call(1,'state').players)
  }
  assert.ok(moves&&r.winner)
  assert.ok(Math.max(...r.players.map(p=>p.score))>=500)
  assert.equal(call(0,'start').round,1)
})

test('Bỏ ván đang đấu tính thua, người còn lại duy nhất được tính thắng',()=>{
  const {db,call}=setup()
  const {code}=call(0,'create')
  call(1,'join',{code})
  call(0,'start')
  call(1,'leave')
  assert.deepEqual(db.prepare("SELECT player,res,online FROM plays WHERE src='prism' ORDER BY player").all()
    .map(x=>[x.player,x.res,x.online]),[['user:P0',1,1],['user:P1',-1,1]])
})
