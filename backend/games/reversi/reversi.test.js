const test = require('node:test')
const assert = require('node:assert/strict')
const {DatabaseSync} = require('node:sqlite')
const { emptyGame, place, legal, computerMove } = require('../../../frontend/src/games/reversi/rules.mjs')

function setup() {
  const clock = {now:1e12}
  const api = require('./reversi')(new DatabaseSync(':memory:'),()=>clock.now)
  const call = (action,body,guest='a',member=null) => api(action,body,member,(data,status=200)=>Array.isArray(data) ? data : {...data,status},guest)
  const open = () => {
    const a = call('create',{name:'A'},'a')
    return {a,b:call('join',{code:a.code,name:'B'},'b')}
  }
  const move = (seat,index) => call('move',{...seat,index,version:call('state',seat).version})
  const table = (mode='room') => call('ranking',{mode}).map(r=>[r.name,r.wins,r.losses,r.draws,r.points])
  return {clock,call,open,move,table}
}
// Đánh hết ván bằng nước hợp lệ đầu tiên của mỗi bên.
function finishRoom({call,move},a,b) {
  let state = call('state',a)
  while (!state.game.done) state = move(call('state',a).mark===state.game.turn ? a : b,legal(state.game)[0])
  return state
}

test('phòng chỉ có hai ghế, đúng lượt, đúng phiên bản, đúng luật',()=>{
  const {call,open,move} = setup()
  const {a,b} = open()
  assert.deepEqual([a.mark,b.mark],['B','W'])
  assert.equal(call('join',{code:a.code,name:'C'},'c').status,409)
  assert.equal(call('state',{code:a.code,token:'other'}).status,403)
  assert.equal(call('move',{...b,index:19}).status,409)
  assert.equal(call('move',{...a,index:19}).status,409) // Phiên bản cũ, trước khi B vào.
  assert.equal(move(a,0).status,409)
  const next = move(a,19)
  assert.deepEqual([next.game.turn,next.game.flips],['W',[27]])
  assert.equal(move(a,18).status,409)
  assert.equal(call('nope',a).status,400)
})

test('ván phòng lưu một lần cho cả hai, chơi lại thì đổi màu, tự chơi thì không tính',()=>{
  const s = setup(), {call,open,table} = s, {a,b} = open()
  assert.equal(call('again',a).status,409)
  const {winner} = finishRoom(s,a,b).game
  const first = table()
  assert.equal(first.length,2)
  assert.equal(first.find(r=>r[0]==='A')[1],winner==='B' ? 1 : 0)
  call('again',a)
  const fresh = call('again',b)
  assert.deepEqual([fresh.mark,fresh.game.done],['B',false])
  assert.deepEqual(fresh.names,['B','A'])
  finishRoom(s,a,b)
  // Cùng các nước đi, đổi màu: mỗi người thắng một ván.
  assert.deepEqual(table().map(r=>[r[1],r[2]]),winner ? [[1,1],[1,1]] : [[0,0],[0,0]])
  const self = call('create',{name:'A'},'a')
  assert.equal(call('join',{code:self.code,name:'A'},'a').ranked,false)
})

test('chủ phòng đổi cỡ bàn lúc chờ, cả hai chơi và chơi lại đúng cỡ đó, xếp hạng riêng',()=>{
  const s = setup(), {call,table} = s, a = call('create',{name:'A'},'a')
  assert.equal(call('board',{...a,size:6}).game.cells.length,36)
  assert.equal(call('board',{...a,size:7}).game.cells.length,64)
  call('board',{...a,size:6})
  const b = call('join',{code:a.code,name:'B'},'b')
  assert.equal(b.game.cells.length,36)
  assert.equal(call('board',{...a,size:10}).status,409)
  finishRoom(s,a,b)
  assert.deepEqual([table('room').length,table('all').length,table('room-6').length,table('all-6').length,table('room-10').length],[0,0,2,2,0])
  for (const mode of ['room-7','room-8x','nope']) assert.equal(call('ranking',{mode}).status,400)
  call('again',a)
  assert.equal(call('again',b).game.cells.length,36)
  const quick = call('quick',{name:'C'},'c')
  assert.equal(call('board',{...quick,size:6}).status,409)
})

test('đấu máy bàn 6 × 6 và 10 × 10 lưu đúng cỡ, khai sai cỡ thì bị từ chối',()=>{
  const {call} = setup()
  for (const size of [6,10]) {
    const {moves} = play('hard','B',size), body = {name:'A',mode:'hard',side:'B',seed,moves}
    assert.equal(call('finish',body).status,400)
    for (let i=0;i<2;i++) assert.equal(call('finish',{...body,size}).saved,true)
    assert.equal(call('ranking',{mode:'hard-'+size})[0].games,1)
  }
  assert.deepEqual(call('ranking',{mode:'hard'}),[])
})

test('tìm trận ghép người lạ, bỏ qua phòng riêng và không tự ghép',()=>{
  const {call,clock} = setup()
  call('create',{name:'Kín',open:true},'x')
  const a = call('quick',{name:'A'},'a')
  assert.equal(call('quick',{name:'A'},'a').names.length,1)
  assert.equal(call('quick',{name:'B'},'b').code,a.code)
  clock.now += 25000
  assert.equal(call('quick',{name:'C'},'c').names.length,1)
})

test('bỏ ván hoặc để đối thủ chờ quá lâu thì thua',()=>{
  const {call,open,move,table,clock} = setup()
  let {a,b} = open()
  move(a,19)
  call('leave',a)
  assert.equal(call('state',b).forfeit,false)
  assert.deepEqual(table(),[])
  ;({a,b} = open())
  move(a,19); move(b,18)
  call('leave',a)
  assert.deepEqual([call('state',b).left,call('state',b).forfeit],['B',true])
  assert.deepEqual(table(),[['B',1,0,0,3],['A',0,1,0,0]])
  call('leave',b)
  assert.equal(call('state',b).status,404)
  ;({a,b} = open())
  move(a,19); move(b,18)
  clock.now += 119000
  assert.equal(call('claim',b).status,409)
  clock.now += 1000
  assert.equal(call('claim',a).status,409)
  assert.equal(call('claim',b).left,'B')
  assert.deepEqual(table(),[['B',2,0,0,6],['A',0,2,0,0]])
})

const seed = 'ab'.repeat(16)
const play = (mode,side,size=8) => {
  let game = emptyGame(size)
  const moves = []
  while (!game.done) {
    const move = mode!=='local' && game.turn!==side ? computerMove(game,mode,seed) : legal(game)[0]
    moves.push(move)
    game = place(game,move)
  }
  return {moves,winner:game.winner}
}

for (const mode of ['easy','medium','hard']) for (const side of ['B','W'])
  test(`đấu máy ${mode}, cầm quân ${side}: ván thật được lưu, ván sửa bị từ chối`,()=>{
    const {call} = setup()
    const {moves,winner} = play(mode,side)
    const body = {name:'A',mode,side,seed,moves}
    assert.equal(call('finish',{...body,moves:moves.slice(0,-1)}).status,400)
    assert.equal(call('finish',{...body,side:'X'}).status,400)
    assert.equal(call('finish',{...body,side:side==='B' ? 'W' : 'B'}).status,400)
    for (let i=0;i<2;i++) assert.equal(call('finish',body).saved,true)
    const [row] = call('ranking',{mode})
    assert.deepEqual([row.games,row.wins,row.losses],[1,+(winner===side),+(!!winner && winner!==side)])
  })

test('cùng máy lưu cả hai người và phân biệt màu quân',()=>{
  const {call,table} = setup()
  const {moves,winner} = play('local','W')
  assert.equal(call('finish',{name:'A',mode:'local',side:'W',seed,moves}).status,400)
  assert.equal(call('finish',{name:'A',mode:'local',side:'W',seed,opponent:'Minh',moves}).saved,true)
  const names = table('local').filter(r=>r[1]).map(r=>r[0])
  assert.deepEqual(names,!winner ? [] : [winner==='W' ? 'A' : 'Minh'])
})
