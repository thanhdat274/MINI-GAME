const test = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { DatabaseSync } = require('node:sqlite')

async function setup(t) {
  const db = new DatabaseSync(':memory:')
  const server = http.createServer(require('../request')(db))
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => { server.close(); server.closeAllConnections() })
  const base = 'http://127.0.0.1:' + server.address().port
  const post = async (path, body = {}, cookie) => {
    const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...cookie && { cookie } }, body: JSON.stringify(body) })
    return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0], ...await res.json() }
  }
  // Mỗi người là một khách có cookie riêng.
  const join = async name => {
    const cookie = (await fetch(base + '/me')).headers.get('set-cookie').split(';')[0]
    const call = (path, body) => post(path, { name, type: 'guest', ...body }, cookie)
    return Object.assign(call, { cookie, id: 'guest:' + cookie.split('=')[1] })
  }
  // Trang không còn đăng nhập nên API luôn từ chối; phần quản trị được thử trực tiếp.
  const manage = name => (path, body = {}) => new Promise(done =>
    require('./admin')(db).handle(path.slice(7), body, name, (data, status = 200) => done({ status, ...JSON.parse(JSON.stringify(data)) })))
  return { db, join, manage }
}
test('Quản trị kiểm quyền, thống kê và sự kiện chỉ thưởng ván có đối thủ một lần',async t=>{
  const {db,join,manage}=await setup(t)
  const manager=manage('Minh Anh'),visitor=await join('Minh Anh'),guest=await join('Lan Anh')
  assert.equal((await manager('/admin/stats',{admin:true})).status,403)
  db.prepare('INSERT INTO admins VALUES(?)').run('Minh Anh')
  assert.equal((await visitor('/admin/stats',{admin:true})).status,403)
  const event={title:'Đấu cờ',src:'caro',goal:1,stars:3,start:Date.now(),end:Date.now()+864000}
  assert.equal((await guest('/admin/create',event)).status,403)
  const data=await manager('/admin/create',event)
  assert.equal(data.status,200)
  assert.equal(data.totals.accounts,0)
  assert.equal((await manager('/admin/create',event)).status,409)
  const id=data.campaigns[0].id
  const record=require('./results').recorder(db)
  record('caro','cup-admin',{id:guest.id,name:'Lan Anh'},1,true,Date.now())
  assert.equal((await guest('/hub/events')).campaigns[0].progress,0)
  record('caro','cup-admin',{id:visitor.id,name:'Minh Anh'},-1,true,Date.now())
  assert.equal((await guest('/hub/events')).added,3)
  assert.equal((await guest('/hub/events')).added,0)
  const stats=await manager('/admin/stats')
  assert.equal(stats.games[0].games,1)
  assert.equal(stats.games[0].players,2)
  assert.equal((await manager('/admin/stop',{id})).status,200)
  assert.deepEqual((await guest('/hub/events')).campaigns,[])
  db.exec('DELETE FROM admins')
  assert.equal((await manager('/admin/stats')).status,403)
})
test('Báo cáo, giới hạn, gỡ hạn chế và đếm lỗi',async t=>{
  const {db,join,manage}=await setup(t)
  const owner=await join('Hải Anh'), mod=manage('Minh Hà'), reporter=await join('Hoàng Lan')
  db.prepare('INSERT INTO admins VALUES(?)').run('Minh Hà')
  const {code}=await owner('/profile/view')
  db.prepare("UPDATE profiles SET bio='Giới thiệu cũ' WHERE player=?").run(owner.id)
  const report={code,reason:'profile',note:'Nội dung vi phạm'}
  assert.equal((await owner('/profile/report',report)).status,400)
  assert.equal((await reporter('/profile/report',report)).status,200)
  assert.equal((await reporter('/profile/report',report)).status,409)
  const {reports}=await mod('/admin/stats')
  assert.equal(reports[0].bio,'Giới thiệu cũ')
  db.prepare("UPDATE profiles SET bio='Đã sửa' WHERE player=?").run(owner.id)
  db.prepare('UPDATE profiles SET avatar=? WHERE player=?').run('px:'+'k'.repeat(256)+'-0',owner.id)
  const review={id:reports[0].id,decision:'limit'}
  assert.equal((await reporter('/admin/review',review)).status,403)
  assert.equal((await mod('/admin/review',review)).status,200)
  assert.equal((await mod('/admin/review',review)).status,409)
  assert.equal((await owner('/hub/add')).status,403)
  assert.ok((await owner('/profile/view')).restrictedUntil>Date.now())
  assert.equal(require('./safety')(db).limited(owner.id,Date.now()+86400000),null)
  assert.equal((await mod('/admin/review',{...review,decision:'release'})).status,200)
  assert.equal((await owner('/profile/view')).restrictedUntil,null)
  assert.equal((await owner('/profile/view')).bio,'Đã sửa')
  assert.equal((await owner('/profile/view')).avatar,null) // Tranh tự vẽ bị gỡ khi hạn chế vì hồ sơ.
  for(let i=0;i<4;i++){
    assert.equal((await reporter('/profile/report',report)).status,200)
    const open=(await mod('/admin/stats')).reports.find(r=>r.status==='open')
    assert.equal((await mod('/admin/review',{id:open.id,decision:'dismiss'})).status,200)
  }
  assert.equal((await reporter('/profile/report',report)).status,429)
  for(let i=0;i<2;i++)await owner('/monitor/fault',{area:'home',kind:'script'})
  assert.equal((await owner('/monitor/fault',{area:'unknown',kind:'script'})).status,400)
  assert.equal((await mod('/admin/stats')).incidents[0].hits,1)
})
test('Thưởng mùa chỉ tính thắng có đối thủ và không cộng hai lần',async t=>{
  const {db,join}=await setup(t), player=await join('Minh Lan')
  const record=require('./results').recorder(db)
  for(const src of ['caro','chess','xiangqi']){
    record(src,'win',{id:player.id,name:'Minh Lan'},1,true,Date.now())
    record(src,'win',{id:'user:Minh Anh',name:'Minh Anh'},-1,true,Date.now())
  }
  const data=await player('/hub/events')
  assert.equal(data.season.progress,3)
  assert.ok(data.added>=8)
  assert.equal((await player('/hub/events')).added,0)
  const events=require('./events')(db)
  const next=events(player.id,data.season.end,false)
  assert.notEqual(next.season.title,data.season.title)
  assert.equal(next.season.start,data.season.end)
  assert.equal(next.season.progress,0)
  assert.equal(new Date(next.season.start+25200000).getUTCHours(),0)
})
test('Tỷ lệ quay lại dùng cùng trò, đúng ngày và loại ngày chưa đủ thời gian theo dõi',async t=>{
  const {db,manage}=await setup(t)
  const manager=manage('Quản trị')
  db.prepare('INSERT INTO admins VALUES(?)').run('Quản trị')
  const {GAME_IDS,dayStart}=require('../../frontend/src/progress.mjs')
  const day=86400000,start=dayStart(Date.now())-14*day
  const add=db.prepare('INSERT INTO game_results VALUES(?,?,?,?,1,0,?)')
  for(const src of GAME_IDS){
    for(const d of [0,1,7])add.run(src,'a'+d,'a','A',start+d*day)
    add.run(src,'second','a','A',start+day-1)
    add.run(src,'b','b','B',start+6*day)
    add.run(src,'late','c','C',start+7*day)
    add.run(src,'today','b','B',start+14*day)
  }
  add.run('stars','last','b','B',start+14*day-1)
  const result=await manager('/admin/stats')
  assert.equal(result.baseline,start)
  assert.equal(result.retention.length,GAME_IDS.length)
  for(const row of result.retention){
    assert.deepEqual(row,{src:row.src,players:2,replay:1,tomorrow:1,week:row.src==='stars'?2:1})
  }
})
