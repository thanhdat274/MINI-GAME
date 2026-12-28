const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const chain=require('./chain')
const {makeLexicon}=require('../../../frontend/src/games/chain/game.mjs')
const common=require('../../../frontend/src/games/chain/common.json')
const dict=makeLexicon(require('node:fs').readFileSync(__dirname+'/../../../frontend/src/games/chain/dictionary.txt','utf8'),common)

function fixture(capacity) {
  let now=100000
  const db=new DatabaseSync(':memory:')
  const handle=chain(db,()=>now)
  const call=(action,body,status=200)=>handle(action,body,null,(data,s=200)=>{
    assert.equal(s,status,data.error)
    return data
  })
  const seat=({token,code})=>({token,code})
  const host=seat(call('create',{capacity,limit:10,name:'An'}))
  const join=name=>seat(call('join',{code:host.code,name}))
  const state=auth=>call('state',auth)
  const act=(name,auth,data={},status)=>call(name,{...auth,version:state(auth).version,...data},status)
  return {call,host,join,state,act,wait:ms=>now+=ms}
}

test('two seats, invalid words, late submissions, timeouts and replay',()=>{
  const {call,host,join,state,act,wait}=fixture(2)
  act('start',host,{},409)
  const b=join('Bình')
  call('join',{code:host.code,name:'C'},409)
  call('state',{...host,token:'bad'},403)
  act('start',b,{},403)
  const first=act('start',host)
  assert.equal(first.game.turn,0)
  act('skip',b,{},409)
  act('answer',host,{word:'123'},400)
  wait(10500)
  call('answer',{...host,version:first.version,word:'apple'},409)
  assert.equal(state(b).game.players[0].lives,1)
  assert.equal(state(b).remaining,9500)
  wait(20000)
  assert.equal(state(host).game.winner,1)
  assert.equal(act('lobby',host).game,null)
  assert.equal(act('start',host).game.players[0].lives,2)
})

test('four players, order, host transfer, reconnect and clean exit',()=>{
  const {host,join,state,act,call}=fixture(4)
  const b=join('B'), c=join('C'), d=join('D')
  const start=act('start',host)
  const word=common.find(w=>w.startsWith(start.game.word.at(-1)) && w!==start.game.word)
  assert.ok(dict.words.has(word))
  const next=act('answer',host,{word})
  assert.equal(next.game.players[0].score,1)
  assert.equal(next.game.turn,1)
  assert.equal(state(b).game.word,word)
  call('join',{code:host.code,name:'E'},409)
  act('leave',host)
  assert.equal(state(b).host,1)
  call('skip',{...b,turnId:next.turnId,version:next.version})
  call('skip',{...b,turnId:next.turnId,version:next.version},409)
  act('leave',b)
  assert.equal(state(c).game.turn,2)
  act('skip',c)
  act('leave',d)
  assert.equal(state(c).game.winner,2)
  assert.equal(act('lobby',c).seat,0)
  assert.equal(join('E').code,host.code)
  act('leave',c)
  call('state',c,403)
})

test('local and CPU scores count only human submissions, ignore resends and reject unfinished chains',()=>{
  const api=chain(new DatabaseSync(':memory:'))
  const call=(action,body,status=200)=>api(action,body,'Minh',(data,code=200)=>{
    assert.equal(code,status,data.error)
    return data
  })
  const rank=(mode,language='en')=>call('ranking',{language,mode})
  const payload={language:'en',seed:'a'.repeat(32),names:['Minh','Mai'],mode:'local',
    words:['now','women','nebula',null,'apple','eat',null]}
  call('finish',{...payload,words:['now','women']},400)
  call('finish',{...payload,words:['now','cat']},400)
  call('finish',payload)
  call('finish',payload)
  assert.deepEqual(rank('local').map(r=>[r.wins,r.losses,r.words]),[[1,0,2],[0,1,1]])
  call('finish',{...payload,mode:'cpu',seed:'b'.repeat(32)})
  assert.equal(rank('cpu').length,1)
  assert.equal(rank('all').find(r=>r.mine).losses,2)
  call('finish',{...payload,language:'vi',seed:'c'.repeat(32),lives:1,words:['học sinh','sinh nhật',null]})
  assert.deepEqual(rank('local','vi').map(r=>[r.words,r.wins]),[[1,1],[0,0]])
})

test('online scores survive departure, timeout, repeated polling and lobby reset',()=>{
  const db=new DatabaseSync(':memory:')
  let time=0
  const api=chain(db,()=>time)
  const call=(action,body,guest)=>api(action,body,null,(data,status=200)=>{
    assert.equal(status,200,data.error)
    return data
  },guest)
  const a=call('create',{name:'A',capacity:4,limit:10},'a')
  const b=call('join',{name:'B',code:a.code},'b')
  const c=call('join',{name:'C',code:a.code},'c')
  const d=call('join',{name:'D',code:a.code},'d')
  const start=call('start',{...a,version:d.version})
  const word=common.find(w=>w.startsWith(start.game.word.at(-1)) && w!==start.game.word)
  call('answer',{...start,word})
  call('leave',a)
  call('leave',b)
  time+=31000
  const result=call('state',c)
  assert.equal(result.game.winner,3)
  call('state',d)
  call('lobby',result)
  const rows=call('ranking',{mode:'room',language:'en'},'a')
  assert.equal(rows.length,4)
  assert.equal(rows[0].name,'D')
  assert.equal(rows.find(r=>r.mine).words,1)
  assert.equal(rows.reduce((n,r)=>n+r.losses,0),3)
  assert.ok(rows.every(r=>r.games===1))
  db.close()
})

test('private codes, public discovery, guest restrictions and host settings',()=>{
  const api=chain(new DatabaseSync(':memory:'))
  const call=(action,body={},name='Host',expected=200)=>api(action,body,name,(data,status=200)=>{
    assert.equal(status,expected,data.error);return data
  },'visitor')
  const settings={language:'vi',capacity:12,lives:3,limit:20,privateRoom:true,membersOnly:true}
  const host=call('create',settings)
  assert.match(host.code,/^[A-Z0-9]{6}$/)
  assert.deepEqual(call('list'),[])
  call('join',{code:host.code,name:'Guest'},null,403)
  const changed=call('settings',{...host,...settings,privateRoom:false})
  assert.equal(call('list')[0].code,host.code)
  const guest=call('join',{code:host.code.toLowerCase()},'Other')
  call('addBot',guest,'Other',403)
  call('settings',guest,'Other',403)
  let room=call('state',{code:host.code,token:host.token})
  for(let i=0;i<10;i++)room=call('addBot',room)
  assert.equal(room.names.length,12)
  assert.equal(room.bots.filter(Boolean).length,10)
  assert.equal(call('list').length,0)
  call('addBot',room,'Host',409)
  call('settings',{...room,capacity:6},'Host',400)
  room=call('removeBot',{...room,index:2})
  assert.equal(room.names.length,11)
  room=call('start',room)
  assert.equal(room.game.players[9].lives,3)
  assert.equal(room.remaining,20000)
  assert.equal(room.language,'vi')
  assert.ok(room.game.word.includes(' '))
  assert.equal(changed.privateRoom,false)
})

test('Vietnamese human and bot, skipped turn, no bot scores',()=>{
  let now=0
  const api=chain(new DatabaseSync(':memory:'),()=>now)
  const call=(action,body)=>api(action,body,'An',(data,status=200)=>{
    assert.equal(status,200,data.error);return data
  })
  const vi=require('../../../frontend/src/games/words/rules.mjs')
  const vocab=vi.dictionary(require('node:fs').readFileSync(__dirname+'/../../../frontend/src/games/words/words.txt','utf8'))
  let r=call('create',{language:'vi',capacity:2,limit:15,lives:1})
  r=call('addBot',r)
  r=call('start',r)
  const answer=vi.choose(vocab,[r.game.word])
  r=call('answer',{...r,word:vi.tail(answer)})
  assert.equal(r.game.players[0].score,1)
  now+=3000
  r=call('state',{code:r.code,token:r.token})
  assert.equal(r.game.turn,0)
  if(r.game.winner===null) r=call('skip',r)
  const rows=call('ranking',{mode:'room',language:'vi'})
  assert.equal(rows.length,1)
  assert.equal(rows[0].words,1)
  assert.equal(rows[0].name,'An')
})

function people() {
  let now=1e6
  const api=chain(new DatabaseSync(':memory:'),()=>now)
  const call=(who,action,body={},expected=200)=>api(action,body,null,(data,status=200)=>{
    assert.equal(status,expected,data.error);return data
  },who)
  return {call,wait:ms=>now+=ms}
}

test('spectators watch, react and take a seat without touching the match',()=>{
  const {call,wait}=people()
  const a=call('a','create',{name:'A',capacity:2,limit:30,privateRoom:false})
  const b=call('b','join',{name:'B',code:a.code})
  const started=call('a','start',{...a,version:b.version})
  assert.equal(call('c','list')[0].playing,true)
  call('c','join',{name:'C',code:a.code},409)
  const c=call('c','watch',{name:'C',code:a.code})
  assert.equal(c.seat,-1)
  call('c','skip',{...c},403)
  call('c','sit',{...c},409)
  call('c','emote',{...c,emote:'xấu'},400)
  call('c','emote',{...c,emote:'🔥'})
  const same=call('a','state',{code:a.code,token:a.token,version:started.version})
  assert.equal(same.unchanged,true)
  assert.deepEqual(same.emotes.map(e=>[e.name,e.emote]),[['C','🔥']])
  assert.deepEqual(same.watchers,['C'])
  wait(5000)
  assert.equal(call('a','state',{code:a.code,token:a.token}).emotes.length,0)
  call('b','leave',b)
  const over=call('a','state',{code:a.code,token:a.token})
  assert.equal(over.game.winner,0)
  call('a','lobby',over)
  assert.equal(call('c','sit',c).seat,1)
})

test('online hints stay private and reroll changes the prompt once',()=>{
  const {call}=people()
  const a=call('a','create',{name:'A',capacity:2,limit:30,language:'vi'})
  const b=call('b','join',{name:'B',code:a.code})
  let room=call('a','start',{...a,version:b.version})
  call('b','hint',{...b,version:room.version},409)
  room=call('a','hint',room)
  assert.ok(room.hint)
  assert.equal(call('b','state',{code:b.code,token:b.token}).hint,'')
  const before=room.game.word
  room=call('a','reroll',room)
  assert.notEqual(room.game.word,before)
  assert.equal(room.game.turn,0)
  assert.equal(room.hint,'')
  call('a','reroll',room,409)
})

test('team rooms need an even roster and record both winners',()=>{
  const {call}=people()
  call('a','create',{name:'A',capacity:3,limit:10,mode:'team'},400)
  const a=call('a','create',{name:'A',capacity:4,limit:10,mode:'team',lives:1})
  const seat={a}
  for (const n of ['b','c']) seat[n]=call(n,'join',{name:n.toUpperCase(),code:a.code})
  call('a','start',{...a,version:seat.c.version},409)
  seat.d=call('d','join',{name:'D',code:a.code})
  let room=call('a','shuffle',{...a,version:seat.d.version})
  room=call('a','start',room)
  const token={}
  for (const n of 'abcd') token[call(n,'state',{code:a.code,token:seat[n].token}).seat]=n
  for (let i=0;i<3 && room.game.winner===null;i++) {
    const who=token[room.game.turn]
    const mine=call(who,'state',{code:a.code,token:seat[who].token})
    room=call(who,'skip',mine)
  }
  assert.notEqual(room.game.winner,null)
  assert.equal(call('a','ranking',{mode:'room',language:'en'}).filter(r=>r.wins).length,2)
})

test('race hides answers, plays bots and finishes on its own',()=>{
  const {call,wait}=people()
  for (const language of ['vi','en']) {
    const a=call('a','create',{name:'A',capacity:4,limit:10,mode:'race',language})
    const b=call('b','join',{name:'B',code:a.code})
    let room=call('a','addBot',{...a,version:b.version})
    room=call('a','start',room)
    const word=language==='vi' ? require('../../../frontend/src/games/words/rules.mjs').choose(
      require('../../../frontend/src/games/words/rules.mjs').dictionary(require('node:fs').readFileSync(__dirname+'/../../../frontend/src/games/words/words.txt','utf8')),[room.game.word])
      : common.find(w=>w[0]===room.game.word.at(-1) && w!==room.game.word)
    room=call('a','answer',{...room,word})
    assert.equal(room.game.answers[0].word,word)
    const other=call('b','state',{code:b.code,token:b.token})
    assert.deepEqual(other.game.answers,[{seat:0}])
    call('a','answer',{...room,word},409)
    room=call('b','skip',{...b,version:0,turnId:other.turnId})
    wait(200000)
    room=call('a','state',{code:a.code,token:a.token})
    assert.notEqual(room.game.winner,null)
    assert.ok(room.game.players[0].points>=3)
    assert.ok(room.game.events.some(e=>e.seat===2 && e.word))
  }
})

test('missing word reports are validated and deduplicated',()=>{
  const {call}=people()
  call('a','report',{language:'vi',word:'học sinh'},409)
  call('a','report',{language:'vi',word:'<b> x'},400)
  call('a','report',{language:'vi',word:'zzz zz'})
  call('a','report',{language:'en',word:'qqqq'})
  for (let i=0;i<28;i++) call('a','report',{language:'en',word:'qq'+String.fromCharCode(97+i%26)+(i>25?'zz':'z')})
  call('a','report',{language:'en',word:'qqzzz'},429)
})

test('offline replay follows rerolls, more seats, lives and chops',()=>{
  const {matchRules,dictionary}=require('../../../frontend/src/games/words/rules.mjs')
  const {createMatch,advance,reroll}=require('../../../frontend/src/games/chain/game.mjs')
  const rules=matchRules(dictionary(require('node:fs').readFileSync(__dirname+'/../../../frontend/src/games/words/words.txt','utf8')))
  const {choose}=require('../../../frontend/src/games/words/rules.mjs')
  const vocab=dictionary(require('node:fs').readFileSync(__dirname+'/../../../frontend/src/games/words/words.txt','utf8'))
  const {call}=people()
  let chops=0
  for (let n=0;n<40;n++) {
    const count=[2,5,8][n%3], lives=n%2+1
    let game=createMatch(Array.from({length:count},()=>({})),'học sinh',lives)
    while (game.winner===null) {
      if (Math.random()<.1) game=reroll(game,null,rules)
      const dead=game.players[game.turn].chops && rules.deadEnds(game)[0]
      game=advance(game,null,Math.random()<.25?null:dead || choose(vocab,[...game.used]),undefined,rules)
    }
    chops+=game.events.filter(e=>e.chopped).length
    call('a','finish',{name:'A',language:'vi',mode:'local',lives,seed:n.toString(16).padStart(32,'0'),
      names:Array.from({length:count},(_,i)=>'P'+i),
      words:game.events.filter(e=>!e.chopped).map(e=>e.rerolledBy!=null?'~'+e.word:e.word || null)})
  }
  assert.ok(chops>0)
})
