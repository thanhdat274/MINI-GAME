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
