// Phòng Bắn cung online và bảng kỷ lục một mình. Trình duyệt chỉ gửi điểm ngắm, lực và giờ thả tên; máy chủ tự tính gió và điểm.
// Ghế chẵn thuộc bên 0, ghế lẻ thuộc bên 1. Phòng đấu đội có 4 ghế, ghế trống do máy bắn thay.
const { randomInt, randomUUID } = require('node:crypto')
const { RANGES, RULES, botShot, innersOf, newMatch, shoot, shooterOf } = require('../../../frontend/src/games/archery/rules.mjs')
const who = require('../../core/who')

const HOUR = 3600000
const WAITING = 20000
const LATE = 35000   // Quá giờ này mà chưa thấy mũi tên thì tính trượt.
const BOT = 3500     // Máy bắn sau mũi trước chừng này, đủ để mọi người xem xong.
const IDLE = 3       // Bỏ lỡ liền từng này mũi thì coi như rời trận.
const SENT = 6       // Số mũi gần nhất gửi kèm để trình duyệt diễn lại.
const FASTEST = 25000 // 15 mũi không thể bắn xong nhanh hơn mức này.

module.exports = function archery(db, clock = Date.now) {
  const { gear } = require('../../site/shop')(db)
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS archery_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS archery_scores (
      game TEXT NOT NULL,
      player TEXT NOT NULL,
      name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      finished INTEGER NOT NULL,
      PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS archery_player ON archery_scores(player);
    CREATE TABLE IF NOT EXISTS archery_solo (player TEXT NOT NULL, range TEXT NOT NULL, id TEXT NOT NULL, seed INTEGER NOT NULL, started INTEGER NOT NULL, PRIMARY KEY(player,range));
    CREATE TABLE IF NOT EXISTS archery_records (
      player TEXT NOT NULL,
      range TEXT NOT NULL,
      name TEXT NOT NULL,
      score INTEGER NOT NULL,
      inners INTEGER NOT NULL,
      finished INTEGER NOT NULL,
      PRIMARY KEY(player,range)
    )`)

  const get = db.prepare('SELECT state FROM archery_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO archery_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM archery_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM archery_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM archery_rooms')
  const waiting = db.prepare("SELECT code,state FROM archery_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.since')")
  const touch = db.prepare('UPDATE archery_rooms SET updated=? WHERE code=? AND updated<?')
  const record = db.prepare('INSERT OR IGNORE INTO archery_scores VALUES(?,?,?,?,?)')
  const ticket = db.prepare('INSERT OR REPLACE INTO archery_solo VALUES(?,?,?,?,?)')
  const taken = db.prepare('SELECT * FROM archery_solo WHERE player=? AND id=?')
  const used = db.prepare('DELETE FROM archery_solo WHERE player=? AND id=?')
  const beat = db.prepare(`INSERT INTO archery_records VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(player,range)
    DO UPDATE SET name=?3,score=?4,inners=?5,finished=?6 WHERE ?4>score OR (?4=score AND ?5>inners)`)
  const standing = db.prepare(`SELECT r.score,r.inners,1+(SELECT count(*) FROM archery_records o WHERE o.range=r.range AND (o.score>r.score OR (o.score=r.score AND o.inners>r.inners))) AS position
    FROM archery_records r WHERE r.player=? AND r.range=?`)

  const load = (code, now) => {
    const row = typeof code === 'string' && get.get(code, now - HOUR)
    return row ? JSON.parse(row.state) : null
  }
  const seatIn = (room, token) => typeof token === 'string' ? room.tokens.indexOf(token) : -1
  const over = room => room.game.done || room.left !== null
  const live = room => room.started && !over(room)
  const human = p => Boolean(p) && !p.bot
  const hostSeat = room => room.players.indexOf(room.players.filter(human).sort((a, b) => a.at - b.at)[0])
  // Tới giờ máy chủ phải tự bắn: máy tới lượt, hoặc người bắn đã quá giờ.
  const due = (room, now) => live(room) && now - room.since >= (room.players[shooterOf(room.game)].bot ? BOT : LATE)
  // Chỉ tính xếp hạng khi hai bên đều có người thật và không ai ngồi hai ghế.
  const ranked = room => {
    const people = room.players.filter(human)
    return room.started && new Set(people.map(p => p.id)).size === people.length && [0, 1].every(side => room.players.some((p, i) => human(p) && i % 2 === side))
  }
  const view = (room, seat) => ({
    code: room.code, token: room.tokens[seat], seat, side: seat % 2, size: room.game.size, host: hostSeat(room) === seat, boss: hostSeat(room),
    names: room.players.map(p => p && p.name), skins: room.players.map(p => p?.gear || {}), bots: room.players.map(p => Boolean(p?.bot)),
    phase: over(room) ? 'end' : room.started ? 'play' : 'lobby',
    game: room.game, log: room.log, round: room.round, again: room.again, left: room.left,
    counted: room.counted, ranked: ranked(room), version: room.version
  })

  function score(room, winner, now) {
    room.counted = ranked(room)
    if (room.counted) room.players.forEach((p, seat) => human(p) && record.run(room.round, p.id, p.name, seat % 2 === winner ? 1 : -1, now))
  }
  function deal(room, first, now) {
    const { range, rule } = room.settings
    Object.assign(room, { game: newMatch({ range, rule, seed: randomInt(1e9), first, size: room.players.length / 2 }), log: [], again: [], idle: room.players.map(() => 0), round: randomUUID(), counted: false, since: now })
  }
  function seatBot(room, seat) {
    room.players[seat] = { bot: true, name: '🤖 Máy ' + (seat + 1) }
    room.tokens[seat] = null
    room.again = room.again.filter(s => s !== seat)
  }
  function begin(room, now) {
    room.players.forEach((p, seat) => { if (!p) seatBot(room, seat) })
    Object.assign(room, { started: true, open: false })
    deal(room, 0, now)
  }
  // Rời giữa trận. Còn đồng đội thật thì máy bắn thay, không còn ai thì cả bên thua.
  function quit(room, seat, now) {
    const side = seat % 2, counts = !room.game.done && room.game.n > 1
    if (!room.game.done && room.players.some((p, i) => i !== seat && i % 2 === side && human(p))) {
      const { id, name } = room.players[seat]
      if (counts && ranked(room)) record.run(room.round, id, name, -1, now)
      return seatBot(room, seat)
    }
    if (counts) score(room, 1 - side, now)
    room.left = side
  }
  // Ghi một mũi tên. shot là null khi người bắn để hết giờ.
  function fire(room, shot, now) {
    const { game } = room, by = shooterOf(game), res = shoot(game, shot)
    if (!res) return false
    room.log = [...room.log, { n: game.n, by, shot }].slice(-SENT)
    Object.assign(room, { game: res.match, since: now })
    room.idle[by] = shot ? 0 : room.idle[by] + 1
    if (res.match.done) score(room, res.match.winner, now)
    else if (room.idle[by] >= IDLE) quit(room, by, now)
    return true
  }

  // Một mình: máy chủ phát lượt kèm mã gió, bắn xong gửi lại 15 mũi để chấm.
  function solo(action, body, me, now) {
    if (action === 'gear') return [gear(me.id)]
    if (action === 'solo') {
      if (!RANGES.some(r => r.id === body.range)) return [{ error: 'Cự ly không hợp lệ.' }, 400]
      const id = randomUUID(), seed = randomInt(1e9)
      ticket.run(me.id, body.range, id, seed, now)
      return [{ id, seed }]
    }
    const row = typeof body.id === 'string' && taken.get(me.id, body.id)
    if (!row) return [{ error: 'Lượt này đã được ghi hoặc đã bị thay bằng lượt mới.' }, 409]
    let match = newMatch({ range: row.range, rule: 'solo', seed: row.seed })
    for (const shot of Array.isArray(body.shots) ? body.shots : []) match = shot && match && shoot(match, shot)?.match
    if (!match?.done || now - row.started < FASTEST) return [{ error: 'Lượt bắn không hợp lệ.' }, 400]
    used.run(me.id, row.id)
    if (match.points[0]) beat.run(me.id, row.range, me.name, match.points[0], innersOf(match, 0), now)
    const best = standing.get(me.id, row.range)
    return [{ score: match.points[0], best: best?.score || 0, position: best?.position || null }]
  }

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body, open = false, seat
    const seats = body.team === true ? 4 : 2
    if (action === 'quick') {
      const found = waiting.all(now - WAITING).find(row => { const { players } = JSON.parse(row.state); return players.length === seats && !players.some(p => p?.id === me.id) })
      open = !found
      action = found ? 'join' : 'create'
      if (found) code = found.code
    }
    let room = action === 'create' ? null : load(code, now)
    if (action === 'create') {
      expire.run(now - HOUR)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      const settings = { range: RANGES.some(r => r.id === body.range) ? body.range : 'r70', rule: RULES.some(([id]) => id === body.rule) ? body.rule : 'set' }
      room = { code, open, lobby: open, settings, started: false, joins: 0, players: Array(seats).fill(null), tokens: Array(seats).fill(null), left: null, version: 0 }
      deal(room, 0, now)
    }
    if (!room) return fail(action === 'join' ? 'Không tìm thấy phòng. Kiểm tra lại mã.' : 'Phòng đã đóng hoặc hết hạn.', 404)

    if (action === 'create' || action === 'join') {
      seat = room.players.indexOf(null)
      if (room.started || seat < 0) return fail(room.started ? 'Trận đấu đã bắt đầu.' : 'Phòng đã đủ người.')
      room.players[seat] = { ...me, at: room.joins++, gear: gear(me.id) }
      room.tokens[seat] = randomUUID()
      // Phòng riêng đấu đội chờ chủ phòng bấm, để còn đổi đội.
      if (!room.players.includes(null)) {
        room.open = false
        if (room.players.length === 2 || room.lobby) begin(room, now)
      }
    } else seat = seatIn(room, body.token)
    if (seat < 0) return fail('Bạn không thuộc phòng này.', 403)

    if (action === 'state') {
      if (!due(room, now)) return [view(room, seat)]
      fire(room, room.players[shooterOf(room.game)].bot ? botShot(room.game, 'medium') : null, now)
      if (!room.tokens[seat]) { room.version++; store.run(room.code, JSON.stringify(room), now); return fail('Bạn bỏ lỡ 3 mũi nên máy bắn thay.', 403) }
    } else if (action === 'swap') {
      if (room.started || room.players.length !== 4 || !Number.isInteger(body.to) || room.players[body.to] !== null) return fail('Chỗ này không còn trống.')
      for (const list of [room.players, room.tokens]) { list[body.to] = list[seat]; list[seat] = null }
      seat = body.to
    } else if (action === 'start') {
      if (room.started || room.players.length !== 4 || hostSeat(room) !== seat) return fail('Chỉ chủ phòng bắt đầu được.')
      begin(room, now)
    } else if (action === 'shoot') {
      if (!live(room) || shooterOf(room.game) !== seat || body.n !== room.game.n) return fail('Chưa đến lượt bạn hoặc mũi này đã hết giờ.')
      const { shot } = body
      const clean = shot && { x: shot.x, y: shot.y, power: shot.power, t: shot.t }
      if (shot === undefined || !fire(room, clean, now)) return fail('Mũi tên không hợp lệ.', 400)
      if (!room.tokens[seat]) { room.version++; store.run(room.code, JSON.stringify(room), now); return fail('Bạn bỏ lỡ 3 mũi nên máy bắn thay.', 403) }
    } else if (action === 'again') {
      if (!room.game.done || room.left !== null) return fail('Chưa thể chơi lại lúc này.')
      if (!room.again.includes(seat)) room.again.push(seat)
      if (room.players.every((p, i) => !human(p) || room.again.includes(i))) deal(room, 1 - room.game.first, now)
    } else if (action === 'leave') {
      if (!room.started) room.players[seat] = room.tokens[seat] = null
      else if (live(room) || room.players.length === 4) {
        if (live(room)) quit(room, seat, now)
        if (room.players.length === 4 && human(room.players[seat])) seatBot(room, seat)
      }
      else if (room.left !== null) room.players = []
      else room.left = seat
      if (!room.players.some(human)) { remove.run(room.code); return [{}] }
      // Người ở lại đều đã muốn chơi tiếp thì vào ván luôn.
      if (room.started && room.game.done && room.left === null && room.players.every((p, i) => !human(p) || room.again.includes(i))) deal(room, 1 - room.game.first, now)
    } else if (!['create', 'join'].includes(action)) return fail('Yêu cầu không hợp lệ.', 400)

    room.version++
    store.run(room.code, JSON.stringify(room), now)
    return [action === 'leave' ? {} : view(room, seat)]
  }

  return (action, body, member, send, guest) => {
    const now = clock()
    if (action === 'state') {
      const room = load(body.code, now)
      if (!room) return send({ error: 'Phòng đã đóng hoặc hết hạn.' }, 404)
      const seat = seatIn(room, body.token)
      if (seat < 0) return send({ error: 'Bạn không thuộc phòng này.' }, 403)
      if (!room.started) touch.run(now, room.code, now - 3000)
      if (!due(room, now)) return send(view(room, seat))
    }
    const alone = ['gear', 'solo', 'score'].includes(action)
    let me = null
    if (alone || ['create', 'join', 'quick'].includes(action)) {
      me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
    }
    if (action === 'gear') return send(...solo(action, body, me, now))
    db.exec('BEGIN IMMEDIATE')
    let reply
    try {
      reply = (alone ? solo : run)(action, body, me, now)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    return send(...reply)
  }
}
