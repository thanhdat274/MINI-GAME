const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { dayOf, weekStart, missionsOf, GAMES, GAME_TITLES } = require('../../frontend/src/progress.mjs')
const day = 86400000
const start = weekStart(Date.UTC(2026,11,28,5))

function fixture() {
  const db = new DatabaseSync(':memory:')
  const record = require('./results').recorder(db)
  const plays = require('./plays')(db)
  const goals = require('./missions')(db)
  const stars = require('./stars')(db)
  let seq = 0
  function add(src,when,res=1) {
    record(src, String(++seq), {id:'a',name:'An'}, res, true, when)
  }
  return {db, add, plays, stars, at: now=>goals('a',now)}
}

test('Mọi trò đều có danh hiệu và nhiệm vụ tuần chỉ tính trò khác nhau',()=>{
  assert.deepEqual(new Set(GAME_TITLES.map(t=>t.game)),new Set(Object.keys(GAMES).filter(g=>g!=='daily')))
  const {add,at,stars,db}=fixture()
  for(const src of ['caro','caro','caro','daily']) add(src,start)
  assert.deepEqual(at(start).weekly.tasks.map(t=>t.value),[1,1,1])
  add('mines',start+day)
  add('link',start+day)
  add('tug',start+2*day,-1)
  assert.equal(at(start+2*day).weekly.complete,true)
  assert.equal(db.prepare("SELECT count(*) n FROM site_stars WHERE mission LIKE 'week:%'").get().n,9)
  const before=stars('a')
  at(start+2*day)
  assert.equal(stars('a'),before)
  assert.equal(stars('b'),0)
  assert.deepEqual(at(start+7*day).weekly.tasks.map(t=>t.value),[0,0,0])
})

test('Chốt thưởng qua nửa đêm Việt Nam và giữ huy hiệu sau khi chuỗi kết thúc',()=>{
  const {at,db,plays,add}=fixture()
  at(start)
  for(const src of Object.keys(GAMES)) add(src,start+day-1)
  const next=at(start+day)
  assert.ok(next.daily.tasks.every(t=>!t.done))
  assert.equal(db.prepare("SELECT count(*) n FROM site_stars WHERE day=? AND mission='day:bonus:1'").get(dayOf(start)).n,1)
  add('link',start+day)
  add('link',start+2*day)
  const later=start+6*day
  assert.equal(plays.streak('a',later),0)
  assert.ok(plays.achievements('a',later,3).find(a=>a.id==='streak_3').done)
  assert.ok(plays.achievements('a',later,0).find(a=>a.id==='social_3').done)
  assert.equal(missionsOf(dayOf(start)).length,3)
})

test('Sự kiện chỉ tính trò khác nhau, đổi chủ đề và không cộng trùng',()=>{
  const db=new DatabaseSync(':memory:')
  const record=require('./results').recorder(db)
  require('./plays')(db)
  db.exec("CREATE TABLE people(player TEXT,name TEXT,place TEXT); CREATE TABLE friends(sender TEXT,target TEXT,ok INTEGER,time INTEGER)")
  const events=require('./events')(db)
  const at=now=>events('An',now,false)
  const now=Date.UTC(2026,11,26,12)
  const {pool,title}=at(now)
  for(const [i,src] of [pool[0],pool[0],pool[1]].entries()){
    record(src,String(i),{id:'An',name:'An'},1,true,now)
    assert.equal(at(now).added,i===2?4:0)
  }
  assert.equal(at(now).added,0)
  assert.equal(at(now).current.top.length,0)
  const next=at(now+7*day)
  assert.notEqual(next.title,title)
  assert.deepEqual(next.played,[])
})

test('mỗi trò thuộc đúng một nhóm và có ba mốc thưởng riêng, kể cả lịch sử đã chơi',()=>{
  const {GAME_GROUPS,GAME_IDS}=require('../../frontend/src/progress.mjs')
  const ids=Object.values(GAME_GROUPS).flat()
  assert.ok(ids.length>=22)
  assert.deepEqual(new Set(ids),new Set(GAME_IDS))
  const tasks=Array.from({length:9},(_,i)=>missionsOf(i)).flat()
  for(const [key,games] of Object.entries(GAME_GROUPS)){
    const task=tasks.find(t=>t.key===key)
    for(const src of games)assert.equal(task.value([{src}]),1,src)
  }
  const {plays,add,stars,db}=fixture()
  for(const [i,src] of ids.entries()){
    for(let n=0;n<10;n++)add(src,start+n*day)
    if(i===20)assert.equal(plays.achievements('a',start+10*day).find(b=>b.id==='collection_22').done,false)
  }
  const badges=plays.achievements('a',start+10*day)
  assert.equal(badges.find(b=>b.id==='collection_22').done,true)
  for(const src of ids){
    const game=badges.filter(b=>b.game===src)
    assert.equal(game.length,3)
    assert.ok(game.every(b=>b.done && b.value===b.goal))
  }
  assert.equal(db.prepare("SELECT count(*) n FROM site_stars WHERE mission GLOB 'ach:game_*'").get().n,ids.length*4)
  const before=stars('a')
  plays.achievements('a',start+11*day)
  assert.equal(stars('a'),before)
  assert.ok(plays.achievements('b',start+11*day).every(b=>!b.done))
})

test('Nhiệm vụ chơi lại tính ngày Việt Nam, không buộc liên tiếp, không nhân đôi theo số trò',()=>{
  const {at,add,db,plays}=fixture()
  const count=()=>db.prepare("SELECT count(*) n FROM site_stars WHERE mission LIKE 'return:%'").get().n
  add('daily',start)
  assert.equal(at(start).comeback.value,0)
  for(let n=0;n<3;n++)add('typhu',start+day-1,-1)
  assert.equal(at(start+day-1).comeback.value,1)
  add('chicken',start+day)
  const task=at(start+day).comeback
  assert.equal(task.game,'typhu')
  assert.equal(task.playedToday,false)
  assert.equal(count(),0)
  add('typhu',start+3*day,-1)
  add('chicken',start+3*day)
  assert.equal(at(start+3*day).comeback.done,true)
  assert.equal(count(),2)
  const badges=()=>plays.achievements('a',start+7*day).filter(b=>b.game==='typhu')
  assert.deepEqual(badges().map(b=>b.value),[3,2,0])
  add('typhu',start+6*day)
  assert.deepEqual(badges().map(b=>b.value),[3,3,1])
  assert.equal(at(start+7*day).comeback.value,0)
  add('typhu',start+7*day)
  add('typhu',start+8*day)
  assert.equal(at(start+14*day).comeback.done,false)
  assert.equal(count(),4)
})

test('Bida: thắng máy 5 ván thì mở danh hiệu',()=>{
  const {gameTitlesOf}=require('../../frontend/src/progress.mjs')
  const db=new DatabaseSync(':memory:')
  const results=require('./results')(db)
  const titles=()=>gameTitlesOf(db.prepare("SELECT src,sum(res=1) wins FROM game_results WHERE player='guest:g1' GROUP BY src").all()).map(t=>t.game)
  for(let i=1;i<=5;i++){
    assert.deepEqual(titles(),[])
    results('finish',{src:'bida',game:'bida-van-'+i,res:1,name:'An'},null,(_,status=200)=>assert.equal(status,200),'g1')
  }
  assert.deepEqual(titles(),['bida'])
})
