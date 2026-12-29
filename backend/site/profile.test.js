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
  const me = async cookie => (await fetch(base + '/me', { headers: { cookie } })).json()
  return { db, post, join, me }
}
const save = (newName, more) => ({ newName, avatar: '3-1', bio: '', ...more })

test('Ghim huy hiệu đã mở, không sửa trang người khác và không nhận sao hai lần', async t => {
  const {join}=await setup(t)
  const an=await join('Anh An'), bo=await join('Anh Bo')
  assert.equal((await an('/profile/pin',{badge:'first_win'})).status,403)
  await an('/results/finish',{src:'stars',game:'winning-game',res:1})
  const view=await an('/profile/view')
  const pin=await an('/profile/pin',{badge:'first_win'})
  assert.equal(pin.badge,'first_win')
  assert.equal(pin.stars,view.stars)
  const other=await bo('/profile/view',{code:view.code})
  assert.equal(other.badge,'first_win')
  assert.equal(other.goals,undefined)
  assert.equal((await bo('/profile/pin',{code:view.code,badge:''})).status,403)
  assert.equal((await an('/profile/pin',{badge:''})).badge,'')
})

test('Kết quả cùng máy đồng bộ XP, lịch sử, chống ghi trùng và tách người chơi', async t => {
  const { db, join } = await setup(t)
  const an = await join('An Nam'), bo = await join('Bo Bo')
  const sources = ['stars','link','mines','guess','prism','bomb','chess','marbles','mandarin','ludo','tug','rebus']
  for (const src of sources) {
    const row = { src, game: 'same-game', res: 1, online: true, xp: 999 }
    assert.equal((await an('/results/finish', row)).status, 200)
    await an('/results/finish', { ...row, res: -1 })
    const { list } = await an('/profile/history', { game: src })
    assert.deepEqual(list.map(x => [x.res,x.online]), [[1,0]])
  }
  for (const row of [{src:'fake',res:1},{src:'stars',res:99},{src:'stars',res:1,game:''}])
    assert.equal((await an('/results/finish',{game:'same-game',...row})).status,400)
  db.prepare("INSERT INTO snake_scores VALUES('s1',?,'An Nam','royale','online',680,72,5,1,?)").run(an.id,Date.now())
  const profile = await an('/profile/view')
  assert.equal(profile.xp, (sources.length+1)*30)
  assert.equal(profile.games.find(g=>g.game==='snake').games,1)
  assert.equal(profile.games.find(g=>g.game==='snake').online,1)
  assert.equal((await bo('/profile/view')).xp,0)
  await bo('/results/finish',{src:'stars',game:'same-game',res:-1})
  assert.equal((await bo('/profile/view')).xp,10)
})

test('Sảnh chung nhận mã UNO và Gameshow, giữ kín mã riêng', async t => {
  const { join } = await setup(t)
  const an = await join('An Nam'), bo = await join('Bo Bo')
  for (const [api, game] of [['prism','prism'],['wordshow','guess']]) {
    const room = await an('/'+api+'/create',{ mode:'bomb' })
    const lookup = await bo('/lounge/code',{code:room.code})
    assert.equal(lookup.game,game)
    assert.ok(!(await bo('/lounge/rooms')).waiting.some(r=>r.code===room.code))
    const open = await an('/'+api+'/create',{ mode:'bomb', public:true })
    assert.ok((await bo('/lounge/rooms')).waiting.some(r=>r.code===open.code && r.game===game))
    assert.equal((await bo('/'+api+'/join',{code:open.code})).status,200)
  }
})

test('đổi tên hiển thị: giữ điểm, đổi tên ở phòng và bảng xếp hạng', async t => {
  const { db, join, me } = await setup(t), an = await join('An Nam')
  db.prepare("INSERT INTO tug_scores VALUES('v1',?,'An Nam',1,1000),('v1','guest:x','Khách',-1,1000)").run(an.id)
  const saved = await an('/profile/save', save('Sóc Nâu', { bio: ' Chào ' }))
  assert.deepEqual([saved.status, saved.name, saved.bio, saved.avatar], [200, 'Sóc Nâu', 'Chào', '3-1'])
  assert.deepEqual([saved.joined, saved.games[0].game, saved.games[0].wins], [1000, 'tug', 1])
  assert.deepEqual(db.prepare('SELECT name FROM tug_scores ORDER BY name').all().map(r => r.name), ['Khách', 'Sóc Nâu'])
  const { code } = await an('/caro/create', { open: true })
  assert.match(db.prepare('SELECT state FROM caro_rooms WHERE code=?').get(code).state, /"Sóc Nâu"/)
  assert.equal((await me(an.cookie)).nick, 'Sóc Nâu') // Mở lại trang vẫn còn tên đã đổi.
  const back = await an('/profile/save', save('An Nam'))
  assert.equal(back.name, 'An Nam')
  assert.equal(db.prepare('SELECT nick FROM profiles').get().nick, null)
})

test('không lấy được tên của người khác', async t => {
  const { db, join } = await setup(t), an = await join('An Nam'), bo = await join('Bo Bo')
  // Tên của tài khoản cũ vẫn được giữ.
  db.prepare("INSERT INTO users VALUES('chủ cũ','Chủ Cũ','',NULL)").run()
  assert.equal((await an('/profile/save', save('CHỦ CŨ'))).status, 409)
  assert.equal((await an('/profile/save', save('Sóc Nâu'))).status, 200)
  assert.equal((await bo('/profile/save', save('sóc nâu'))).status, 409)
  for (const bad of [save('ab'), save('a'.repeat(21)), save('An\u200bNam'), save('Tên Mới', { avatar: '99-1' }), save('Tên Mới', { bio: 'a'.repeat(121) })])
    assert.equal((await an('/profile/save', bad)).status, 400)
  // Tên hiển thị do trình duyệt tự gửi bị bỏ qua.
  assert.equal((await bo('/profile/view', { nick: 'Sóc Nâu' })).name, 'Bo Bo')
})

test('xem người khác, thích, kết bạn và lịch sử', async t => {
  const { db, join, post } = await setup(t), an = await join('An Nam'), bo = await join('Bo Bo')
  const mine = await an('/profile/view')
  await bo('/profile/view')
  await an('/profile/save', save('Sóc Nâu'))
  db.prepare("INSERT INTO tug_scores VALUES('v1',?,'Sóc Nâu',-1,1000),('v1',?,'Bo Bo',1,1000)").run(an.id, bo.id)
  const seen = await bo('/profile/view', { code: mine.code })
  assert.deepEqual([seen.mine, seen.name, seen.likes, seen.tie], [false, 'Sóc Nâu', 0, null])
  assert.ok(!JSON.stringify(seen).includes(an.id.slice(6))) // Không lộ mã trong cookie.
  await bo('/profile/like', { code: mine.code, on: true })
  assert.deepEqual((({ likes, liked }) => [likes, liked])(await bo('/profile/like', { code: mine.code, on: true })), [1, true])
  assert.equal((await an('/profile/like', { code: mine.code, on: true })).status, 409)
  assert.equal((await bo('/hub/add', { friend: 'sóc nâu' })).status, 200)
  assert.equal((await an('/profile/view')).friends, 0)
  await an('/hub/accept', { friend: (await bo('/profile/view')).code })
  const people = await an('/profile/people')
  assert.deepEqual([people.friends[0].name, people.fans[0].name], ['Bo Bo', 'Bo Bo'])
  assert.deepEqual((await an('/profile/history', { game: 'tug' })).list, [{ res: -1, online: 1, finished: 1000, rivals: 'Bo Bo' }])
  assert.equal((await bo('/profile/history', { game: 'tug', code: mine.code })).list[0].rivals, '')
  assert.equal((await bo('/profile/like', { code: mine.code, on: false })).likes, 0)
  assert.equal((await bo('/profile/view', { code: '1' })).status, 404)
  const guest = await post('/profile/view', { name: 'Gấu Mây 123', type: 'guest' })
  assert.deepEqual([guest.status, guest.guest, guest.name], [200, true, 'Gấu Mây 123'])
  assert.equal((await post('/profile/save', { name: 'Gấu Mây 123', type: 'guest', ...save('Tên Mới') }, guest.cookie)).name, 'Tên Mới')
})

test('avatar tự vẽ: lưu được, người khác thấy, vẫn kiểm tra khung và nội dung', async t => {
  const { join } = await setup(t), an = await join('An Nam'), bo = await join('Bo Bo')
  const pixels = 'k' + '.'.repeat(254) + 'a', mine = await an('/profile/save', save('An Nam', { avatar: `px:${pixels}-0` }))
  assert.deepEqual([mine.status, mine.avatar], [200, `px:${pixels}-0`])
  assert.equal((await bo('/profile/view', { code: mine.code })).avatar, `px:${pixels}-0`)
  assert.equal((await an('/profile/save', save('An Nam', { avatar: `px:${pixels}-1` }))).status, 403)
  for (const avatar of [`px:${'.'.repeat(256)}-0`, `px:${pixels}z-0`, `px:${'<'.repeat(256)}-0`])
    assert.equal((await an('/profile/save', save('An Nam', { avatar }))).status, 400)
})

test('thành tích xuyên game: tự tính, cộng sao một lần và mở khóa khung ảnh đại diện', async t => {
  const { join } = await setup(t), an = await join('An Nam')
  // Ban đầu 0 sao: không được chọn khung cần 5 sao.
  assert.equal((await an('/profile/save', save('An Nam', { avatar: '3-1-1' }))).status, 403)
  assert.equal((await an('/profile/save', save('An Nam', { avatar: '3-1-0' }))).status, 200)
  // Thắng 10 ván trên 8 trò khác nhau để mở first_win (+1), wins_10 (+2), explorer_3 (+1), explorer_8 (+2) = 6 sao.
  const games = ['stars', 'link', 'mines', 'guess', 'prism', 'bomb', 'chess', 'marbles']
  for (let i = 0; i < 10; i++) {
    assert.equal((await an('/results/finish', { src: games[i % games.length], game: 'match-test-' + i, res: 1 })).status, 200)
  }
  const view1 = await an('/profile/view'), view2 = await an('/profile/view')
  const doneIds = view1.achievements.filter(a => a.done).map(a => a.id)
  assert.ok(doneIds.includes('first_win') && doneIds.includes('wins_10') && doneIds.includes('explorer_3') && doneIds.includes('explorer_8'))
  assert.ok(view1.stars >= 6)
  assert.equal(view1.stars, view2.stars) // Không cộng trùng sao.
  // Đủ 5 sao -> chọn được khung 1 (Vàng rực), chưa đủ 15 sao -> bị chặn khung 2.
  assert.equal((await an('/profile/save', save('An Nam', { avatar: '3-1-1' }))).avatar, '3-1-1')
  assert.equal((await an('/profile/save', save('An Nam', { avatar: '3-1-2' }))).status, 403)
})

test('đấu hạng và mùa giải: tính RP online, lên bậc và thưởng sao mùa trước', async t => {
  const { db, join } = await setup(t), an = await join('An Nam'), now = Date.now()
  const { prevSeasonOf } = require('../../frontend/src/progress.mjs')
  const prev = prevSeasonOf(now)
  // 3 trận thắng online mùa trước (75 RP -> Bạc, thưởng 2 sao) + 3 trận thắng online mùa này (75 RP -> Bạc).
  for (let i = 0; i < 3; i++) {
    db.prepare('INSERT INTO game_results VALUES(?,?,?,?,?,?,?)').run('prism', 'prev-' + i, an.id, 'An Nam', 1, 1, prev.start + 10000 + i)
    db.prepare('INSERT INTO game_results VALUES(?,?,?,?,?,?,?)').run('prism', 'cur-' + i, an.id, 'An Nam', 1, 1, now - 1000 - i)
  }
  const v1 = await an('/profile/view'), v2 = await an('/profile/view')
  assert.equal(v1.season.current.rp, 75)
  assert.equal(v1.season.current.tier.id, 'silver')
  assert.equal(v1.season.previous.tier.id, 'silver')
  const store=await an('/profile/shop')
  assert.equal(store.items.filter(i=>i.id.startsWith('cup-')).length,2)
  const item='cup-'+v1.season.current.id
  assert.equal((await an('/profile/equip',{item})).wearing.id,item)
  assert.equal(v1.stars, v2.stars) // Thưởng mùa trước chỉ cộng 1 lần.
  assert.ok(v1.stars >= 2)
})

test('Mua đồ trừ sao đúng một lần, bảo toàn sao tích lũy và kho cá nhân',async t=>{
  const {db,join}=await setup(t)
  const an=await join('Minh An'),bo=await join('Minh Bo')
  const {code}=await an('/profile/view')
  assert.equal((await an('/profile/buy',{item:'leaf',price:0})).status,403)
  for(let n=0;n<5;n++) db.prepare('INSERT INTO site_stars VALUES(?,?,?)').run(an.id,1,'gift'+n)
  const buy=()=>an('/profile/buy',{item:'leaf',price:0})
  const [one,two]=await Promise.all([buy(),buy()])
  assert.equal(one.balance,3)
  assert.equal(two.balance,3)
  assert.equal(one.stars,5)
  assert.equal((await bo('/profile/view',{code})).wearing.id,'leaf')
  assert.equal((await bo('/profile/equip',{item:'leaf'})).status,403)
  assert.equal((await an('/profile/buy',{item:'wave'})).status,403)
  assert.equal((await an('/profile/equip',{item:''})).wearing,undefined)
  assert.equal((await an('/profile/equip',{item:'leaf'})).balance,3)
})

test('Huy hiệu mỗi trò, số dư riêng tư và gợi ý trên trang chủ dùng cùng tiến độ',async t=>{
  const {join}=await setup(t)
  const me=await join('Minh Hoa'),other=await join('Minh Son')
  const add=n=>me('/results/finish',{game:'profile-game-'+n,src:'mines',res:1})
  await add(1)
  await add(1)
  await add(2)
  const home=(await me('/hub/home')).profile
  assert.equal(home.next.id,'game_mines_games')
  assert.equal(home.next.value,2)
  const pin=()=>me('/profile/pin',{badge:'game_mines_games'})
  assert.equal((await pin()).status,403)
  await add(3)
  const first=await pin()
  assert.equal(first.badge,'game_mines_games')
  assert.equal(first.stars,(await me('/hub/home')).profile.stars)
  const bought=await me('/profile/buy',{item:'leaf'})
  const view=await me('/profile/view')
  assert.equal(view.balance,bought.balance)
  assert.equal(view.balance,first.stars-2)
  assert.equal(view.stars,first.stars)
  assert.equal((await other('/profile/view',{code:view.code})).balance,undefined)
})
