const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const create=require('./wordshow')
function setup(mode,count=2){
  const db=new DatabaseSync(':memory:')
  let now=10000,code,version
  const app=create(db,()=>now)
  function call(action,id=0,value,extra={},status=200){
    let response
    app(action,{code,version,value,mode,...extra},'P'+id,(data,http=200)=>{
      assert.equal(http,status,JSON.stringify(data))
      response=data
      if(data.code){code=data.code;version=data.version}
    })
    return response
  }
  call('create')
  for(let i=1;i<count;i++)call('join',i)
  const state=call('start')
  return {call,state,pass:ms=>now+=ms,raw:()=>JSON.parse(db.prepare('select data from wordshow').get().data)}
}
test('Bom chữ chặn sai lượt và từ lặp, tự nổ đủ 3 tim, ghi điểm một lần',()=>{
  const {call,state,pass}=setup('bomb')
  const {words}=require('../../../frontend/src/games/words/rules.mjs').dictionary(require('fs').readFileSync(require.resolve('../../../frontend/src/games/words/words.txt'),'utf8'))
  const word=[...words].find(s=>s.startsWith(state.prompt+' '))
  call('play',1,word,{},400)
  assert.equal(call('play',0,word).turn,1)
  call('play',1,word,{},400)
  pass(200000)
  assert.equal(call('state').phase,'end')
  call('state')
  assert.equal(call('rank').rows[0].wins,1)
})
test('PvP không lộ đáp án, chặn lượt cũ, thắng 3 câu, không cho người ngoài xem',()=>{
  const {call,state,raw}=setup('pvp')
  assert.equal(state.list,undefined)
  call('state',3,null,{},403)
  for(let i=0;i<3;i++)call('play',0,raw().list[0][0])
  call('play',1,'abc',{version:state.version},409)
  assert.deepEqual(call('state').winners,[0])
})
test('Rời phòng ngay khi hết giờ một câu vẫn kết thúc trận',()=>{
  const {call,pass}=setup('pvp')
  pass(31000)
  call('leave',1)
  assert.equal(call('state').phase,'end')
  assert.deepEqual(call('rank').rows.map(r=>r.name),['P0']) // Người bỏ trận thua, người ở lại thắng.
})
test('PvP hết 5 câu không ai đoán thì hòa',()=>{
  const {call,pass}=setup('pvp')
  pass(150000)
  assert.deepEqual(call('state').winners,[])
})
test('Cặp đôi chỉ hiện đáp án khi cả hai gửi, chấp nhận cùng phiên bản',()=>{
  const {call}=setup('pair')
  for(let i=1;i<=10;i++){
    const old=call('state')
    call('play',0,'Phở '+i)
    assert.ok(!JSON.stringify(call('state',1)).includes('"phở '+i+'"'))
    call('play',0,'cơm',{},400)
    call('play',1,'phở '+i,{version:old.version,round:i,phase:'play'})
  }
  assert.equal(call('state').note,'100% ăn ý')
  assert.equal(call('rank').rows.length,0)
})
test('Gián điệp nhận từ riêng, không thể tự bầu hay bỏ hai phiếu',()=>{
  const {call,raw}=setup('spy',3)
  const {spy}=raw()
  for(let i=0;i<3;i++){
    const v=call('state',i)
    assert.equal(v.spy,undefined)
    assert.equal(v.secret,raw().secrets[Number(i===spy)])
    call('play',i,'thường gặp')
  }
  call('play',0,'0',{},400)
  call('play',0,'1',{},200)
  call('play',0,'2',{},400)
  call('play',1,'0')
  assert.equal(call('play',2,'0').phase,'end')
})

test('Bom giữ kín hạn, không đổi lượt vì emoji và phục thù khi đủ người',()=>{
  const {call,pass,state,raw}=setup('bomb')
  assert.ok(raw().until>=30000&&raw().until<=55000)
  assert.equal(state.until,undefined)
  assert.equal(call('react',1,'😂').version,state.version)
  assert.equal(call('state').react.emoji,'😂')
  pass(raw().until-10000-4900)
  assert.equal(call('state').hot,true)
  pass(300000)
  assert.equal(call('state').phase,'end')
  assert.equal(call('rematch').phase,'end')
  assert.equal(call('rematch',1).match,2)
  pass(300000)
  call('state')
  assert.equal(call('rank').rows[0].wins,2)
  assert.equal(call('rank',0,null,{period:'week'}).rows[0].wins,2)
  pass(40*86400000)
  assert.equal(call('rank',0,null,{period:'month'}).rows.length,0)
})
test('Vẽ và Từ cấm chỉ gửi đáp án cho người mô tả',()=>{
  for(const mode of ['paint','taboo']){
    const {call,state,pass}=setup(mode,3)
    assert.equal(call('state',1).card,undefined)
    call('play',0,mode==='paint'?[0,-1,2]:state.card[1],{},400)
    call('play',0,mode==='paint'?[0,21,400]:'zzz')
    assert.ok(call('state',1).shared)
    const next=call('play',1,state.card[0])
    assert.deepEqual(next.points,[1,1,0])
    assert.equal(next.turn,1)
    pass(120000)
    assert.equal(call('state').phase,'end')
  }
})
test('Cướp điểm giới hạn 5 giây, không cho chủ lượt cướp',()=>{
  const {call,pass,raw}=setup('steal')
  const steal=call('play',0,'????')
  assert.equal(steal.left,5)
  call('play',0,raw().list[0][0],{},400)
  assert.deepEqual(call('play',1,raw().list[0][0]).points,[0,1])
  call('play',1,'???')
  pass(5000)
  assert.equal(call('state').round,3)
})

test('Bom 8 người: từ chối ghế thứ 9, loại đúng người và bỏ qua ghế hết tim',()=>{
  const {call,pass,raw}=setup('bomb',8)
  call('join',8,null,{},400)
  let now=10000
  for(let k=0;k<17;k++){
    const {until}=raw()
    pass(until-now);now=until
    call('state')
  }
  const {turn,points,prompt}=call('state')
  assert.equal(points[0],0)
  assert.equal(turn,1)
  const {words}=require('../../../frontend/src/games/words/rules.mjs').dictionary(require('fs').readFileSync(require.resolve('../../../frontend/src/games/words/words.txt'),'utf8'))
  const options=[...words].filter(s=>s.split(' ').includes(prompt))
  for(let i=1;i<=7;i++)call('play',i,options[i])
  assert.equal(call('state').turn,1)
  call('play',0,options[0],{},400)
})
test('Phục thù đồng thời không nhân đôi chiến thắng hoặc giữ phiếu của ván trước',()=>{
  const {call,pass}=setup('bomb',3)
  pass(450000)
  const {version,match}=call('state')
  for(const i of [2,1,1,0])call('rematch',i,null,{version,match})
  const game=call('state')
  assert.equal(game.match,2)
  assert.deepEqual(game.points,[3,3,3])
  assert.equal(game.ready,undefined)
  assert.equal(call('rank').rows[0].wins,1)
  call('rematch',2,null,{version,match},409)
})

test('bỏ trận: thua người ở lại, trận ba người thì hai người kia không thắng không thua',()=>{
  for(const [count,winners] of [[2,[0]],[3,[]]]){
    const {call,pass}=setup('bomb',count)
    pass(6000)
    call('leave',count-1)
    assert.deepEqual(call('state').winners,winners)
  }
  const {call}=setup('bomb') // Vừa vào đã ra thì không ai mất gì.
  call('leave',1)
  assert.deepEqual(call('state').winners,[])
})
test('hết trận có người rời thì báo cho người ở lại và không phục thù được',()=>{
  const {call,pass}=setup('pvp')
  pass(150000)
  assert.equal(call('state').phase,'end')
  call('leave',1);call('leave',1)
  assert.equal(call('state').note.match(/đã rời phòng/g).length,1)
  call('rematch',0,null,{},400)
})
test('Gián điệp và Tâm đầu ý hợp tự chạy tiếp khi có người vắng',()=>{
  const spy=setup('spy',3)
  spy.call('play',0,'thứ gì đó')
  spy.pass(90000)
  assert.deepEqual(spy.call('state').clues,['thứ gì đó','(bỏ lượt)'])
  spy.pass(90000)
  assert.equal(spy.call('state').phase,'vote')
  const target=spy.raw().spy
  for(const i of [0,1,2])if(i!==target)spy.call('play',i,String(target))
  spy.pass(90000)
  assert.equal(spy.call('state').winners.length,2)

  const pair=setup('pair')
  pair.call('play',0,'phở')
  pair.pass(90000)
  assert.deepEqual(pair.call('state').history[0].slice(1),['phở','(bỏ trống)',false])
  pair.pass(90000)
  assert.equal(pair.call('state').points[0],0) // Hai người cùng bỏ trống không tính là ăn ý.
  pair.pass(900000)
  assert.equal(pair.call('state').phase,'end')
})
test('phục thù giữ phòng công khai và số chỗ',()=>{
  const {call,pass,raw}=setup('pvp')
  pass(150000);call('state')
  call('rematch',0);call('rematch',1)
  assert.equal(raw().capacity,2)
  assert.equal(raw().public,false)
  assert.equal(raw().match,2)
})

test('Vẽ hình 12 người, đồng bộ màu và xóa, mỗi người vẽ đúng một lượt',()=>{
  const {call,raw}=setup('paint',12)
  assert.equal(new Set(raw().list.map(([word])=>word)).size,12)
  for(let i=0;i<12;i++){
    const other=(i+1)%12
    const {turn,card}=call('state',i)
    assert.equal(turn,i)
    assert.equal(call('state',other).card,undefined)
    call('play',i,[65050,25],{},400)
    const line=[65032,20,44,65049,73]
    call('play',i,line)
    assert.deepEqual(call('state',other).shared,line)
    call('play',i,[])
    assert.equal(call('state',other).shared,null)
    call('play',i,line)
    call('play',other,card[0])
  }
  assert.equal(raw().phase,'end')
  assert.deepEqual(raw().points,Array(12).fill(2))
})
