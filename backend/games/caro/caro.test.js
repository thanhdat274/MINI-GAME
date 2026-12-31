const test = require('node:test')
const assert = require('node:assert/strict')
const { emptyGame, place, computerMove, hint, losingMove } = require('../../../frontend/src/games/caro/rules.mjs')
const {DatabaseSync} = require('node:sqlite')
const db = new DatabaseSync(':memory:')
const caro = require('./caro')(db)

test('five across, down and on both diagonals, no wrapping or occupied cells',()=>{
  for (const step of [1,15,14,16]) {
    let game = emptyGame()
    for (let n=0;n<5;n++) {
      game = place(game,7+step*n)
      if(n<4) game = place(game,210+n)
    }
    assert.equal(game.line.length,5)
    assert.equal(place(game,0),null)
  }
  let game = emptyGame()
  for (const i of [13,30,14,31,15,32,16,33,17]) game=place(game,i)
  assert.equal(game.done,false)
  assert.equal(place(game,17),null)
  assert.equal(place(game,-1),null)
})

test('computer blocks a forced win and takes a winning move',()=>{
  let game = emptyGame()
  for(const i of [0,30,1,32,2,34,3]) game=place(game,i)
  assert.equal(computerMove(game),4)
  game = emptyGame()
  for(const i of [0,30,1,31,2,32,3,33,100]) game=place(game,i)
  assert.equal(computerMove(game),34)
})

test('hard computer beats medium, finds forced wins and repeats its moves for a seed',()=>{
  const swap = g=>({...g,turn:'O',cells:g.cells.map(c=>c==='X'?'O':c==='O'?'X':'')})
  let wins = 0
  for (let n=0;n<6;n++) {
    const seed = String(n+1).repeat(32)
    let game = emptyGame()
    while (!game.done) game = place(game,game.turn==='O' ? computerMove(game,'hard',seed) : computerMove(swap(game),'medium',seed))
    if (game.line.length && game.cells[game.last]==='O') wins++
  }
  assert.ok(wins>=5,'hard won '+wins+'/6 going second')

  // O: ba quân ngang bị chặn một đầu và ba quân dọc bị chặn một đầu, giao nhau ở ô 109.
  let game = emptyGame()
  for (const i of [105,106,64,107,0,108,14,79,210,94,224,124,49]) game = place(game,i)
  const first = computerMove(game,'hard','a'.repeat(32))
  assert.equal(computerMove(game,'hard','a'.repeat(32)),first)
  let turns = 0
  while (!game.done && turns++<12) game = place(game,computerMove(game.turn==='O' ? game : swap(game),'hard','a'.repeat(32)))
  assert.equal(game.cells[game.last],'O')
  assert.ok(game.line.length)
})

test('only two seats, authenticated turns, no stale or duplicate moves',()=>{
  const call = (action,body) => caro(action,body,null,(data,status=200)=>({...data,status}))
  const x = call('create',{name:'An'})
  const o = call('join',{code:x.code,name:'Bình'})
  assert.equal(call('join',{code:x.code,name:'Chi'}).status,409)
  assert.equal(call('state',{code:x.code,token:'other'}).status,403)
  assert.equal(call('move',{...o,index:10}).status,409)
  assert.equal(call('move',{...x,index:10}).status,409)
  const next=call('move',{...x,version:o.version,index:10})
  assert.equal(next.game.cells[10],'X')
  assert.equal(call('move',{...o,version:next.version,index:10}).status,409)
  call('leave',x)
  assert.equal(call('state',o).left,'X')
  assert.equal(call('move',{...o,version:call('state',o).version,index:11}).status,409)
  call('leave',o)
  assert.equal(call('state',o).status,404)
})

test('room saves both seats once, separates rematches and ignores self play',()=>{
  const api=require('./caro')(new DatabaseSync(':memory:'))
  const call=(action,body,guest)=>api(action,body,null,(data,status=200)=>{assert.equal(status,200);return data},guest)
  const x=call('create',{name:'A'},'a')
  const o=call('join',{code:x.code,name:'B'},'b')
  let version=o.version
  function win() {
    const first=call('state',x).mark==='X'?[x,o]:[o,x]
    for (const index of [0,15,1,16,2,17,3,18,4]) {
      const seat=first[index<15?0:1]
      version=call('move',{...seat,index,version}).version
    }
    call('state',x)
    call('state',o)
  }
  win()
  const rank=()=>call('ranking',{mode:'room'},'a')
  assert.deepEqual(rank().map(r=>[r.wins,r.losses,r.draws,r.mine]),[[1,0,0,1],[0,1,0,0]])
  call('again',x)
  version=call('again',o).version
  win()
  assert.deepEqual(rank().map(r=>[r.games,r.wins,r.losses]),[[2,1,1],[2,1,1]])
  assert.deepEqual(call('ranking',{mode:'local'},'a'),[])
  const self=call('create',{name:'A'},'a')
  assert.equal(call('join',{code:self.code,name:'A'},'a').ranked,false)
})

test('same device draw, duplicate submission, incomplete match and CPU replay',()=>{
  const api=require('./caro')(new DatabaseSync(':memory:'))
  const call=(action,body)=>api(action,body,'An',(data,status=200)=>({data,status}))
  const groups=[[],[]]
  for(let i=0;i<225;i++) groups[(Math.floor(i/15)+Math.floor(i%15/2))%2].push(i)
  const moves=Array.from({length:225},(_,i)=>groups[i%2].shift())
  const round={seed:'a'.repeat(32),mode:'local',opponent:'Minh',moves}
  assert.equal(call('finish',{...round,moves:moves.slice(0,20)}).status,400)
  for(let i=0;i<2;i++) assert.equal(call('finish',round).status,200)
  const stats=call('ranking',{mode:'all'}).data
  assert.deepEqual(stats.map(r=>[r.games,r.draws,r.points,r.position]),[[1,1,1,1],[1,1,1,1]])
  for(const mode of ['easy','medium','hard']){
    const seed=mode[0].charCodeAt(0).toString(16).repeat(16)
    let game=emptyGame()
    const moves=[]
    while(!game.done){
      const n=game.turn==='X'?game.cells.indexOf(''):computerMove(game,mode,seed)
      moves.push(n)
      game=place(game,n)
    }
    assert.equal(call('finish',{mode,seed,moves}).status,200)
    assert.equal(call('ranking',{mode}).data[0].games,1)
  }
  assert.equal(call('ranking',{mode:'all'}).data.find(r=>r.mine).games,4)
})

test('ranking includes personal results outside the top ten',()=>{
  const api=require('./caro')(new DatabaseSync(':memory:'))
  for(let i=0;i<11;i++){
    const result=api('finish',{mode:'local',moves:[0,15,1,16,2,17,3,18,4],opponent:'O',seed:'f'.repeat(32)},'player'+i,data=>data)
    assert.equal(result.saved,true)
  }
  const result=api('finish',{mode:'local',moves:[0,15,1,16,2,17,3,18,6,19],opponent:'O',seed:'b'.repeat(32)},'last',data=>data)
  assert.equal(result.saved,true)
  const rows=api('ranking',{mode:'all'},'last',data=>data)
  assert.equal(rows.find(r=>r.mine).position,13)
  assert.equal(rows.filter(r=>r.position>10).length,1)
})

test('luật chặn hai đầu: 5 quân bị chặn hai đầu chưa thắng, 6 quân hoặc hở một đầu thì thắng',()=>{
  const build = (block,o) => {
    const game = emptyGame(block)
    for (const i of [61,62,63,64]) game.cells[i]='X'
    for (const i of o) game.cells[i]='O'
    return game
  }
  assert.equal(place(build(false,[60,66]),65).done,true)
  assert.equal(place(build(true,[66]),65).done,true)
  assert.equal(place(build(true,[61-1,66]),65).done,false)
  const flip = game => ({...game,turn:'O',cells:game.cells.map(c=>c==='X'?'O':c==='O'?'X':'')})
  assert.equal(computerMove(flip(build(false,[60,66])),'hard','a'.repeat(32)),65)
  assert.notEqual(computerMove(flip(build(true,[60,66])),'hard','a'.repeat(32)),65)
})
test('gợi ý thắng ngay khi có thể và chỉ ra nước thua',()=>{
  const history=[emptyGame()]
  // O bỏ mặc ba quân hở hai đầu của X.
  for (const i of [112,0,113,14,114,210,111,224,110]) history.push(place(history.at(-1),i))
  assert.equal(history.at(-1).done,true)
  assert.ok([110,115].includes(hint(history[8])))
  const found=losingMove(history)
  assert.equal(found.at,6)
  assert.ok(found.better>=0)
})

test('bỏ ván giữa chừng hoặc để đối thủ đợi quá lâu thì thua, ván sau đổi người đi trước',()=>{
  let now=1e12
  const api=require('./caro')(new DatabaseSync(':memory:'),()=>now)
  const call=(action,body,guest)=>api(action,body,null,(data,status=200)=>({...data,status,rows:Array.isArray(data)?data:null}),guest)
  const open=()=>{
    const x=call('create',{name:'A'},'a'),o=call('join',{code:x.code,name:'B'},'b')
    return {x,o,move:(seat,index)=>call('move',{...seat,index,version:call('state',seat).version})}
  }
  const table=()=>call('ranking',{mode:'room'},'a').rows.map(r=>[r.name,r.wins,r.losses])

  let {x,o,move}=open()
  move(x,0)
  call('leave',x) // Mới một nước: bỏ ván không tính điểm.
  assert.equal(call('state',o).forfeit,false)
  assert.deepEqual(table(),[])

  ;({x,o,move}=open())
  move(x,0);move(o,1)
  call('leave',x)
  assert.equal(call('state',o).forfeit,true)
  assert.deepEqual(table(),[['B',1,0],['A',0,1]])
  assert.equal(call('again',o).status,409)

  ;({x,o,move}=open())
  move(x,0);move(o,1);move(x,2)
  now+=119000
  assert.equal(call('claim',x).status,409)
  now+=1000
  assert.equal(call('claim',o).status,409) // Chính người đang tới lượt không nhận thắng được.
  assert.equal(call('claim',x).left,'O')
  assert.deepEqual(table(),[['A',1,1],['B',1,1]])
})

test('Renju: X có nước cấm và phải đúng 5 quân, O không bị cấm', () => {
  const at = (x, y) => y * 15 + x
  const board = (xs, os = [], turn = 'X') => {
    const game = emptyGame(false, { renju: true })
    for (const [x, y] of xs) game.cells[at(x, y)] = 'X'
    for (const [x, y] of os) game.cells[at(x, y)] = 'O'
    return { ...game, turn }
  }
  const cross3 = [[5, 7], [6, 7], [7, 5], [7, 6]]
  assert.equal(place(board(cross3), at(7, 7)), null, 'hai ba thoáng')
  assert.ok(place(board(cross3, [[4, 7]]), at(7, 7)), 'một ba bị chặn thì được')
  assert.ok(place(board([], cross3, 'O'), at(7, 7)), 'O không bị cấm')
  const cross4 = [[4, 7], [5, 7], [6, 7], [7, 4], [7, 5], [7, 6]]
  assert.equal(place(board(cross4), at(7, 7)), null, 'hai bốn')
  assert.equal(place(board([[3, 7], [5, 7], [6, 7], [9, 7]]), at(7, 7)), null, 'hai bốn trên một hàng')
  assert.ok(place(board([...cross3, [4, 7]]), at(7, 7)), 'bốn và ba thì được')
  const six = [[2, 7], [3, 7], [4, 7], [6, 7], [7, 7]]
  assert.equal(place(board(six), at(5, 7)), null, 'sáu quân')
  assert.equal(place(board([], six, 'O'), at(5, 7)).line.length, 6)
  const five = place(board([...cross3, [3, 7], [4, 7]]), at(7, 7))
  assert.deepEqual([five.done, five.line.length], [true, 5], 'đủ 5 quân thì hơn nước cấm')
  assert.ok(!place(emptyGame(), at(7, 7)).renju)
})

test('Renju: máy và gợi ý luôn đi nước hợp lệ', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    let game = emptyGame(false, { renju: true })
    while (!game.done && game.cells.filter(Boolean).length < 50) {
      const next = place(game, game.turn === 'X' ? hint(game) : computerMove(game, level, 'abcdef0123456789'))
      assert.ok(next)
      game = next
    }
  }
})
