// Phần chung của cả trang: hồ sơ, nhiệm vụ, bạn bè, lời mời và phòng đang chờ người.
const { randomInt } = require('node:crypto')
const { DAILY, GAMES, dayOf, levelOf, roomLink, weekStart } = require('../../frontend/src/progress.mjs')
const { fold } = require('../core/nick')
const plays = require('./plays')
const who = require('../core/who')
const ONLINE = 50000, WAITING = 60000, INVITE = 300000, MAX_FRIENDS = 100

module.exports = function hub(db, clock = Date.now) {
  const stars = require('./stars')(db)
  require('../core/nick')(db)
  db.exec(`
    CREATE TABLE IF NOT EXISTS people (player TEXT PRIMARY KEY, name TEXT NOT NULL, code TEXT NOT NULL UNIQUE, seen INTEGER NOT NULL, place TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS friends (sender TEXT NOT NULL, target TEXT NOT NULL, ok INTEGER NOT NULL, time INTEGER NOT NULL, PRIMARY KEY(sender,target));
    CREATE INDEX IF NOT EXISTS friend_target ON friends(target);
    CREATE TABLE IF NOT EXISTS invites (id INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL, target TEXT NOT NULL, path TEXT NOT NULL, title TEXT NOT NULL, time INTEGER NOT NULL, UNIQUE(sender,target));
  `)
  const person = db.prepare('SELECT * FROM people WHERE player=?')
  const byCode = db.prepare('SELECT * FROM people WHERE code=?')
  const member = db.prepare("SELECT * FROM people WHERE player=coalesce((SELECT player FROM profiles WHERE key=?2),'user:'||?1)")
  const meet = db.prepare('INSERT INTO people VALUES(?,?,?,?,?)')
  const seen = db.prepare('UPDATE people SET name=?,seen=?,place=? WHERE player=?')
  const link = db.prepare('SELECT * FROM friends WHERE (sender=?1 AND target=?2) OR (sender=?2 AND target=?1)')
  const ask = db.prepare('INSERT INTO friends VALUES(?,?,0,?)')
  const accept = db.prepare('UPDATE friends SET ok=1,time=? WHERE sender=? AND target=?')
  const part = db.prepare('DELETE FROM friends WHERE (sender=?1 AND target=?2) OR (sender=?2 AND target=?1)')
  const circle = db.prepare(`SELECT p.*,f.ok,f.sender=?1 AS sent FROM friends f JOIN people p ON p.player=CASE WHEN f.sender=?1 THEN f.target ELSE f.sender END
    WHERE f.sender=?1 OR f.target=?1 ORDER BY f.ok,p.seen DESC,p.name`)
  const circleSize = db.prepare('SELECT count(*) AS n FROM friends WHERE sender=?1 OR target=?1')
  const send1 = db.prepare('INSERT OR REPLACE INTO invites(sender,target,path,title,time) VALUES(?,?,?,?,?)')
  const inbox = db.prepare('SELECT i.id,i.path,i.title,p.name FROM invites i JOIN people p ON p.player=i.sender WHERE i.target=? AND i.time>? ORDER BY i.id')
  const clear = db.prepare('DELETE FROM invites WHERE target=? AND id=?')
  const expire = db.prepare('DELETE FROM invites WHERE time<=?')
  const nameOf = db.prepare('SELECT name FROM people WHERE player=?')
  const all = plays(db) // Tạo view `plays` cho các câu truy vấn bên dưới.
  const objectives = require('./missions')(db)
  const events = require('./events')(db)
  const lastName = db.prepare("SELECT name FROM plays WHERE player=? AND name<>'' ORDER BY finished DESC LIMIT 1")
  // Cùng một mã ván trong hai dòng nghĩa là hai người đã gặp nhau.
  const versus = db.prepare(`SELECT coalesce(sum(a.res>b.res),0) AS won,coalesce(sum(a.res<b.res),0) AS lost,coalesce(sum(a.res=b.res),0) AS even
    FROM plays a JOIN plays b ON a.src=b.src AND a.game=b.game WHERE a.player=? AND b.player=? AND a.online AND b.online`)

  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name))
  const lists = Object.entries({
    ship: ['ship_rooms', 'open=1', r => [r.names[0], 1, 2, r.players]],
    chess: ['chess_rooms', "json_extract(state,'$.open')=1", r => [r.players[0].name, 1, 2, r.players]],
    xiangqi: ['xiangqi_rooms', "json_extract(state,'$.open')=1", r => [r.players[0].name, 1, 2, r.players]],
    ludo: ['ludo_rooms', "public=1 AND json_extract(state,'$.phase')='lobby'", r => [r.slots.find(p => !p.bot && !p.left)?.name, r.slots.length, r.settings.capacity, r.slots]],
    chain: ['chain_rooms', "json_extract(state,'$.privateRoom')=0 AND json_extract(state,'$.game') IS NULL", r => [r.slots[r.host]?.name, r.slots.length, r.capacity, r.slots]]
  }).filter(([, [table]]) => tables.has(table)).map(([game, [table, test, read]]) => ({ game, read,
    find: db.prepare(`SELECT code,state FROM ${table} WHERE ${test} AND updated>? ORDER BY updated DESC LIMIT 12`) }))
  const waiting = (id, now) => lists.flatMap(({ game, read, find }) => find.all(now - (game === 'chain' ? 600000 : WAITING)).flatMap(({ code, state }) => {
    const [name, count, capacity, people] = read(JSON.parse(state))
    return name && count < capacity && !people.some(p => p?.id === id) ? [{ game, code, name, count, capacity, path: roomLink(game, code) }] : []
  })).slice(0, 8)

  function visit({ id, name }, now, place) {
    let row = person.get(id)
    if (!row) {
      let code
      do { code = String(randomInt(100000, 1000000)) } while (byCode.get(code))
      meet.run(id, name, code, now, place || '')
      return person.get(id)
    }
    if (place !== undefined || now - row.seen > 10000) seen.run(name, now, place ?? row.place, id)
    return person.get(id)
  }

  function profile(id, now) {
    const goals = objectives(id, now)
    all.rewardStreak(id, now)
    const friendCount = circle.all(id).filter(r => r.ok).length
    const badges = all.achievements(id, now, friendCount)
    const next = badges.filter(b=>b.game && b.kind!=='days' && !b.done && b.value>0)
      .sort((a,b)=>(a.goal-a.value)-(b.goal-b.value))[0]
    const season = all.seasonRank(id, now)
    const xp = all.xp(id)
    return { xp, ...levelOf(xp), stars: stars(id), streak: all.streak(id, now), playedToday: all.playedToday(id, now),
      achievements: { done: badges.filter(b => b.done).length, total: badges.length },
      season: { label: season.current.label, rp: season.current.rp, tier: season.current.tier },
      missions: goals.daily.tasks, goals, next }
  }
  const friendsOf = (id, now) => circle.all(id).map(row => ({
    code: row.code, name: row.name, guest: !row.player.startsWith('user:'), ok: Boolean(row.ok), sent: Boolean(row.sent),
    ...(row.ok ? { online: now - row.seen < ONLINE, place: row.place, level: levelOf(all.xp(row.player)).level, versus: versus.get(id, row.player) } : {})
  }))

  function run(action, body, me) {
    const fail = (error, status = 409) => [{ error }, status]
    const now = clock(), { id } = me
    const place = body.place === undefined ? undefined : typeof body.place === 'string' && body.place.length <= 30 ? body.place : ''
    const mine = visit(me, now, place)
    if (action === 'events' || action === 'checkin')
      return [{...events(id,now,action==='checkin'),stars:stars(id)}]
    if (action === 'pulse') {
      const friends=circle.all(id)
      const brief=f=>({name:f.name,code:f.code})
      return [{invites:inbox.all(id,now-INVITE),asks:friends.filter(f=>!f.ok&&!f.sent).map(brief),
        online:friends.filter(f=>f.ok && now-f.seen<ONLINE).map(brief)}]
    }
    if (action === 'home') {
      const day = dayOf(now)
      return [{ profile: profile(id, now), rooms: waiting(id, now),
        friends: friendsOf(id, now).filter(f => f.online).slice(0, 8),
        daily: Object.keys(DAILY).map(kind => ({ kind, done: earnedRun(id, day, kind) })),
        top: all.top(weekStart(now), id).map(({ player, xp, position }) => ({ name: nameOf.get(player)?.name || lastName.get(player)?.name || 'Người chơi',
          guest: !player.startsWith('user:'), mine: player === id, xp, position })) }]
    }
    if (action === 'friends') return [{ code: mine.code, friends: friendsOf(id, now) }]
    if (action === 'add') {
      const text = typeof body.friend === 'string' ? body.friend.trim() : ''
      const other = /^\d{6}$/.test(text) ? byCode.get(text) : member.get(text, fold(text))
      if (!other) return fail('Không tìm thấy người này. Hãy nhập mã bạn bè 6 số hoặc đúng tên hiển thị.', 404)
      if (other.player === id) return fail('Đây là mã của chính bạn.')
      const old = link.get(id, other.player)
      if (old?.ok) return fail(other.name + ' đã là bạn của bạn.')
      if (old?.sender === id) return fail('Bạn đã gửi lời mời kết bạn cho ' + other.name + '.')
      if (old) accept.run(now, other.player, id)
      else {
        if (circleSize.get(id).n >= MAX_FRIENDS || circleSize.get(other.player).n >= MAX_FRIENDS) return fail('Danh sách bạn bè đã đầy.')
        ask.run(id, other.player, now)
      }
      return [{ code: mine.code, friends: friendsOf(id, now), notice: old ? 'Hai bạn đã là bạn bè!' : 'Đã gửi lời mời kết bạn cho ' + other.name + '.' }]
    }
    const other = typeof body.friend === 'string' && byCode.get(body.friend)
    const tie = other && link.get(id, other.player)
    if (action === 'accept' || action === 'remove') {
      if (!tie || (action === 'accept' && tie.target !== id)) return fail('Lời mời kết bạn không còn.', 404)
      if (action === 'accept') accept.run(now, other.player, id)
      else part.run(id, other.player)
      return [{ code: mine.code, friends: friendsOf(id, now) }]
    }
    if (action === 'invite') {
      if (!tie?.ok) return fail('Chỉ mời được người trong danh sách bạn bè.', 403)
      if (typeof body.room !== 'string' || !(body.game === 'guess' ? /^\d{8}$/ : /^[0-9A-Z]{6}$/).test(body.room)) return fail('Mã phòng không hợp lệ.', 400)
      const party = body.game === 'party'
      if (!party && (!Object.hasOwn(GAMES, body.game) || ['daily', 'memory', 'mines', 'stars', 'link', 'sokoban', 'sudoku', 'danhchuyen', 'dacau', 'nemlon', 'covay', 'xidach', 'dicewars', 'deckrogue', 'watersort', 'rushhour', 'mahjong', 'flowfree', 'basketball', 'breakout', 'pinball', 'crossword'].includes(body.game))) return fail('Trò chơi không hợp lệ.', 400)
      expire.run(now - INVITE)
      send1.run(id, other.player, party ? '/dem-hoi?phong=' + body.room : roomLink(body.game, body.room), party ? 'Đêm hội' : GAMES[body.game].name, now)
      return [{ sent: true }]
    }
    if (action === 'dismiss') { clear.run(id, Number(body.id) || 0); return [{}] }
    return fail('Yêu cầu không hợp lệ.', 400)
  }
  const doneRun = tables.has('daily_runs') && db.prepare('SELECT finished FROM daily_runs WHERE player=? AND day=? AND kind=?')
  const earnedRun = (...key) => Boolean(doneRun && doneRun.get(...key)?.finished)

  return Object.assign((action, body, member, send, guest) => {
    const me = who(body, member, guest)
    if (me.error) return send({ error: me.error }, me.status)
    db.exec('BEGIN IMMEDIATE')
    let reply
    try { reply = run(action, body, me); db.exec('COMMIT') } catch (err) { db.exec('ROLLBACK'); throw err }
    return send(...reply)
  }, { visit, objectives })
}
