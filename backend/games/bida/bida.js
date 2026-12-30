// Phòng Bida 8 bóng online. Máy chủ chạy lại vật lý tất định cho mỗi cú đánh để đồng bộ công bằng.
const { randomInt, randomUUID } = require('node:crypto')
const { newMatch, simulateShot } = require('../../../frontend/src/games/bida/rules.mjs')
const who = require('../../core/who')

const HOUR = 3600000
const WAITING = 30000

module.exports = function bida(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS bida_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL)`)

  const get = db.prepare('SELECT state FROM bida_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO bida_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM bida_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM bida_rooms WHERE updated<=?')
  const waiting = db.prepare("SELECT code,state FROM bida_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.since')")

  const load = (code, now) => {
    const row = typeof code === 'string' && get.get(code, now - HOUR)
    return row ? JSON.parse(row.state) : null
  }

  const view = (room, seat) => ({
    code: room.code,
    token: room.tokens[seat],
    seat,
    names: room.players.map(p => p.name),
    game: room.game,
    lastShot: room.lastShot || null,
    again: room.again || [],
    left: room.left,
    lobby: room.lobby,
    version: room.version
  })

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body
    let open = false

    if (action === 'quick') {
      const found = waiting.all(now - WAITING).find(row => {
        const r = JSON.parse(row.state)
        return r.players.length === 1 && r.players[0].id !== me.id
      })
      if (found) {
        code = found.code
        action = 'join'
      } else {
        open = true
        action = 'create'
      }
    }

    if (action === 'create') {
      expire.run(now - HOUR)
      let newCode
      for (let i = 0; i < 10; i++) {
        const c = String(randomInt(100000, 1000000))
        if (!load(c, now)) { newCode = c; break }
      }
      if (!newCode) return fail('Không tạo được phòng', 503)
      const token = randomUUID()
      const callPocket = body?.callPocket === 'free' ? 'free' : '8ball'
      const room = {
        code: newCode,
        players: [{ id: me.id, name: me.name }],
        tokens: [token],
        open,
        lobby: true,
        since: now,
        left: null,
        again: [],
        lastShot: null,
        version: 1,
        game: newMatch({ mode: 'online', callPocket })
      }
      store.run(newCode, JSON.stringify(room), now)
      return [view(room, 0), 200]
    }

    const room = load(code, now)
    if (!room) return fail('Phòng không tồn tại hoặc đã hết hạn', 404)

    if (action === 'join') {
      const existing = room.tokens.indexOf(body?.token)
      if (existing >= 0) return [view(room, existing), 200]
      if (room.players.length >= 2) return fail('Phòng đã đủ 2 người', 409)
      if (room.left !== null) return fail('Phòng đã đóng', 410)
      const token = randomUUID()
      room.players.push({ id: me.id, name: me.name })
      room.tokens.push(token)
      room.open = false
      room.lobby = false
      room.version++
      store.run(code, JSON.stringify(room), now)
      return [view(room, 1), 200]
    }

    const seat = room.tokens.indexOf(body?.token)
    if (seat < 0) return fail('Bạn không ở trong phòng này', 403)

    if (action === 'state') {
      store.run(code, JSON.stringify(room), now)
      return [view(room, seat), 200]
    }

    if (action === 'shoot') {
      if (room.players.length < 2) return fail('Chưa có đối thủ', 409)
      if (room.left !== null) return fail('Đối thủ đã rời phòng', 410)
      if (room.game.winner !== null) return fail('Ván đã kết thúc', 409)
      if (room.game.turn !== seat) return fail('Chưa đến lượt bạn', 409)
      room.game = simulateShot(room.game, {
        angle: body.angle,
        power: body.power,
        spinX: body.spinX || 0,
        spinY: body.spinY || 0,
        placeCue: body.placeCue || null,
        calledPocket: body.calledPocket ?? null
      })
      room.version++
      room.lastShot = {
        seat,
        angle: body.angle,
        power: body.power,
        version: room.version
      }
      store.run(code, JSON.stringify(room), now)
      return [view(room, seat), 200]
    }

    if (action === 'again') {
      if (room.players.length < 2 || room.left !== null) return fail('Không thể chơi lại', 409)
      if (!room.again.includes(seat)) room.again.push(seat)
      if (room.again.length === 2) {
        room.game = newMatch({ mode: 'online', callPocket: room.game.callPocket || '8ball' })
        room.again = []
        room.lastShot = null
        room.version++
      }
      store.run(code, JSON.stringify(room), now)
      return [view(room, seat), 200]
    }

    if (action === 'leave') {
      room.left = seat
      room.open = false
      room.version++
      if (room.players.length < 2) remove.run(code)
      else store.run(code, JSON.stringify(room), now)
      return [{ ok: true }, 200]
    }

    return fail('Hành động không hợp lệ', 404)
  }

  return (action, body, member, send, guest) => {
    const me = who(db, member, guest)
    if (!me) return send({ error: 'Cần cookie khách' }, 401)
    const [data, status] = run(action, body || {}, me, clock())
    send(data, status)
  }
}
