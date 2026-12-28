const { randomInt, randomUUID } = require('node:crypto')
const { createGame, current, play, result, WHITE, BLACK, K } = require('../frontend/src/games/chess/rules.mjs')

const HOUR = 3600000
// Phút cho mỗi bên và số giây được cộng sau mỗi nước.
const CLOCKS = { 5: 3, 10: 5, 30: 10 }
const colorOf = (room, seat) => seat === room.white ? WHITE : BLACK
const turnOf = room => room.moves.length % 2 ? BLACK : WHITE
const slot = color => color === WHITE ? 0 : 1
const ranked = room => room.players.length === 2 && room.players[0].id !== room.players[1].id

function rebuild(moves) {
  let game = createGame()
  for (const [from, to, promo] of moves) game = play(game, { from, to, promo })
  return game
}

function deal(room, now) {
  room.round = randomUUID()
  room.moves = []
  room.clock = [room.minutes * 60000, room.minutes * 60000]
  room.since = now
  room.over = null
  room.offer = 0
  room.again = []
}

const running = room => room.players.length === 2 && !room.over
function clocks(room, now) {
  const left = [...room.clock]
  if (running(room)) left[slot(turnOf(room))] -= now - room.since
  return left.map(ms => Math.max(0, ms))
}
const flagged = (room, now) => running(room) && !clocks(room, now)[slot(turnOf(room))]

module.exports = function createChess(db) {
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS chess_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS chess_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS chess_player ON chess_scores(player);
  `)
  const find = db.prepare('SELECT state FROM chess_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO chess_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM chess_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM chess_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM chess_rooms')
  const add = db.prepare('INSERT INTO chess_scores VALUES(?,?,?,?,?)')
  const ranking = db.prepare(`
    WITH stats AS (
      SELECT player, name, count(*) AS games, sum(outcome=1) AS wins,
        sum(outcome=-1) AS losses, sum(outcome=0) AS draws, max(rowid) AS latest
      FROM chess_scores GROUP BY player
    ), ranked AS (
      SELECT name, player=? AS mine, player NOT LIKE 'user:%' AS guest,
        games, wins, losses, draws, wins*3+draws AS points,
        rank() OVER (ORDER BY wins*3+draws DESC, wins DESC, losses) AS position
      FROM stats
    )
    SELECT * FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)
  const load = code => {
    const row = typeof code === 'string' && find.get(code, Date.now() - HOUR)
    return row ? JSON.parse(row.state) : null
  }

  // Ván chưa đủ một nước mỗi bên thì hủy, không ai bị tính thua.
  function finish(room, winner, reason, now) {
    room.clock = clocks(room, now)
    const early = room.moves.length < 2
    room.over = early ? { winner: 0, reason: 'cancel' } : { winner, reason }
    room.offer = 0
    if (early || !ranked(room)) return
    room.players.forEach(({ id, name }, seat) => add.run(room.round, id, name, winner * colorOf(room, seat), now))
  }
  function flag(room, now) {
    const loser = turnOf(room)
    // Bên còn lại chỉ có vua thì không thể chiếu hết, nên hết giờ được xử hòa.
    const bare = !current(rebuild(room.moves)).board.some(piece => piece * loser < 0 && Math.abs(piece) !== K)
    finish(room, bare ? 0 : -loser, 'time', now)
  }

  const view = (room, seat, now) => ({
    code: room.code, token: room.tokens[seat], version: room.version, round: room.round,
    color: colorOf(room, seat), names: [room.white, 1 - room.white].map(i => room.players[i]?.name || null),
    minutes: room.minutes, bonus: CLOCKS[room.minutes], moves: room.moves, clock: clocks(room, now),
    over: room.over, offer: room.offer, left: room.left, ranked: ranked(room),
    again: room.again.map(i => colorOf(room, i))
  })

  function run(action, body, player) {
    const fail = (error, status = 409) => [{ error }, status]
    const now = Date.now()
    let room, seat
    if (action === 'create') {
      if (!Object.hasOwn(CLOCKS, body.minutes)) return fail('Thời gian không hợp lệ.', 400)
      expire.run(now - HOUR)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      let code
      do { code = String(randomInt(100000, 1000000)) } while (load(code))
      seat = 0
      room = { code, version: 0, minutes: Number(body.minutes), white: randomInt(2),
        players: [player], tokens: [randomUUID()], left: false }
      deal(room, now)
    } else {
      room = load(body.code)
      if (!room) return action === 'join' ? fail('Không tìm thấy phòng. Kiểm tra lại mã.', 404) : fail('Phòng đã đóng hoặc hết hạn.', 404)
      if (action === 'join') {
        if (room.players.length >= 2) return fail('Phòng đã đủ hai người.')
        seat = 1
        room.players.push(player)
        room.tokens.push(randomUUID())
        room.since = now
      } else {
        seat = typeof body.token === 'string' ? room.tokens.indexOf(body.token) : -1
        if (seat < 0) return fail('Bạn không thuộc phòng này.', 403)
      }
    }

    const color = colorOf(room, seat)
    const late = flagged(room, now)
    if (late) flag(room, now)

    if (action === 'leave') {
      if (room.players.length < 2 || room.left) {
        remove.run(room.code)
        return [{}, 200]
      }
      if (!room.over) finish(room, -color, 'left', now)
      room.left = true
      // Ghế trống không còn dùng được token cũ.
      room.tokens[seat] = null
    } else if (['move', 'resign', 'draw'].includes(action)) {
      if (!late) {
        if (!running(room)) return fail(room.over ? 'Ván đã kết thúc.' : 'Hãy chờ đối thủ vào phòng.')
        if (body.round !== room.round) return fail('Bàn cờ đã thay đổi.')
        if (action === 'move') {
          if (turnOf(room) !== color || body.ply !== room.moves.length) return fail('Chưa đến lượt bạn hoặc bàn cờ đã thay đổi.')
          const game = rebuild(room.moves)
          const next = play(game, { from: body.from, to: body.to, promo: body.promo })
          if (next === game) return fail('Nước đi không hợp lệ.')
          room.clock = clocks(room, now)
          room.clock[slot(color)] += CLOCKS[room.minutes] * 1000
          room.since = now
          room.moves.push([body.from, body.to, body.promo || 0])
          // Đi tiếp mà không nhận lời xin hòa nghĩa là từ chối.
          if (room.offer === -color) room.offer = 0
          const end = result(next)
          if (end) finish(room, end.winner, end.reason, now)
        } else if (action === 'resign') finish(room, -color, 'resign', now)
        else if (room.moves.length < 2) return fail('Mỗi bên cần đi ít nhất một nước trước khi xin hòa.')
        else if (room.offer === -color) finish(room, 0, 'agreed', now)
        else room.offer = color
      }
    } else if (action === 'again') {
      if (!room.over) return fail('Ván chơi chưa kết thúc.')
      if (room.left) return fail('Đối thủ đã rời phòng.')
      if (!room.again.includes(seat)) room.again.push(seat)
      if (room.again.length === 2) {
        room.white = 1 - room.white
        deal(room, now)
      }
    } else if (!['state', 'create', 'join'].includes(action)) return fail('Yêu cầu không hợp lệ.', 400)

    if (action !== 'state' || late) {
      room.version++
      store.run(room.code, JSON.stringify(room), now)
    }
    return action === 'leave' ? [{}, 200] : [view(room, seat, now), 200]
  }

  return (action, body, member, send, guest) => {
    const id = member ? 'user:' + member : 'guest:' + guest
    if (action === 'ranking') return send(ranking.all(id))
    let player
    if (action === 'create' || action === 'join') {
      if (body.type && body.type !== (member ? 'user' : 'guest'))
        return send({ error: 'Phiên đã thay đổi. Hãy tải lại trang.' }, 409)
      const name = member || (typeof body.name === 'string' && body.name.trim())
      if (!name || name.length > 20) return send({ error: 'Tên người chơi không hợp lệ.' }, 400)
      player = { id, name }
    }
    if (action === 'state') {
      // Hỏi trạng thái diễn ra liên tục nên chỉ khóa cơ sở dữ liệu khi có bên hết giờ.
      const room = load(body.code)
      if (!room || !flagged(room, Date.now())) return send(...run(action, body, player))
    }
    db.exec('BEGIN IMMEDIATE')
    let reply
    try {
      reply = run(action, body, player)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return send(...reply)
  }
}
