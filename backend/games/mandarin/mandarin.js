// Phòng Ô ăn quan 2–4 người. Máy chủ giữ ván và tự chạy lại từng nước nên không ai tự khai điểm.
const { randomInt, randomUUID } = require('node:crypto')
const { SEATS, computerMove, newGame, play, winner } = require('../../../frontend/src/games/mandarin/rules.mjs')
const who = require('../../core/who')
const { configure } = require('../../site/rooms')
const HOUR = 3600000, WAITING = 20000
const SLOW = 120000 // Đối thủ im lặng quá mức này thì được nhận thắng.
const GONE = 45000, BEAT = 15000 // Ở phòng chờ đông người, ai đóng trang lâu thì nhường ghế.
const SENT = 6 // Số nước gần nhất gửi kèm để trình duyệt diễn lại.

module.exports = function mandarin(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS mandarin_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS mandarin_scores (game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)), finished INTEGER NOT NULL, PRIMARY KEY(game,player));
    CREATE INDEX IF NOT EXISTS mandarin_player ON mandarin_scores(player)`)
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
  const sizeOf = room => room.size || 2, outOf = room => room.out || []
  const isFull = room => room.players.length === sizeOf(room)
  const ranked = room => isFull(room) && new Set(room.players.map(p => p.id)).size === room.players.length
  const view = (room, seat, now) => ({
    code: room.code, token: room.tokens[seat], seat, size: sizeOf(room), protect: room.protect, out: outOf(room), results: room.results, names: room.players.map(p => p.name), game: room.game, moves: room.moves.slice(-SENT),
    round: room.round, again: room.again, left: room.left, counted: room.counted, ranked: ranked(room), version: room.version,
    slowIn: Math.max(0, room.since + SLOW - now)
  })
  // Người bỏ ván luôn thua, những người còn lại so điểm với nhau. Bàn hai người thì người ở lại thắng.
  function score(room, now, out = outOf(room)) {
    const stay = room.players.length - out.length
    room.results = room.players.map((_, i) => out.includes(i) ? -1 : stay === 1 ? 1 : winner(room.game, i, out))
    room.counted = ranked(room)
    if (room.counted) room.players.forEach((p, i) => record.run(room.round, p.id, p.name, room.results[i], now))
  }
  function start(room, first, now) {
    Object.assign(room, { game: newGame({ first, protect: room.protect, seats: sizeOf(room) }), moves: [], again: [], out: [], results: null, round: randomUUID(), counted: false, first, since: now })
  }
  function step(room, from, dir, now) {
    const next = play(room.game, from, dir)
    if (!next) return false
    Object.assign(room, { game: next, moves: [...room.moves, [from, dir]].slice(-SENT), since: now })
    return true
  }
  // Máy đi thay những ghế đã bỏ ván, rồi chốt điểm nếu tàn ván.
  function settle(room, now) {
    while (!room.game.done && outOf(room).includes(room.game.turn)) step(room, ...computerMove(room.game, 'medium'), now)
    if (room.game.done) score(room, now)
  }
  // Bỏ ván khi cả hai đã đi ít nhất một nước thì tính thua. Bàn 3–4 người thì máy đi thay, còn một người thì người đó thắng.
  function quit(room, seat, now) {
    if (sizeOf(room) === 2) {
      if (!room.game.done && room.game.turns > 1) score(room, now, [seat])
      room.left = seat
      return
    }
    room.out = [...outOf(room), seat]
    if (room.game.done) return rematch(room, now)
    if (room.out.length < room.players.length - 1) return settle(room, now)
    score(room, now)
    room.left = seat
  }
  function vacate(room, seat) {
    room.players.splice(seat, 1)
    room.tokens.splice(seat, 1)
  }
  // Mọi người còn lại đồng ý thì vào ván mới; có ghế trống thì trở lại phòng chờ.
  function rematch(room, now) {
    if (room.again.length < room.players.length - outOf(room).length) return
    for (const seat of [...outOf(room)].sort((a, b) => b - a)) vacate(room, seat)
    room.seen = {}
    start(room, isFull(room) ? (room.first + 1) % sizeOf(room) : 0, now) // Ván sau đổi người đi trước.
  }
  // Phòng chờ 3–4 người: báo mình còn đây và mời ra ai đã đóng trang lâu. Trả về false khi chưa cần lưu.
  function keep(room, token, now) {
    const seen = room.seen ||= {}
    if (now - (seen[token] || 0) < BEAT) return false
    seen[token] = now
    for (let i = room.tokens.length - 1; i >= 0; i--) if (now - (seen[room.tokens[i]] ??= now) > GONE) vacate(room, i)
    for (const key in seen) if (!room.tokens.includes(key)) delete seen[key]
    room.version++
    return true
  }

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body, open = false
    if (action === 'quick') {
      const found = waiting.all(now - WAITING).find(row => JSON.parse(row.state).players.every(p => p.id !== me.id))
      open = !found
      action = found ? 'join' : 'create'
      if (found) code = found.code
    }
    let room = action === 'create' ? null : load(code, now), seat
    if (action === 'create') {
      expire.run(now - HOUR)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      room = { code, open, lobby: open, protect: body.protect !== false, size: !open && SEATS.includes(body.size) ? body.size : 2, players: [], tokens: [], left: null, version: 0 }
      start(room, 0, now)
    }
    if (!room) return action === 'join' ? fail('Không tìm thấy phòng. Kiểm tra lại mã.', 404) : fail('Phòng đã đóng hoặc hết hạn.', 404)
    if (action === 'create' || action === 'join') {
      if (isFull(room)) return fail(sizeOf(room) === 2 ? 'Phòng đã đủ hai người.' : 'Phòng đã đủ ' + sizeOf(room) + ' người.')
      seat = room.players.push(me) - 1
      room.tokens.push(randomUUID())
      room.seen = {}
      if (isFull(room)) { room.open = false; room.since = now }
    } else seat = room.tokens.indexOf(body.token)
    if (seat < 0) return fail('Bạn không thuộc phòng này.', 403)
    const { game } = room, over = game.done || room.left !== null, full = isFull(room)

    if (action === 'move') {
      if (!full || over || game.turn !== seat || body.version !== room.version) return fail('Chưa đến lượt bạn hoặc bàn cờ đã thay đổi.')
      if (!step(room, body.from, body.dir, now)) return fail('Nước đi không hợp lệ.', 400)
      settle(room, now)
    } else if (action === 'configure') {
      if (seat || full) return fail('Chỉ chủ phòng đổi được luật khi đang chờ người.')
      configure(room, body, { protect: [true, false], size: SEATS.filter(n => n >= room.players.length) })
      start(room, 0, now)
      if (isFull(room)) room.open = false
    } else if (action === 'again') {
      if (!full || !game.done || room.left !== null || outOf(room).includes(seat)) return fail('Chưa thể chơi lại lúc này.')
      if (!room.again.includes(seat)) room.again.push(seat)
      const { token } = body
      rematch(room, now)
      seat = room.tokens.indexOf(token)
    } else if (action === 'claim') {
      if (!full || over || game.turn === seat || outOf(room).includes(seat) || now - room.since < SLOW) return fail('Đối thủ vẫn còn thời gian.')
      quit(room, game.turn, now)
    } else if (action === 'leave') {
      // Người cuối cùng rời đi thì xóa phòng, còn không thì để đối thủ thấy kết quả.
      if (room.players.length === 1 || room.left !== null) { remove.run(room.code); return [{}] }
      if (!full) vacate(room, seat)
      else if (!outOf(room).includes(seat)) quit(room, seat, now)
    } else if (action === 'keep') {
      if (full || !keep(room, body.token, now)) return [view(room, seat, now)]
      seat = room.tokens.indexOf(body.token)
    } else if (!['create', 'join'].includes(action)) return fail('Yêu cầu không hợp lệ.', 400)
    room.version++
    store.run(room.code, JSON.stringify(room), now)
    return [action === 'leave' ? {} : view(room, seat, now)]
  }

  function write(action, body, me, now, send) {
    db.exec('BEGIN IMMEDIATE')
    let reply
    try { reply = run(action, body, me, now); db.exec('COMMIT') } catch (err) { db.exec('ROLLBACK'); throw err }
    return send(...reply)
  }

  return (action, body, member, send, guest) => {
    const now = clock()
    // Hỏi trạng thái liên tục nên không mở giao dịch.
    if (action === 'state') {
      const room = load(body.code, now)
      if (!room) return send({ error: 'Phòng đã đóng hoặc hết hạn.' }, 404)
      let seat = room.tokens.indexOf(body.token)
      if (seat < 0) return send({ error: 'Bạn không thuộc phòng này.' }, 403)
      if (room.players.length > 1 && !isFull(room)) {
        if (now - (room.seen?.[body.token] || 0) >= BEAT) return write('keep', body, null, now, send)
      } else if (!isFull(room)) touch.run(now, room.code, now - 3000)
      return send(view(room, seat, now))
    }
    let me = null
    if (action === 'keep') return send({ error: 'Yêu cầu không hợp lệ.' }, 400)
    if (['create', 'join', 'quick'].includes(action)) {
      me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
    }
    return write(action, body, me, now, send)
  }
}
