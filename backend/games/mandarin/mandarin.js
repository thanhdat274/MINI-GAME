// Phòng Ô ăn quan. Máy chủ giữ ván và tự chạy lại từng nước nên không ai tự khai điểm.
const { randomInt, randomUUID } = require('node:crypto')
const { newGame, play, winner } = require('../../../frontend/src/games/mandarin/rules.mjs')
const who = require('../../core/who')
const HOUR = 3600000, WAITING = 20000
const SLOW = 120000 // Đối thủ im lặng quá mức này thì được nhận thắng.
const SENT = 6 // Số nước gần nhất gửi kèm để trình duyệt diễn lại.

module.exports = function mandarin(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS mandarin_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS mandarin_scores (game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)), finished INTEGER NOT NULL, PRIMARY KEY(game,player));
    CREATE INDEX IF NOT EXISTS mandarin_player ON mandarin_scores(player)`)
  const progress = require('./mandarin-progress')(db)
  const get = db.prepare('SELECT state FROM mandarin_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO mandarin_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM mandarin_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM mandarin_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM mandarin_rooms')
  // Tìm trận: chỉ ghép với phòng công khai mà người chờ vẫn đang mở trang.
  const waiting = db.prepare("SELECT code,state FROM mandarin_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.since')")
  const touch = db.prepare('UPDATE mandarin_rooms SET updated=? WHERE code=? AND updated<?')
  const record = db.prepare('INSERT OR IGNORE INTO mandarin_scores VALUES(?,?,?,?,?)')

  const load = (code, now) => {
    const row = typeof code === 'string' && get.get(code, now - HOUR)
    return row ? JSON.parse(row.state) : null
  }
  const ranked = room => room.players.length === 2 && room.players[0].id !== room.players[1].id
  const view = (room, seat, now) => ({
    code: room.code, token: room.tokens[seat], seat, names: room.players.map(p => p.name), game: room.game, moves: room.moves.slice(-SENT),
    round: room.round, again: room.again, left: room.left, counted: room.counted, ranked: ranked(room), version: room.version,
    slowIn: Math.max(0, room.since + SLOW - now)
  })
  // outcome: 1 là người ngồi ghế 0 thắng.
  function score(room, outcome, now) {
    room.counted = ranked(room)
    if (room.counted) room.players.forEach((p, i) => record.run(room.round, p.id, p.name, i ? -outcome || 0 : outcome, now))
  }
  function start(room, first, now) {
    Object.assign(room, { game: newGame({ first, protect: room.protect }), moves: [], again: [], round: randomUUID(), counted: false, first, since: now })
  }
  // Bỏ ván khi cả hai đã đi ít nhất một nước thì tính thua.
  function quit(room, seat, now) {
    if (!room.game.done && room.game.turns > 1) score(room, seat ? 1 : -1, now)
    room.left = seat
  }

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body, open = false
    if (action === 'quick') {
      const found = waiting.all(now - WAITING).find(row => JSON.parse(row.state).players[0].id !== me.id)
      open = !found
      action = found ? 'join' : 'create'
      if (found) code = found.code
    }
    let room = action === 'create' ? null : load(code, now), seat
    if (action === 'create') {
      expire.run(now - HOUR)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      room = { code, open, lobby: open, protect: body.protect !== false, players: [], tokens: [], left: null, version: 0 }
      start(room, 0, now)
    }
    if (!room) return action === 'join' ? fail('Không tìm thấy phòng. Kiểm tra lại mã.', 404) : fail('Phòng đã đóng hoặc hết hạn.', 404)
    if (action === 'create' || action === 'join') {
      if (room.players.length >= 2) return fail('Phòng đã đủ hai người.')
      seat = room.players.push(me) - 1
      room.tokens.push(randomUUID())
      if (seat) { room.open = false; room.since = now }
    } else seat = room.tokens.indexOf(body.token)
    if (seat < 0) return fail('Bạn không thuộc phòng này.', 403)
    const { game } = room, over = game.done || room.left !== null, full = room.players.length === 2

    if (action === 'move') {
      if (!full || over || game.turn !== seat || body.version !== room.version) return fail('Chưa đến lượt bạn hoặc bàn cờ đã thay đổi.')
      const next = play(game, body.from, body.dir)
      if (!next) return fail('Nước đi không hợp lệ.', 400)
      Object.assign(room, { game: next, moves: [...room.moves, [body.from, body.dir]].slice(-SENT), since: now })
      if (next.done) score(room, winner(next), now)
    } else if (action === 'again') {
      if (!game.done || room.left !== null) return fail('Chưa thể chơi lại lúc này.')
      if (!room.again.includes(seat)) room.again.push(seat)
      if (room.again.length === 2) start(room, 1 - room.first, now) // Ván sau đổi người đi trước.
    } else if (action === 'claim') {
      if (!full || over || game.turn === seat || now - room.since < SLOW) return fail('Đối thủ vẫn còn thời gian.')
      quit(room, 1 - seat, now)
    } else if (action === 'leave') {
      // Người cuối cùng rời đi thì xóa phòng, còn không thì để đối thủ thấy kết quả.
      if (!full || room.left !== null) { remove.run(room.code); return [{}] }
      quit(room, seat, now)
    } else if (!['create', 'join'].includes(action)) return fail('Yêu cầu không hợp lệ.', 400)
    room.version++
    store.run(room.code, JSON.stringify(room), now)
    return [action === 'leave' ? {} : view(room, seat, now)]
  }

  return (action, body, member, send, guest) => {
    const now = clock()
    if (action === 'progress') return progress(body, member, now, send)
    // Hỏi trạng thái liên tục nên không mở giao dịch.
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
    try { reply = run(action, body, me, now); db.exec('COMMIT') } catch (err) { db.exec('ROLLBACK'); throw err }
    return send(...reply)
  }
}
