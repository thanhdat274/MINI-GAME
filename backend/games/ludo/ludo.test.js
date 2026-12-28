const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const ludo=require('./ludo')
const {DEFAULT_ROOM,applyEvent}=require('../../../frontend/src/games/ludo/online.mjs')
const {createGame,getLegalMoves}=require('../../../frontend/src/games/ludo/rules.mjs')

function fixture(settings={}) {
  let now=Date.UTC(2026,0,5,5), roll=()=>1+Math.floor(Math.random()*6)
  const db=new DatabaseSync(':memory:')
  const handle=ludo(db,()=>now,()=>roll())
  const call=(action,body={},{status=200,member=null,guest='g'}={})=>handle(action,body,member,(data,s=200)=>{
    assert.equal(s,status,data.error)
    return data
  },guest)
  const enter=(action,name,extra={},options={})=>{
    const {token,code}=call(action,{type:options.member?'user':'guest',name,...extra},{guest:name,...options})
    return {token,code}
  }
  const host=enter('create','An',{settings:{...DEFAULT_ROOM,...settings}})
  const join=(name,options)=>enter('join',name,{code:host.code},options)
  const state=auth=>call('state',auth)
  const act=(action,auth,data={},status=200)=>call(action,{...auth,...data},{status})
  const play=(auth,extra={},status=200)=>{
    const {game,seq,round}=state(auth)
    const pawn=game.phase==='move' ? getLegalMoves(game,game.dice)[0].pawnIdx : undefined
    return act(game.phase,auth,{seq,round,pawn,...extra},status)
  }
  return {db,call,enter,host,join,state,act,play,wait:ms=>now+=ms,setRoll:fn=>{roll=fn}}
}

test('lobby: seats, colours, bots, host rights and settings',()=>{
  const {host,join,state,act,call,enter}=fixture({capacity:3})
  act('start',host,{},409)
  const b=join('Bình')
  assert.deepEqual(state(b).slots.map(p=>p.color),[0,2])
  act('start',b,{},403)
  act('addBot',b,{},403)
  act('addBot',host)
  act('addBot',host,{},409)
  call('join',{code:host.code,type:'guest',name:'C'},{status:409})
  call('join',{code:'000000',type:'guest',name:'C'},{status:404})
  act('color',b,{color:0},409)
  assert.deepEqual(act('color',b,{color:1}).slots.map(p=>p.color),[0,1,2])
  act('settings',host,{settings:{...DEFAULT_ROOM,capacity:2}},409)
  act('settings',host,{settings:{...DEFAULT_ROOM,limit:7}},400)
  act('settings',host,{settings:{...DEFAULT_ROOM,options:{...DEFAULT_ROOM.options,pawns:99}}},400)
  act('kick',host,{color:0},409)
  assert.equal(act('kick',host,{color:1}).slots.length,2)
  act('state',b,{},403)
  assert.equal(enter('watch','D',{code:host.code}).code,host.code)
})

test('only the player in turn can act, once per event, and the server owns the dice',()=>{
  const {host,join,state,act,play,setRoll}=fixture({capacity:2})
  const seats=[host,join('Bình')]
  setRoll(()=>6)
  const start=act('start',host), turn=start.game.turn, me=seats[turn], other=seats[1-turn]
  const body={seq:0,round:start.round}
  act('roll',other,body,409)
  act('roll',me,{...body,round:'x'},409)
  act('move',me,{...body,pawn:0},409)
  const rolled=act('roll',me,{...body,value:1})
  assert.equal(rolled.log[0].value,6)
  act('roll',me,body,409)
  act('move',me,{seq:1,round:start.round,pawn:9},409)
  const moved=play(me,{pawn:2})
  assert.equal(moved.game.players[turn].pawns[2].zone,'track')
  assert.equal(state(other).game.turn,turn)
})

test('the log replays to the position the server holds, through a whole match',()=>{
  const {host,join,state,act,play,wait}=fixture({capacity:3})
  const b=join('Bình')
  act('addBot',host)
  let {game,round}=act('start',host), n=0
  for (let i=0;i<20000;i++) {
    const now=state(host)
    for (const event of now.log) if (event.n===n+1) { game=applyEvent(game,event); n++ }
    assert.equal(n,now.seq)
    assert.deepEqual(JSON.parse(JSON.stringify(game)),now.game)
    if (now.phase==='over') break
    const auth=[host,b].find(a=>state(a).seat===now.game.turn)
    if (auth) play(auth)
    else wait(700)
  }
  const end=state(b)
  assert.equal(end.phase,'over')
  assert.equal(end.round,round)
  assert.ok(end.ranked && end.gain)
})

test('a silent player times out, is played by the computer, and can return',()=>{
  const {host,join,state,act,wait,setRoll}=fixture({capacity:2,limit:10})
  setRoll(()=>3) // Nothing can leave the yard, so turns simply alternate.
  join('Bình')
  act('start',host)
  assert.ok(state(host).remaining<=10000)
  wait(11000)
  assert.equal(state(host).seq,0) // still within the grace period
  wait(60000)
  const {slots,seat}=state(host)
  assert.ok(slots.every(p=>p.auto))
  assert.equal(act('back',host).slots[seat].auto,false)
})

test('leaving hands over the win, too early cancels it, and scores are saved once',()=>{
  const {host,join,state,act,wait,call,setRoll}=fixture({capacity:2,limit:10})
  setRoll(()=>3)
  const b=join('Bình')
  act('start',host)
  act('leave',b)
  assert.equal(state(host).phase,'over')
  assert.equal(state(host).gain,null)
  assert.equal(act('lobby',host).slots.length,1)
  const c=join('Bình')
  act('start',host)
  while (state(host).seq<20) { wait(1000); act('back',host) }
  act('leave',c)
  const end=state(host)
  assert.equal(end.game.winner,end.seat)
  assert.equal(end.gain.points,3)
  const rows=call('ranking',{mode:'room-week'},{guest:'An'})
  assert.deepEqual(rows.map(r=>[r.name,r.wins,r.losses,r.points,!!r.mine]),[['An',1,0,3,true],['Bình',0,1,0,false]])
  assert.equal(call('ranking',{mode:'bot'}).length,0)
  call('ranking',{mode:'nope'},{status:400})
  const profile=call('profile',{},{guest:'An'})
  assert.equal(profile.points,3)
  assert.equal(profile.streak,1)
  call('hat',{hat:'crown'},{guest:'An',status:409})
})

test('three players: a leaver is replaced, the host moves on, the match continues',()=>{
  const {host,join,state,act}=fixture({capacity:3})
  const b=join('B')
  const c=join('C')
  act('start',host)
  act('leave',host)
  const now=state(b)
  assert.equal(now.phase,'play')
  assert.equal(now.ranked,true) // one early leaver does not cancel it for the others
  assert.ok([now.seat,state(c).seat].includes(now.host))
  assert.equal(now.slots.filter(p=>p.left).length,1)
})

test('whoever reaches home first keeps the win after leaving a full ranking match',()=>{
  const {host,join,state,act,play,wait,call}=fixture({capacity:3,options:{...DEFAULT_ROOM.options,pawns:2,fullRank:true}})
  const seats=[host,join('B'),join('C')], names=['An','B','C']
  act('start',host)
  const run=stop=>{
    for (let i=0;i<20000;i++) {
      const open=seats.find(Boolean), now=state(open)
      if (stop(now)) return now
      const auth=seats.filter(Boolean).find(a=>state(a).seat===now.game.turn)
      if (auth && now.phase==='play') play(auth)
      else wait(700)
    }
  }
  const first=run(now=>now.game.finished.length===1).game.finished[0]
  const i=seats.findIndex(a=>state(a).seat===first)
  act('leave',seats[i])
  seats[i]=null
  run(now=>now.phase==='over')
  const rows=call('ranking',{mode:'room'})
  assert.equal(rows.find(r=>r.wins===1).name,names[i])
  assert.equal(rows.length,3)
})

test('one identity in two seats is a friendly match',()=>{
  const {host,call,act}=fixture({capacity:2})
  call('join',{code:host.code,type:'guest',name:'Tôi'},{guest:'An'})
  assert.equal(act('start',host).ranked,false)
})

test('quick play joins public rooms, spectators sit down, absent people lose their seat',()=>{
  const {host,enter,state,act,call,wait}=fixture({capacity:2})
  const q=enter('quick','Bình',{settings:DEFAULT_ROOM})
  assert.notEqual(q.code,host.code) // the first room is private
  assert.equal(enter('quick','Chi',{settings:DEFAULT_ROOM}).code,q.code)
  assert.deepEqual(call('list').map(r=>[r.code,r.count]),[[q.code,2]])
  const w=enter('watch','Dũng',{code:q.code})
  assert.equal(state(w).seat,-1)
  act('roll',w,{},403)
  assert.equal(act('sit',w).seat,2)
  act('emote',w,{emote:'🔥'})
  assert.equal(state(q).emotes[0].name,'Dũng')
  act('emote',w,{emote:'x'},400)
  for (let i=0;i<5;i++) { wait(30000); state(w) }
  assert.equal(state(w).slots.length,1)
  assert.equal(state(w).host,0)
  act('leave',w)
  act('state',w,{},404)
})

test('a match against computers counts in its own ranking',()=>{
  const {host,state,act,play,wait,call}=fixture({capacity:2,options:{...DEFAULT_ROOM.options,pawns:2,botLevel:'easy'}})
  act('addBot',host)
  act('start',host)
  for (let i=0;i<20000 && state(host).phase==='play';i++) {
    const now=state(host)
    if (now.phase==='play' && now.game.turn===now.seat) play(host)
    else wait(700)
  }
  assert.equal(state(host).phase,'over')
  assert.equal(call('ranking',{mode:'bot'},{guest:'An'})[0].games,1)
  assert.equal(call('ranking',{mode:'room'}).length,0)
  assert.equal(act('start',host).phase,'play') // rematch
})
