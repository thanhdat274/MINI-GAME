// Phòng Bắn bi online. Máy chủ chạy lại vật lý tất định cho mỗi cú bắn để chống gian lận.
const { randomInt, randomUUID } = require('node:crypto')
const { newGame, simulateShot, winner } = require('../../../frontend/src/games/marbles/rules.mjs')
const who = require('../../core/who')

const HOUR = 3600000
const WAITING = 20000
const SLOW = 120000 // Đối thủ im lặng quá 2 phút thì được nhận thắng.
const SENT = 6 // Số cú bắn gần nhất gửi kèm để trình duyệt diễn lại.
const EMOTES = ['🎯', '🔥', '😱', '👏', '😅', '🤣']
const EMOTE_GAP = 1500

module.exports = function marbles(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS marbles_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS marbles_scores (
      game TEXT NOT NULL,
      player TEXT NOT NULL,
      name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      shots INTEGER NOT NULL DEFAULT 0,
      best_combo INTEGER NOT NULL DEFAULT 0,
      finished INTEGER NOT NULL,
      PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS marbles_player ON marbles_scores(player)`)

  const get = db.prepare('SELECT state FROM marbles_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO marbles_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM marbles_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM marbles_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM marbles_rooms')
  const waiting = db.prepare("SELECT code,state FROM marbles_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.since')")
  const touch = db.prepare('UPDATE marbles_rooms SET updated=? WHERE code=? AND updated<?')
  const record = db.prepare('INSERT OR IGNORE INTO marbles_scores VALUES(?,?,?,?,?,?,?)')

  const load = (code, now) => {
    const row = typeof code === 'string' && get.get(code, now - HOUR)
    return row ? JSON.parse(row.state) : null
  }
  const ranked = room => room.players.length === 2 && room.players[0].id !== room.players[1].id
  const view = (room, seat, now) => ({
    code: room.code,
    token: room.tokens[seat],
    seat,
    names: room.players.map(p => p.name),
    skins: room.skins,
    settings: room.settings,
    game: room.game,
    moves: room.moves.slice(-SENT),
    round: room.round,
    again: room.again,
    left: room.left,
    counted: room.counted,
    ranked: ranked(room),
    version: room.version,
    emote: room.emote || null,
    slowIn: Math.max(0, room.since + SLOW - now)
  })

  function score(room, outcome, now) {
    room.counted = ranked(room)
    if (room.counted) {
      room.players.forEach((p, i) => {
        const res = i ? -outcome || 0 : outcome
        const combo = room.game.bestCombo?.[i] || 0
        record.run(room.round, p.id, p.name, res, room.game.turns || 0, combo, now)
      })
    }
  }

  function start(room, first, now) {
    Object.assign(room, {
      game: newGame({
        first,
        count: room.settings.count,
        ringFoul: room.settings.ringFoul,
        obstacles: room.settings.obstacles
      }),
      moves: [],
      again: [],
      round: randomUUID(),
      counted: false,
      first,
      since: now
    })
  }

  function quit(room, seat, now) {
    if (!room.game.done && room.game.turns > 1) score(room, seat ? 1 : -1, now)
    room.left = seat
  }

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body
    let open = false
    if (action === 'quick') {
      const found = waiting.all(now - WAITING).find(row => JSON.parse(row.state).players[0].id !== me.id)
      open = !found
      action = found ? 'join' : 'create'
      if (found) code = found.code
    }
    let room = action === 'create' ? null : load(code, now)
    let seat

    if (action === 'create') {
      expire.run(now - HOUR)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      const settings = {
        count: [11, 13].includes(body.count) ? body.count : 9,
        ringFoul: body.ringFoul !== false,
        obstacles: Boolean(body.obstacles)
      }
      room = {
        code,
        open,
        lobby: open,
        settings,
        players: [],
        tokens: [],
        skins: ['jade', 'ruby'],
        left: null,
        version: 0
      }
      start(room, 0, now)
    }

    if (!room) {
      return action === 'join'
        ? fail('Không tìm thấy phòng. Kiểm tra lại mã.', 404)
        : fail('Phòng đã đóng hoặc hết hạn.', 404)
    }

    if (action === 'create' || action === 'join') {
      if (room.players.length >= 2) return fail('Phòng đã đủ hai người.')
      seat = room.players.push(me) - 1
      room.tokens.push(randomUUID())
      if (typeof body.skin === 'string' && /^[a-z]{3,12}$/.test(body.skin)) {
        room.skins[seat] = body.skin
      }
      if (seat) {
        room.open = false
        room.since = now
      }
    } else {
      seat = room.tokens.indexOf(body.token)
    }

    if (seat < 0) return fail('Bạn không thuộc phòng này.', 403)
    const { game } = room
    const over = game.done || room.left !== null
    const full = room.players.length === 2

    if (action === 'shoot') {
      if (!full || over || game.turn !== seat || body.version !== room.version) {
        return fail('Chưa đến lượt bạn hoặc sân bi đã thay đổi.')
      }
      const res = simulateShot(game, { x: body.x, y: body.y, angle: body.angle, power: body.power })
      if (!res) return fail('Cú bắn không hợp lệ.', 400)
      const moveRecord = {
        turn: game.turn,
        turns: res.next.turns,
        shot: res.shot,
        eaten: res.eaten,
        foul: res.foul
      }
      Object.assign(room, {
        game: res.next,
        moves: [...room.moves, moveRecord].slice(-SENT),
        since: now
      })
      if (res.next.done) score(room, winner(res.next), now)
    } else if (action === 'skin') {
      if (typeof body.skin === 'string' && /^[a-z]{3,12}$/.test(body.skin)) {
        room.skins[seat] = body.skin
      }
    } else if (action === 'emote') {
      if (!full || !EMOTES.includes(body.icon)) return fail('Biểu cảm không hợp lệ.', 400)
      if (room.emote && room.emote.seat === seat && now - room.emote.at < EMOTE_GAP) {
        return fail('Chờ chút rồi gửi tiếp nhé.')
      }
      room.emote = { id: randomUUID(), seat, icon: body.icon, at: now }
    } else if (action === 'again') {
      if (!game.done || room.left !== null) return fail('Chưa thể chơi lại lúc này.')
      if (!room.again.includes(seat)) room.again.push(seat)
      if (room.again.length === 2) start(room, 1 - room.first, now)
    } else if (action === 'claim') {
      if (!full || over || game.turn === seat || now - room.since < SLOW) {
        return fail('Đối thủ vẫn còn thời gian.')
      }
      quit(room, 1 - seat, now)
    } else if (action === 'leave') {
      if (!full || room.left !== null) {
        remove.run(room.code)
        return [{}]
      }
      quit(room, seat, now)
    } else if (!['create', 'join'].includes(action)) {
      return fail('Yêu cầu không hợp lệ.', 400)
    }

    room.version++
    store.run(room.code, JSON.stringify(room), now)
    return [action === 'leave' ? {} : view(room, seat, now)]
  }

  return (action, body, member, send, guest) => {
    const now = clock()
    if (action === 'state') {
      const room = load(body.code, now)
      if (!room) return send({ error: 'Phòng đã đóng hoặc hết hạn.' }, 404)
      const seat = room.tokens.indexOf(body.token)
      if (seat < 0) return send({ error: 'Bạn không thuộc phòng này.' }, 403)
      if (room.players.length < 2) touch.run(now, room.code, now - 3000)
      return send(view(room, seat, now))
    }
    let me = null
    if (['create', 'join', 'quick'].includes(action)) {
      me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
    }
    db.exec('BEGIN IMMEDIATE')
    let reply
    try {
      reply = run(action, body, me, now)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    return send(...reply)
  }
}
