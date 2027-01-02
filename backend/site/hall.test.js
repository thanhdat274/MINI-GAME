const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')

const now = Date.UTC(2026,0,7,5) // Thứ Tư
const lastWeek = now-7*86400000

function fixture() {
  const db = new DatabaseSync(':memory:')
  for (const game of ['memory','caro','ship','chain','chess','ludo','mandarin','archery','snake']) require(`../games/${game}/${game}`)(db)
  db.exec('CREATE TABLE IF NOT EXISTS chess_ratings(player TEXT PRIMARY KEY,name TEXT,rating INTEGER,wins INTEGER,losses INTEGER,draws INTEGER)')
  for (const path of ['games/sudoku/sudoku','games/wordshow/wordshow','site/daily','site/results']) require('../'+path)(db)
  const hall = require('./hall')(db,()=>now)
  let n = 0
  const add = (table,row) => {
    const full = {game:'g'+n++,finished:now,...row}
    full.name ??= full.player.split(':')[1]
    db.prepare(`INSERT INTO ${table}(${Object.keys(full)}) VALUES(${Object.keys(full).map(()=>'?')})`).run(...Object.values(full))
  }
  const get = (path,member='An') => {
    let reply
    hall(path,member,(data,status=200)=>{reply = {data,status}},'g')
    return reply
  }
  const board = (key,period='all',member) => get('points/'+period,member).data.boards.find(b=>b.board===key)
  return {db,add,get,board}
}

test('points ignore same-device and campaign matches and split by week',()=>{
  const {add,board,get} = fixture()
  add('caro_scores',{player:'user:An',mode:'room',outcome:1})
  add('caro_scores',{player:'user:An',mode:'local',outcome:1})
  add('caro_scores',{player:'user:Binh',mode:'easy',outcome:1,finished:lastWeek})
  add('caro_scores',{player:'user:Binh',mode:'easy',outcome:0,finished:lastWeek})
  add('caro_scores',{player:'user:Chi',mode:'room',outcome:-1})
  assert.deepEqual(board('caro').rows.map(r=>[r.name,r.value,r.position,r.mine]),[['Binh',4,1,0],['An',3,2,1]])
  assert.deepEqual(board('caro','week').rows.map(r=>r.name),['An'])
  assert.equal(get('points/week').data.resetAt,Date.UTC(2026,0,11,17))
  const ship = {player:'user:An',won:1,points:0,shots:20,hits:10,combo:4}
  add('ship_scores',{...ship,mode:'campaign'})
  assert.equal(board('ship').rows.length,0)
  assert.equal(get('levels/ship').data[0].value,30)
  assert.equal(get('records').data.ship.combo.length,0)
})

test('ties share a position, the viewer is added below the top ten and the newest name is shown',()=>{
  const {add,board} = fixture()
  for (let i=0;i<12;i++) add('ludo_scores',{player:'user:P'+i,mode:'room',won:1,points:3,kicks:0,kicked:0,sixes:0,homes:4})
  add('ludo_scores',{player:'guest:g',name:'Cũ',mode:'bot',won:1,points:1,kicks:0,kicked:0,sixes:0,homes:4,finished:lastWeek})
  add('ludo_scores',{player:'guest:g',name:'Mới',mode:'bot',won:0,points:0,kicks:0,kicked:0,sixes:0,homes:0})
  const rows = board('ludo','all',null).rows
  assert.equal(rows.length,11)
  assert.ok(rows.slice(0,10).every(r=>r.position===1))
  assert.deepEqual([rows[10].name,rows[10].position,rows[10].mine,rows[10].guest],['Mới',13,1,1])
})

test('chess shows Elo overall and points within the week',()=>{
  const {db,add,board} = fixture()
  db.prepare('INSERT INTO chess_ratings VALUES(?,?,?,?,?,?)').run('user:An','An',1240,2,0,0)
  add('chess_scores',{player:'user:An',outcome:1})
  assert.deepEqual([board('chess').unit,board('chess').rows[0].value],['Elo',1240])
  assert.deepEqual([board('chess','week').unit,board('chess','week').rows[0].value],['điểm',3])
})

test('records keep the best try of each player and the longest winning streak',()=>{
  const {add,get} = fixture()
  for (const [turns,seconds] of [[6,30],[5,40],[5,20]]) add('memory_results',{player:'user:An',size:4,turns,seconds})
  add('memory_results',{player:'user:Binh',size:4,turns:5,seconds:25})
  ;[1,1,-1,1,1,1,0,1].forEach((outcome,i)=>add('caro_scores',{player:'user:An',mode:'room',outcome,finished:now+i}))
  add('caro_scores',{player:'user:Binh',mode:'room',outcome:1})
  const {data} = get('records')
  assert.deepEqual(data.memory[4].map(r=>[r.name,r.value,r.detail]),[['An',5,20],['Binh',5,25]])
  assert.deepEqual(data.streak.caro.map(r=>[r.name,r.value]),[['An',3]])
  assert.equal(get('levels/memory').data[0].value,24)
})

test('unknown boards are refused',()=>{
  const {get} = fixture()
  for (const path of ['points/year','levels/none','levels','records/x','','nope']) assert.equal(get(path).status,404)
})

test('level thresholds',()=>{
  const {levelOf} = require('../../frontend/src/hall/levels.mjs')
  assert.deepEqual([0,49,50,149,150].map(xp=>levelOf(xp).level),[1,1,2,2,3])
  assert.deepEqual(levelOf(70),{level:2,done:20,need:100})
})

test('Điểm Lật ảnh, Đoán từ và Sudoku theo tuần và toàn thời gian', () => {
  const { db, board, add, get } = fixture()
  add('memory_results', {player:'user:An', size:6, turns:8, seconds:19})
  assert.equal(board('memory').rows[0].value, 6)
  db.prepare("INSERT INTO daily_runs VALUES(1,'guess-mam','user:An','An','{}',8,15,?,?)").run(now-15000,now)
  db.prepare("INSERT INTO wordwins VALUES('a','user:An','An','show')").run()
  db.prepare("INSERT INTO wordtime VALUES('a',?)").run(lastWeek)
  assert.equal(board('guess','week').rows[0].value, 8)
  assert.equal(board('guess').rows[0].value, 9)
  const sudoku = require('../games/sudoku/sudoku')(db,()=>now)
  function call(action, body, name='An') {
    let reply
    sudoku(action, body, name, (data,status=200)=>{reply={...data,status}})
    return reply
  }
  const {game,puzzle} = call('start',{difficulty:'hard'})
  assert.equal(board('sudoku').rows.length, 0)
  const answer = require('../../frontend/src/games/sudoku/engine.js').solveBoard(puzzle).join('')
  assert.equal(call('finish',{game,board:'1'.repeat(81)}).status,400)
  assert.equal(call('finish',{game,board:answer},'Binh').status,400)
  for (let i=0;i<2;i++) assert.equal(call('finish',{game,board:answer}).points,3)
  assert.equal(board('sudoku','week').rows[0].value,3)
  assert.ok(get('levels/sudoku').data[0].value>0)
})

test('Rắn săn mồi hiện trên bảng điểm, cấp độ và chuỗi thắng của sảnh chung', () => {
  const { db, board, get } = fixture()
  db.prepare("INSERT INTO snake_scores VALUES('s1','user:An','An','endless','medium',420,45,3,1,?)").run(now)
  db.prepare("INSERT INTO snake_scores VALUES('s2','user:An','An','royale','online',680,72,5,1,?)").run(now + 1000)
  assert.equal(board('snake', 'week').rows[0].value, 1100)
  assert.equal(get('levels/snake').data[0].value, 60)
  assert.deepEqual(get('records').data.streak.snake.map(r => [r.name, r.value]), [['An', 2]])
})

test('Bắn gà vũ trụ có điểm, cấp độ và kỷ lục theo độ khó',()=>{
  const db = new DatabaseSync(':memory:')
  for (const path of ['games/memory/memory','games/caro/caro','games/ship/ship','games/chain/chain','games/chess/chess','games/ludo/ludo','games/mandarin/mandarin','games/chicken/chicken','games/sudoku/sudoku','games/wordshow/wordshow','site/daily','site/results']) require('../'+path)(db)
  const add = db.prepare('INSERT INTO chicken_scores VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  add.run('1','user:An','An','campaign','easy',0,900,20,300,1,now)
  add.run('2','user:An','An','campaign','easy',0,1200,9,90,-1,now)
  add.run('2','user:Bo','Bo','endless','easy',1,1200,12,90,1,now)
  const hall = require('./hall')(db,()=>now), get = path=>{ let reply; hall(path,'An',data=>{reply=data},'g'); return reply }
  assert.deepEqual(get('points/all').boards.find(b=>b.board==='chicken').rows.map(r=>[r.name,r.value]),[['Bo',3],['An',3]])
  assert.equal(get('levels/chicken').find(r=>r.name==='An').value,40)
  assert.deepEqual(get('records').chicken.easy.map(r=>[r.name,r.value,r.detail]),[['Bo',1200,-12],['An',1200,-9]])
  assert.deepEqual(get('records').chicken.hard,[])
})

test('Kỷ lục Bắn cung xếp theo điểm rồi tới số mũi trúng vòng X', () => {
  const { db, get } = fixture()
  for (const [name, range, score, inners] of [['An','r70',120,3],['Binh','r70',120,5],['Chi','r70',131,0],['An','r18',99,1]])
    db.prepare('INSERT INTO archery_records VALUES(?,?,?,?,?,?)').run('user:'+name,range,name,score,inners,now)
  const { archery } = get('records').data
  assert.deepEqual(archery.r70.map(r => [r.name,r.value,Math.abs(r.detail),r.position,r.mine]), [['Chi',131,0,1,0],['Binh',120,5,2,0],['An',120,3,3,1]])
  assert.equal(archery.r18.length, 1)
  assert.equal(archery.move.length, 0)
})

test('Dò mìn, 2048 và Nối hình có bảng điểm chung từ ván trên máy',()=>{
  const {db,board,get} = fixture()
  const add = db.prepare('INSERT INTO game_results VALUES(?,?,?,?,?,0,?)')
  add.run('mines','a','user:An','An',1,now)
  add.run('mines','b','user:An','An',-1,now)
  add.run('stars','c','user:Binh','Binh',1,lastWeek)
  add.run('link','d','user:An','An',0,now)
  assert.deepEqual(board('mines').rows.map(r=>[r.name,r.value,r.wins,r.losses]),[['An',3,1,1]])
  assert.equal(board('stars').rows[0].value,3)
  assert.equal(board('stars','week').rows.length,0)
  assert.equal(board('link').rows[0].value,1)
  assert.equal(get('levels/mines').status,200)
})

test('Cờ tỷ phú online có điểm, cấp độ và chuỗi thắng',()=>{
  const {db,board,get} = fixture()
  const add = db.prepare("INSERT INTO game_results VALUES('typhu',?,?,?,?,1,?)")
  add.run('a','user:An','An',1,now)
  add.run('a','user:Bo','Bo',-1,now)
  add.run('b','user:An','An',1,now+1)
  assert.deepEqual(board('typhu').rows.map(r=>[r.name,r.value,r.wins]),[['An',6,2]])
  assert.equal(get('levels/typhu').data.length,2)
  assert.equal(get('records').data.streak.typhu[0].value,2)
  assert.equal(get('season').data.rows[0].rp,50)
})
test('Mùa giải dùng điểm hạng riêng khi có',()=>{
  const {db,get} = fixture()
  const add = db.prepare("INSERT INTO game_results VALUES('typhu',?,?,?,?,1,?)")
  add.run('a','user:An','An',1,now)
  add.run('a','user:Bo','Bo',-1,now)
  add.run('cu','user:Bo','Bo',1,now)
  db.prepare("INSERT INTO game_ranks VALUES('typhu','a','user:An',0),('typhu','a','user:Bo',13)").run()
  assert.deepEqual(get('season').data.rows.map(r=>[r.name,r.rp,r.wins]),[['Bo',38,1],['An',0,1]])
  // Sảnh và trang chủ dùng chung công thức này.
  assert.deepEqual(db.prepare(`SELECT player,sum(${require('./plays').rpExpr}) rp FROM plays GROUP BY player ORDER BY player`).all().map(r=>r.rp),[0,38])
})

test('Bida 8 bóng và Thám tử phá án 3D hiện trên bảng điểm, cấp độ và chuỗi thắng của sảnh chung',()=>{
  const {db,board,get} = fixture()
  const add = db.prepare("INSERT INTO game_results VALUES(?,?,?,?,?,1,?)")
  for (const src of ['bida','detective']) {
    add.run(src,'g1','user:An','An',1,now)
    add.run(src,'g1','user:Bo','Bo',-1,now)
    add.run(src,'g2','user:An','An',1,now+1)
    assert.deepEqual(board(src).rows.map(r=>[r.name,r.value,r.wins]),[['An',6,2]])
    assert.equal(get('levels/'+src).data.length,2)
    assert.deepEqual(get('records').data.streak[src].map(r=>[r.name,r.value]),[['An',2]])
  }
})
