// Đêm hội: một nhóm chơi 3–5 trò liên tiếp. Kết quả lấy từ phòng chơi thật nên không ai tự khai điểm.
const { randomInt } = require('node:crypto')
const { PARTY_GAMES, PARTY_POINTS, dayOf, roomLink } = require('../../frontend/src/progress.mjs')
const plays = require('./plays')
const who = require('../core/who')
const HOUR = 3600000, AWAY = 20000, MAX = 8

module.exports = function party(db, clock = Date.now) {
  db.exec('CREATE TABLE IF NOT EXISTS parties (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL)')
  const get = db.prepare('SELECT state FROM parties WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO parties VALUES(?,?,?)')
  const expire = db.prepare('DELETE FROM parties WHERE updated<=?')
  const total = db.prepare('SELECT count(*) AS n FROM parties')
  require('./stars')(db)
  const award = db.prepare('INSERT OR IGNORE INTO site_stars VALUES(?,?,?)')
  plays(db)
  const results = db.prepare('SELECT game,player,res,finished FROM plays WHERE src=? AND online AND finished>=? AND player IN (SELECT value FROM json_each(?)) ORDER BY finished,game')

  // Chia bàn cho một vòng. Trò hai người xếp vòng tròn để ít gặp lại người cũ.
  function seat(game, ids, round) {
    if (['chain', 'tug', 'rebus', 'prism'].includes(game)) return [ids]
    if (['ludo', 'bomb'].includes(game)) {
      const tables = Array.from({ length: Math.ceil(ids.length / 4) }, () => [])
      ids.forEach((id, i) => tables[i % tables.length].push(id))
      return tables
    }
    const ring = ids.length % 2 ? [...ids, null] : [...ids], n = ring.length
    const [first, ...rest] = ring, turn = round % (n - 1)
    const spun = [first, ...rest.slice(turn), ...rest.slice(0, turn)]
    return spun.slice(0, n / 2).map((id, i) => [id, spun[n - 1 - i]].filter(Boolean))
  }
  function open(room, now) {
    const ids = room.members.filter(m => !m.left).map(m => m.id)
    room.rounds.push({ game: room.plan[room.rounds.length], since: now, tables: seat(room.plan[room.rounds.length], ids, room.rounds.length)
      .map(ids => ({ ids, code: null, points: ids.length < 2 ? { [ids[0]]: PARTY_POINTS.bye } : null })) })
  }
  // `force`: chủ hội sang vòng khi có người không vào bàn, tính ván có ít nhất hai người của bàn.
  function collect(room, force) {
    const round = room.rounds.at(-1)
    if (room.phase !== 'play' || !round) return false
    let changed = false
    for (const table of round.tables.filter(t => !t.points)) {
      const games = Map.groupBy(results.all(round.game, round.since, JSON.stringify(table.ids)), row => row.game)
      const rows = [...games.values()].find(rows => rows.length === table.ids.length) || (force && [...games.values()].find(rows => rows.length > 1))
      if (!rows && !force) continue
      const many = ['ludo', 'chain', 'tug', 'rebus', 'bomb', 'prism'].includes(round.game)
      table.points = Object.fromEntries(table.ids.map(id => {
        const row = rows && rows.find(r => r.player === id)
        return [id, !row ? 0 : row.res === 1 ? PARTY_POINTS.win : row.res === 0 || many ? PARTY_POINTS.draw : 0]
      }))
      changed = true
    }
    return changed
  }
  const totals = room => room.members.map(m => room.rounds.reduce((sum, round) => sum + round.tables.reduce((n, t) => n + (t.points?.[m.id] || 0), 0), 0))
  const winCounts = room => room.members.map(m => room.rounds.reduce((sum, round) => sum + round.tables.reduce((n, t) => n + (t.points?.[m.id] === PARTY_POINTS.win ? 1 : 0), 0), 0))

  function view(room, id, now) {
    const index = key => room.members.findIndex(m => m.id === key), points = totals(room), wins = winCounts(room)
    const best = Math.max(...points)
    return { code: room.code, phase: room.phase, plan: room.plan, me: index(id), host: index(room.host), version: room.version,
      members: room.members.map((m, i) => ({ name: m.name, guest: !m.id.startsWith('user:'), left: Boolean(m.left), away: !m.left && now - m.seen > AWAY, points: points[i], wins: wins[i] })),
      champions: room.phase === 'done' && best > 0 ? points.flatMap((p, i) => p === best ? [i] : []) : [],
      rounds: room.rounds.map(round => ({ game: round.game, tables: round.tables.map(t => ({ seats: t.ids.map(index), path: t.code && roomLink(round.game, t.code),
        points: t.points && t.ids.map(key => t.points[key]) })) })) }
  }

  function run(action, body, { id, name }) {
    const fail = (error, status = 409) => [{ error }, status]
    const now = clock()
    if (action === 'create') {
      expire.run(now - 6 * HOUR)
      if (total.get().n >= 500) return fail('Máy chủ đang đầy phòng.')
      let code
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      const room = { code, phase: 'lobby', host: id, members: [{ id, name, seen: now }], plan: ['caro', 'ship', 'chain'], rounds: [], version: 0 }
      store.run(code, JSON.stringify(room), now)
      return [view(room, id, now)]
    }
    const row = typeof body.code === 'string' && get.get(body.code, now - 6 * HOUR)
    if (!row) return fail('Không tìm thấy Đêm hội này. Kiểm tra lại mã.', 404)
    const room = JSON.parse(row.state)
    let me = room.members.find(m => m.id === id), error = '', status = 409, changed = false
    const hostNeeded = () => { if (room.host !== id) { error = 'Chỉ chủ hội được làm việc này.'; status = 403 } return !error }
    if (action === 'join') {
      if (!me || me.left) {
        if (room.phase !== 'lobby') return fail('Đêm hội đã bắt đầu.')
        if (room.members.length >= MAX) return fail('Đêm hội đã đủ ' + MAX + ' người.')
        room.members.push(me = { id, name, seen: now })
        changed = true
      }
    }
    if (!me || me.left) return fail('Bạn không ở trong Đêm hội này.', 403)
    if (now - me.seen > 5000 || me.name !== name) { me.seen = now; me.name = name; store.run(room.code, JSON.stringify(room), now) }
    changed = collect(room) || changed
    const round = room.rounds.at(-1)
    if (action === 'plan' && hostNeeded()) {
      if (room.phase !== 'lobby') error = 'Đêm hội đã bắt đầu.'
      else if (!Array.isArray(body.plan) || body.plan.length < 3 || body.plan.length > 5 || !body.plan.every(g => PARTY_GAMES.includes(g))) { error = 'Hãy chọn từ 3 đến 5 trò.'; status = 400 }
      else { room.plan = body.plan; changed = true }
    } else if (action === 'start' && hostNeeded()) {
      if (room.phase !== 'lobby') error = 'Đêm hội đã bắt đầu.'
      else if (room.members.length < 2) error = 'Cần ít nhất hai người.'
      else { room.phase = 'play'; open(room, now); changed = true }
    } else if (action === 'open') {
      const table = room.phase === 'play' && round.tables.find(t => t.ids.includes(id))
      if (!table || table.points) error = 'Bàn này đã xong.'
      else if (body.round !== room.rounds.length - 1) error = 'Đêm hội đã sang vòng khác.'
      else if (typeof body.room !== 'string' || !/^[0-9A-Z]{6}$/.test(body.room)) { error = 'Mã phòng không hợp lệ.'; status = 400 }
      // Người đến sau vào bàn đã mở. Chỉ đổi mã khi chính người mở báo phòng cũ đã đóng.
      else if (!table.code || body.replace === table.code) { table.code = body.room; changed = true }
    } else if (action === 'next' && hostNeeded()) {
      if (room.phase !== 'play' || body.round !== room.rounds.length - 1) error = 'Vòng này đã kết thúc.'
      else {
        collect(room, true)
        if (room.rounds.length < room.plan.length && room.members.filter(m => !m.left).length > 1) open(room, now)
        else {
          room.phase = 'done'
          const points = totals(room), best = Math.max(...points)
          room.members.forEach((m, i) => { if (best > 0 && points[i] === best) award.run(m.id, dayOf(now), 'party') })
        }
        changed = true
      }
    } else if (action === 'restart' && hostNeeded()) {
      if (room.phase !== 'done') error = 'Đêm hội chưa kết thúc.'
      else {
        room.phase = 'lobby'
        room.rounds = []
        room.members = room.members.filter(m => !m.left)
        changed = true
      }
    } else if (action === 'leave') {
      if (room.phase === 'lobby') room.members = room.members.filter(m => m !== me)
      else me.left = true
      const rest = room.members.filter(m => !m.left)
      if (!rest.length) { db.prepare('DELETE FROM parties WHERE code=?').run(room.code); return [{ left: true }] }
      if (room.host === id) room.host = rest[0].id
      changed = true
    } else if (!['join', 'state', 'plan', 'start', 'next', 'restart'].includes(action)) { error = 'Yêu cầu không hợp lệ.'; status = 400 }
    if (changed) { room.version++; store.run(room.code, JSON.stringify(room), now) }
    if (action === 'leave') return [{ left: true }]
    return error ? fail(error, status) : [view(room, id, now)]
  }

  return (action, body, member, send, guest) => {
    const me = who(body, member, guest)
    if (me.error) return send({ error: me.error }, me.status)
    db.exec('BEGIN IMMEDIATE')
    let reply
    try { reply = run(action, body, me); db.exec('COMMIT') } catch (err) { db.exec('ROLLBACK'); throw err }
    return send(...reply)
  }
}
