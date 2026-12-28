const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const createShips = require('./ship')
const { cellsOf, defaults, emotes, fleets, randomFleet } = require('../../../frontend/src/games/ship/rules.mjs')
const { stageRules, stages } = require('../../../frontend/src/games/ship/campaign.mjs')
const { rewind } = require('../../../frontend/src/games/ship/replay.mjs')
const { dayOf, missionsOf, streakOf, streakStars } = require('../../../frontend/src/games/ship/progress.mjs')

const rows = [0,20,40,60,80].map(at=>({at,down:false}))
const shipCells = rows.flatMap((ship,i)=>cellsOf(ship,fleets[10][i],10))

function setup() {
  const db = new DatabaseSync(':memory:')
  const time = {now:1e12}
  const api = createShips(db,()=>time.now)
  const call = (action,body={},who='a',member=null) =>
    api(action,{type:member ? 'user' : 'guest',name:who,rules:defaults,...body},member,(data,status=200)=>({...data,status}),who)
  const rank = (mode,who) => api('ranking',{mode},null,data=>data,who)
  return {db,time,call,rank}
}
// Starts a match; `first` is the seat whose turn it is.
function battle(t,rules=defaults,b='b') {
  const seats = [t.call('create',{rules})]
  seats.push(t.call('join',{code:seats[0].code},b))
  t.time.now += 8000
  assert.equal(t.call('state',seats[0]).phase,'placing')
  t.call('ready',{...seats[0],ships:rows})
  const state = t.call('ready',{...seats[1],ships:rows})
  assert.equal(state.phase,'battle')
  const first = state.mine ? 1 : 0
  return {seats,first,round:state.round,me:seats[first],foe:seats[1-first]}
}

test('enemy ships stay secret until sunk or finished',()=>{
  const t = setup(), {me,foe,round} = battle(t)
  let state = t.call('shot',{...me,round,cell:0})
  assert.deepEqual([state.foe.hits,state.foe.sunk,state.foe.ships],[[0],[],null])
  assert.ok(!JSON.stringify(state.foe).includes('down'))
  assert.ok(!('boards' in state) && !('tokens' in state) && !('players' in state))
  assert.deepEqual(t.call('state',foe).own.ships,rows)
  assert.equal(t.call('state',foe).foe.ships,null)
  for (const cell of shipCells.slice(1)) state = t.call('shot',{...me,round,cell})
  assert.deepEqual([state.phase,state.won,state.reason],['done',true,'sunk'])
  assert.deepEqual(t.call('state',foe).foe.ships,rows)
})

test('turns, repeated cells, stale rounds and both hit rules',()=>{
  const t = setup(), {me,foe,round} = battle(t)
  assert.equal(t.call('shot',{...foe,round,cell:0}).status,409)
  assert.equal(t.call('shot',{...me,round:'old',cell:0}).status,409)
  assert.equal(t.call('shot',{...me,token:'x',round,cell:0}).status,403)
  assert.equal(t.call('shot',{...me,token:null,round,cell:0}).status,403)
  assert.equal(t.call('shot',{...me,round,cell:0}).mine,true)
  for (const cell of [0,100,-1,'5',null]) assert.equal(t.call('shot',{...me,round,cell}).status,409)
  assert.equal(t.call('shot',{...me,round,cell:99}).mine,false)
  assert.equal(t.call('shot',{...me,round,cell:98}).status,409)
  const single = battle(t,{...defaults,again:false})
  assert.equal(t.call('shot',{...single.me,round:single.round,cell:0}).mine,false)
})

test('a win is scored once and a rematch separately',()=>{
  const t = setup(), {me,seats,first,round} = battle(t)
  for (const cell of shipCells) t.call('shot',{...me,round,cell})
  t.call('state',me); t.call('leave',{...me,token:'x'})
  const winner = 'ab'[first]
  assert.deepEqual(t.rank('room',winner).map(r=>[r.mine,r.games,r.wins,r.points]),[[1,1,1,3],[0,1,0,0]])
  t.call('again',seats[0])
  assert.equal(t.call('state',seats[0]).phase,'done')
  const next = t.call('again',seats[1])
  assert.equal(next.phase,'placing')
  assert.notEqual(next.round,round)
  assert.deepEqual([next.own.shots,next.ready],[[],[false,false]])
  assert.deepEqual(t.rank('bot','a'),[])
})

test('missed turns pass over and the third in a row loses',()=>{
  const t = setup(), {me,foe,round} = battle(t)
  t.time.now += 30500
  assert.equal(t.call('state',me).mine,true)
  for (let turn=0;turn<5;turn++) {
    t.time.now += turn ? 31000 : 500
    t.call('state',me)
    t.call('state',foe)
  }
  const state = t.call('state',foe)
  assert.deepEqual([state.phase,state.won,state.reason],['done',true,'timeout'])
  assert.equal(t.call('shot',{...me,round,cell:1}).status,409)
})

test('placement fills in after time and rejects bad or late fleets',()=>{
  const t = setup(), a = t.call('create'), b = t.call('join',{code:a.code},'b')
  assert.equal(t.call('ready',{...a,ships:rows}).status,409)
  t.time.now += 8000
  t.call('state',a); t.call('state',b)
  assert.equal(t.call('ready',{...a,ships:rows.slice(1)}).status,409)
  assert.equal(t.call('ready',{...a,ships:rows}).ready[0],true)
  assert.equal(t.call('ready',{...a,ships:randomFleet(defaults)}).status,409)
  t.time.now += 62000
  const state = t.call('state',b)
  assert.equal(state.phase,'battle')
  assert.equal(state.own.ships.length,5)
})

test('absence and leaving lose a battle, but only cancel before it',()=>{
  const t = setup(), rules = {...defaults,limit:0}
  let game = battle(t,rules)
  t.time.now += 20000
  assert.equal(t.call('state',game.me).away,true)
  t.time.now += 56000
  assert.deepEqual([t.call('state',game.me).won,t.call('state',game.me).reason],[true,'absent'])
  game = battle(t,rules)
  t.call('leave',game.me)
  const state = t.call('state',game.foe)
  assert.deepEqual([state.won,state.reason,state.left],[true,'left',true])
  assert.equal(t.call('again',game.foe).status,409)
  assert.equal(t.call('state',game.me).status,403)
  assert.equal(t.rank('room','a').reduce((sum,r)=>sum+r.games,0),4)
  const a = t.call('create'), b = t.call('join',{code:a.code},'b')
  t.call('leave',b)
  assert.deepEqual([t.call('state',a).phase,t.call('state',a).won],['done',null])
  assert.equal(t.rank('room','a').reduce((sum,r)=>sum+r.games,0),4)
})

test('quick play finds live public rooms, preferring the same rules',()=>{
  const t = setup(), small = {...defaults,size:8}
  t.call('create',{private:true},'p')
  const ten = t.call('create',{},'x'), eight = t.call('create',{rules:small},'y')
  assert.equal(t.call('quick',{rules:small},'z').code,eight.code)
  assert.equal(t.call('quick',{},'x').phase,'lobby')
  assert.equal(t.call('quick',{rules:small},'w').code,ten.code)
  t.time.now += 11000
  assert.equal(t.call('quick',{},'v').phase,'lobby')
})

test('member rooms refuse guests, full rooms refuse everyone',()=>{
  const t = setup()
  assert.equal(t.call('create',{members:true}).status,409)
  const room = t.call('create',{members:true},'m','An')
  assert.equal(t.call('join',{code:room.code},'g').status,409)
  assert.equal(t.call('quick',{},'g').phase,'lobby')
  assert.equal(t.call('join',{code:room.code},'n','Bình').phase,'countdown')
  assert.equal(t.call('join',{code:room.code},'o','Chi').status,409)
  assert.equal(t.call('join',{code:'000000'}).status,404)
})

test('host can change rules only while waiting, self play is friendly',()=>{
  const t = setup(), a = t.call('create')
  assert.equal(t.call('rules',{...a,rules:{...defaults,size:8}}).rules.size,8)
  assert.equal(t.call('rules',{...a,rules:{...defaults,size:9}}).status,409)
  const b = t.call('join',{code:a.code},'a')
  assert.equal(b.ranked,false)
  assert.equal(t.call('rules',{...a,rules:defaults}).status,409)
})

test('computer places, shoots on its turn and is ranked apart',()=>{
  const t = setup(), a = t.call('create')
  assert.equal(t.call('bot',a).phase,'placing')
  let state = t.call('ready',{...a,ships:rows}), next = 0
  for (let n=0;n<500 && state.phase==='battle';n++) {
    if (state.mine) state = t.call('shot',{...a,round:state.round,cell:next++})
    else { t.time.now += 1700; state = t.call('state',a) }
    assert.ok(state.phase==='done' || state.foe.ships===null)
  }
  assert.equal(state.phase,'done')
  assert.deepEqual(t.rank('bot','a').map(r=>[r.name,r.games]),[['a',1]])
  assert.deepEqual(t.rank('room','a'),[])
  assert.equal(t.call('again',a).phase,'placing')
})

test('reactions reach both players, are limited and expire',()=>{
  const t = setup(), {seats} = battle(t), emote = emotes[0]
  const sent = t.call('emote',{...seats[0],emote})
  assert.equal(sent.emotes[0].emote,emote)
  assert.equal(t.call('state',seats[1]).emotes[0].emote,emote)
  assert.equal(t.call('emote',{...seats[0],emote}).status,409)
  for (const bad of ['<b>',null,1]) assert.equal(t.call('emote',{...seats[1],emote:bad}).status,409)
  t.time.now += 2000
  assert.equal(t.call('emote',{...seats[0],emote:emotes[1]}).emotes[0].emote,emotes[1])
  t.time.now += 5000
  assert.equal(t.call('state',seats[1]).emotes[0],null)
  const bot = t.call('create',{},'c')
  t.call('bot',bot,'c')
  assert.equal(t.call('emote',{...bot,emote},'c').status,409)
})

const skillRules = {...defaults,mode:'skill',events:false}

test('energy pays for one skill per turn and the radar only tells a count',()=>{
  const t = setup(), {me,foe,round} = battle(t,skillRules)
  const use = (skill,cell,seat=me) => t.call('skill',{...seat,round,skill,cell})
  assert.equal(use('radar',11).status,409)
  assert.deepEqual(t.call('shot',{...me,round,cell:0}).energy,[2,1])
  assert.equal(use('radar',0,foe).status,409)
  for (const bad of [-1,100,'1',null]) assert.equal(use('radar',bad).status,409)
  for (const bad of ['laser','toString',null]) assert.equal(use(bad,1).status,409)
  const state = use('radar',0)
  // Rows 0 to 2, columns 0 to 2: six ship cells, one already hit.
  assert.deepEqual([state.mine,state.energy,state.foe.scans,state.foe.ships],[true,[0,1],[{cell:0,left:5}],null])
  t.call('shot',{...me,round,cell:1}); t.call('shot',{...me,round,cell:2})
  assert.equal(use('radar',50).status,409)
  const classic = battle(t)
  assert.equal(t.call('skill',{...classic.me,round:classic.round,skill:'radar',cell:1}).status,409)
})

test('a shield turns away one hit and passes the turn',()=>{
  const t = setup(), {me,foe,round} = battle(t,skillRules)
  for (const cell of [0,1]) t.call('shot',{...me,round,cell})
  let state = t.call('skill',{...me,round,skill:'shield'})
  assert.deepEqual([state.own.shield,state.energy,state.mine],[true,[0,1],true])
  t.call('shot',{...me,round,cell:99})
  assert.equal(t.call('state',foe).foe.shield,true)
  t.call('shot',{...foe,round,cell:99})
  t.call('shot',{...me,round,cell:98})
  state = t.call('shot',{...foe,round,cell:0})
  assert.deepEqual([state.mine,state.foe.shield,state.foe.shots,state.foe.blocks,state.energy[0]],[false,false,[99],[{at:1,cell:0,bomb:false}],1])
})

test('a bomb hits a cross, gives no energy and helps the owner of a sunk ship',()=>{
  const t = setup(), {me,round} = battle(t,skillRules)
  for (const cell of [0,1,2]) t.call('shot',{...me,round,cell})
  const state = t.call('skill',{...me,round,skill:'bomb',cell:80})
  assert.deepEqual([state.foe.shots.slice(3),state.foe.sunk.length,state.energy,state.mine],[[70,90,80,81],1,[0,2],true])
})

test('the computer finishes skill matches at every level',()=>{
  for (const level of ['easy','normal','hard']) {
    const t = setup(), a = t.call('create',{rules:skillRules})
    assert.equal(t.call('bot',{...a,level:'x'}).status,409)
    let state = t.call('bot',{...a,level}), next = 0
    assert.equal(state.level,level)
    state = t.call('ready',{...a,ships:rows})
    for (let n=0;n<900 && state.phase==='battle';n++) {
      if (state.mine) { while (state.foe.shots.includes(next)) next++; state = t.call('shot',{...a,round:state.round,cell:next}) }
      else { t.time.now += 1700; state = t.call('state',a) }
      assert.ok(state.energy.every(e=>e>=0 && e<=6))
    }
    assert.equal(state.phase,'done')
    if (state.won) assert.equal(state.gain.points,{easy:1,normal:3,hard:5}[level])
  }
})

test('weekly ranking restarts on Monday and grades use all points',()=>{
  const t = setup(), win = () => {
    const {me,first,round} = battle(t)
    for (const cell of shipCells) t.call('shot',{...me,round,cell})
    return 'ab'[first]
  }
  t.time.now = Date.UTC(2026,11,27,16,0) // Sunday 23:00 in Vietnam.
  const who = win()
  assert.equal(t.rank('room-week',who)[0].points,3)
  t.time.now += 3600000
  assert.deepEqual(t.rank('room-week',who),[])
  assert.equal(t.rank('room',who)[0].career,3)
  assert.equal(t.call('profile',{},who).points,3)
})

test('missions give each star once and stars unlock colours',()=>{
  const t = setup(), today = dayOf(t.time.now), wanted = missionsOf(today).map(m=>m.key)
  let state, seat
  for (let n=0;n<4;n++) {
    const {me,seats,round} = battle(t)
    for (const cell of shipCells) state = t.call('shot',{...me,round,cell})
    seat = seats.indexOf(me)
    assert.ok(state.gain.missions.every(key=>wanted.includes(key)))
  }
  const profile = t.call('profile',{},'ab'[seat])
  assert.equal(profile.stars,profile.missions.filter(m=>m.done).length)
  assert.ok(profile.stars>0 && profile.missions.every(m=>m.done===(m.value===m.goal)))
  assert.equal(t.call('skin',{skin:'gold'}).status,409)
  assert.equal(t.call('skin',{skin:'nope'}).status,409)
  for (let day=1;day<=3;day++) t.db.prepare('INSERT INTO ship_stars VALUES(?,?,?)').run('guest:c',day,'wins')
  assert.equal(t.call('skin',{skin:'navy'},'c').skin,'navy')
  assert.equal(t.call('create',{},'c').looks[0].skin,'navy')
})

test('older score tables gain the new columns',()=>{
  const db = new DatabaseSync(':memory:')
  db.exec(`CREATE TABLE ship_scores (game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL, mode TEXT NOT NULL,
    won INTEGER NOT NULL CHECK(won IN (0,1)), finished INTEGER NOT NULL, PRIMARY KEY(game,player));
    INSERT INTO ship_scores VALUES('g','guest:a','a','bot',1,5),('h','guest:a','a','bot',0,6)`)
  createShips(db); createShips(db)
  createShips(db)('ranking',{mode:'bot'},null,rows=>assert.deepEqual([rows[0].points,rows[0].games],[3,2]),'a')
})

const edit = (t,code,change) => {
  const room = JSON.parse(t.db.prepare('SELECT state FROM ship_rooms WHERE code=?').get(code).state)
  change(room)
  t.db.prepare('UPDATE ship_rooms SET state=? WHERE code=?').run(JSON.stringify(room),code)
}
const again = (t,seats) => {
  t.call('again',seats[0]); t.call('again',seats[1])
  t.call('ready',{...seats[0],ships:rows})
  const state = t.call('ready',{...seats[1],ships:rows})
  return {turn:state.mine ? 1 : 0,round:state.round}
}

test('a series keeps the score, ends at two wins and then restarts',()=>{
  const t = setup(), {seats,first,round} = battle(t,{...defaults,series:3})
  const win = (turn,id) => { let s; for (const cell of shipCells) s = t.call('shot',{...seats[turn],round:id,cell}); return s }
  let state = win(first,round)
  assert.deepEqual([state.score,state.champion],[[1,0],null])
  // The same player wins again whoever starts.
  let next = again(t,seats)
  if (next.turn!==first) t.call('shot',{...seats[next.turn],round:next.round,cell:99})
  state = win(first,next.round)
  assert.deepEqual([state.score,state.champion,t.call('state',seats[1-first]).champion],[[2,0],true,false])
  again(t,seats)
  assert.deepEqual(t.call('state',seats[0]).score,[0,0])
  t.call('leave',seats[1])
  assert.equal(t.call('state',seats[0]).champion,true)
})

test('crates give energy and a mine costs the next turn',()=>{
  const t = setup(), {me,foe,first,round} = battle(t,{...skillRules,events:true})
  edit(t,me.code,room=>{
    room.stormAt = 0
    room.boards[1-first].items = [{cell:99,kind:'crate'},{cell:98,kind:'mine'}]
    room.boards[first].items = []
  })
  let state = t.call('shot',{...me,round,cell:99})
  assert.deepEqual([state.mine,state.energy,state.foe.items],[false,[3,1],[{cell:99,kind:'crate'}]])
  assert.deepEqual(t.call('state',foe).foe.items,[])
  t.call('shot',{...foe,round,cell:99})
  assert.deepEqual(t.call('shot',{...me,round,cell:98}).skip,[true,false])
  state = t.call('shot',{...foe,round,cell:98})
  assert.deepEqual([state.mine,state.skip],[true,[false,false]])
  assert.equal(t.call('shot',{...foe,round,cell:97}).mine,false)
})

test('a storm only moves untouched ships and never onto known water',()=>{
  for (let n=0;n<20;n++) {
    const t = setup(), {me,foe,round} = battle(t,{...skillRules,events:true})
    edit(t,me.code,room=>{ room.stormAt = 2; for (const board of room.boards) board.items = [] })
    t.call('shot',{...me,round,cell:0})
    const state = t.call('shot',{...me,round,cell:99}), mine = t.call('state',foe).own.ships
    assert.equal(state.storms,1)
    assert.deepEqual(state.foe.hits,[0])
    assert.deepEqual(mine[0],rows[0])
    assert.equal(mine.filter((ship,i)=>ship.at!==rows[i].at || ship.down!==rows[i].down).length,1)
    assert.ok(!mine.some((ship,i)=>cellsOf(ship,fleets[10][i],10).includes(99)))
  }
})

test('campaign stages unlock in order, rate the win and give no points',()=>{
  const t = setup()
  for (const stage of [2,0,11,'1',null]) assert.equal(t.call('campaign',{stage}).status,409)
  const a = t.call('campaign',{stage:1})
  assert.deepEqual([a.phase,a.campaign,a.rules,a.names[1]],['placing',1,stageRules(1),stages[0].foe])
  let state = t.call('ready',{...a,ships:randomFleet(a.rules)})
  edit(t,a.code,room=>{ room.turn = 0; room.botAt = 0; room.boards[1].ships = [0,16,32,48].map(at=>({at,down:false})) })
  for (const [i,at] of [0,16,32,48].entries()) for (const cell of cellsOf({at,down:false},fleets[8][i],8)) state = t.call('shot',{...a,round:state.round,cell})
  assert.deepEqual([state.won,state.gain.points,state.gain.stars],[true,0,3])
  assert.deepEqual(t.call('profile').campaign,[{stage:1,stars:3}])
  assert.equal(t.call('campaign',{stage:2}).campaign,2)
  assert.equal(t.call('campaign',{stage:3}).status,409)
  assert.deepEqual([t.rank('bot','a'),t.rank('room','a')],[[],[]])
  assert.equal(t.call('skin',{skin:'coral'}).status,409)
})

test('fog hides sinkings and running out of shells loses',()=>{
  const t = setup(), add = t.db.prepare('INSERT INTO ship_campaign VALUES(?,?,1)')
  for (let n=1;n<=9;n++) add.run('guest:a',n)
  const a = t.call('campaign',{stage:9}), {round} = t.call('ready',{...a,ships:rows})
  edit(t,a.code,room=>{ room.turn = 0; room.botAt = 0; room.rules.ammo = 4; room.boards[1].ships = rows })
  for (const cell of [80,81]) assert.deepEqual(t.call('shot',{...a,round,cell}).foe.sunk,[])
  t.call('shot',{...a,round,cell:0})
  const state = t.call('shot',{...a,round,cell:1})
  assert.deepEqual([state.phase,state.won,state.reason,state.foe.sunk.length],['done',false,'ammo',1])
  const boss = t.call('campaign',{stage:10})
  assert.deepEqual([boss.energy,boss.foe.shield],[[1,4],true])
})

test('every campaign stage can be played to its end and replayed',()=>{
  for (let stage=1;stage<=10;stage++) {
    const t = setup(), add = t.db.prepare('INSERT INTO ship_campaign VALUES(?,?,1)')
    for (let n=1;n<stage;n++) add.run('guest:a',n)
    const a = t.call('campaign',{stage})
    let state = t.call('ready',{...a,ships:randomFleet(a.rules)})
    for (let n=0;n<1500 && state.phase==='battle';n++) {
      if (state.mine) state = t.call('shot',{...a,round:state.round,cell:Array.from({length:a.rules.size**2},(_,c)=>c).find(c=>!state.foe.shots.includes(c))})
      else { t.time.now += 1700; state = t.call('state',a) }
      assert.notEqual(state.status,409)
      if (state.phase==='battle') assert.ok(!('history' in state))
    }
    assert.equal(state.phase,'done')
    const {room} = rewind(state,state.history.length)
    for (const side of ['own','foe']) for (const key of ['shots','hits','sunk']) assert.deepEqual(room[side][key],state[side][key])
  }
})

test('days in a row earn bonus stars on the third and seventh day',()=>{
  assert.deepEqual([[],[5],[6,5,4],[7,5],[4]].map(days=>streakOf(days,6)),[0,1,3,1,0])
  assert.deepEqual([1,2,3,6,7,8,10,14].map(streakStars),[0,0,1,0,2,0,1,2])
  const t = setup(), gains = []
  for (let day=0;day<4;day++) {
    const {me,seats,round} = battle(t)
    t.call('shot',{...me,round,cell:0})
    t.call('leave',seats[1])
    gains.push(t.call('state',seats[0]).gain.streak)
    t.time.now += 86400000-8000
  }
  assert.deepEqual(gains,[null,null,{days:3,stars:1},null])
  assert.equal(t.call('profile').streak,4)
  t.time.now += 86400000
  assert.equal(t.call('profile').streak,0)
})
