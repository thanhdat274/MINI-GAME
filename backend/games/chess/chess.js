const { randomInt, randomUUID } = require('node:crypto')
const { createGame, current, play, result, shuffleBack, WHITE, BLACK, K } = require('../../../frontend/src/games/chess/rules.mjs')

const { emotes } = require('../../../frontend/src/games/ship/rules.mjs')

const HOUR = 3600000
const AWAY = 10000      // Người chờ im lặng quá mức này thì không ghép nữa.
const EMOTE_PAUSE = 1500
const EMOTE_SHOWN = 5000
// Phút cho mỗi bên và số giây được cộng sau mỗi nước.
const CLOCKS = { 5: 3, 10: 5, 30: 10 }
const colorOf = (room, seat) => seat === room.white ? WHITE : BLACK
const turnOf = room => room.moves.length % 2 ? BLACK : WHITE
const slot = color => color === WHITE ? 0 : 1
const ranked = room => room.players.length === 2 && room.players[0].id !== room.players[1].id && !room.back

function rebuild({ moves, back }) {
  let game = createGame(undefined, back)
  for (const [from, to, promo] of moves) game = play(game, { from, to, promo })
  return game
}

function deal(room, now) {
  room.round = randomUUID()
  room.moves = []
  if (room.back) room.back = shuffleBack()
  room.clock = [room.minutes * 60000, room.minutes * 60000]
  room.since = now
  room.over = null
  room.offer = 0
  room.again = []
  room.gains = null
}

const running = room => room.players.length === 2 && !room.over
function clocks(room, now) {
  const left = [...room.clock]
  if (running(room)) left[slot(turnOf(room))] -= now - room.since
  return left.map(ms => Math.max(0, ms))
}
const flagged = (room, now) => running(room) && !clocks(room, now)[slot(turnOf(room))]

module.exports = function createChess(db) {
  const scores = require('./chessScores')(db)
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS chess_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
  `)
  const find = db.prepare('SELECT state FROM chess_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO chess_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM chess_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM chess_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM chess_rooms')
  // Phòng chơi nhanh chỉ còn được ghép khi người chờ vẫn đang mở trang.
  const waiting = db.prepare("SELECT code,state FROM chess_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY rowid")
  const touch = db.prepare('UPDATE chess_rooms SET updated=? WHERE code=? AND updated<?')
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
    room.gains = scores.record(room.round, room.players, room.players.map((_, seat) => winner * colorOf(room, seat)), now)
  }
  function flag(room, now) {
    const loser = turnOf(room)
    // Bên còn lại chỉ có vua thì không thể chiếu hết, nên hết giờ được xử hòa.
    const bare = !current(rebuild(room)).board.some(piece => piece * loser < 0 && Math.abs(piece) !== K)
    finish(room, bare ? 0 : -loser, 'time', now)
  }

  const rank = room => { room.ratings = room.players.map(({ id }) => scores.ratingOf(id)) }
  const byColor = (room, list) => [room.white, 1 - room.white].map(i => list?.[i] ?? null)
  const view = (room, seat, now) => ({
    code: room.code, token: room.tokens[seat], version: room.version, round: room.round,
    color: colorOf(room, seat), names: byColor(room, room.players.map(p => p.name)), open: !!room.open,
    ratings: byColor(room, room.ratings), gains: byColor(room, room.gains),
    emotes: byColor(room, room.emotes?.map(e => e && now - e.at < EMOTE_SHOWN ? { id: e.at, emote: e.emote } : null)),
    minutes: room.minutes, bonus: CLOCKS[room.minutes], moves: room.moves, back: room.back, clock: clocks(room, now),
    over: room.over, offer: room.offer, left: room.left, ranked: ranked(room),
    again: room.again.map(i => colorOf(room, i))
  })

  function run(action, body, player) {
    const fail = (error, status = 409) => [{ error }, status]
    const now = Date.now()
    let room, seat
    const quick = action === 'quick'
    if (quick) {
      if (!Object.hasOwn(CLOCKS, body.minutes)) return fail('Thời gian không hợp lệ.', 400)
      // Ưu tiên cùng thời gian, rồi tới người có Elo gần nhất.
      const mine = scores.ratingOf(player.id)
      const gap = r => (r.minutes === Number(body.minutes) ? 0 : 1e6) + Math.abs(scores.ratingOf(r.players[0].id) - mine)
      const found = waiting.all(now - AWAY).map(row => JSON.parse(row.state)).filter(r => r.players[0].id !== player.id && !!r.back === (body.fischer === true)).sort((a, b) => gap(a) - gap(b))[0]
      action = found ? 'join' : 'create'
      if (found) body = { ...body, code: found.code }
    }
    if (action === 'create') {
      if (!Object.hasOwn(CLOCKS, body.minutes)) return fail('Thời gian không hợp lệ.', 400)
      expire.run(now - HOUR)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      let code
      do { code = String(randomInt(100000, 1000000)) } while (load(code))
      seat = 0
      room = { code, version: 0, minutes: Number(body.minutes), white: randomInt(2),
        players: [player], tokens: [randomUUID()], left: false, open: quick, lobby: quick, back: body.fischer === true ? shuffleBack() : undefined }
      deal(room, now)
      rank(room)
    } else {
      room = load(body.code)
      if (!room) return action === 'join' ? fail('Không tìm thấy phòng. Kiểm tra lại mã.', 404) : fail('Phòng đã đóng hoặc hết hạn.', 404)
      if (action === 'join') {
        if (room.players.length >= 2) return fail('Phòng đã đủ hai người.')
        seat = 1
        room.players.push(player)
        room.tokens.push(randomUUID())
        room.since = now
        room.open = false
        rank(room)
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
          const game = rebuild(room)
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
        rank(room)
      }
    } else if (action === 'emote') {
      room.emotes ||= [null, null]
      if (!emotes.includes(body.emote) || room.players.length < 2 || room.left) return fail('Không gửi được biểu cảm.')
      if (now - (room.emotes[seat]?.at ?? 0) < EMOTE_PAUSE) return fail('Chờ một chút rồi gửi tiếp.')
      room.emotes[seat] = { emote: body.emote, at: now }
    } else if (action === 'state') {
      if (room.open) touch.run(now, room.code, now - 3000)
    } else if (!['create', 'join'].includes(action)) return fail('Yêu cầu không hợp lệ.', 400)

    if (action !== 'state' || late) {
      room.version++
      store.run(room.code, JSON.stringify(room), now)
    }
    return action === 'leave' ? [{}, 200] : [view(room, seat, now), 200]
  }

  return (action, body, member, send, guest) => {
    const id = member ? 'user:' + member : 'guest:' + guest
    if (action === 'ranking') return send(scores.list(id))
    if (action === 'profile') return send(scores.profile(id))
    let player
    if (['create', 'join', 'quick'].includes(action)) {
      if (body.type && body.type !== (member ? 'user' : 'guest'))
        return send({ error: 'Phiên đã thay đổi. Hãy tải lại trang.' }, 409)
      const name = body.nick || member || (typeof body.name === 'string' && body.name.trim())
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
      if (action === 'bot') reply = [scores.finishBot(id, body, Date.now()) || { error: 'Ván đấu máy không hợp lệ.' }]
      else if (action === 'look') reply = [scores.wear(id, body) || { error: 'Bạn chưa mở khóa giao diện này.' }]
      else reply = run(action, body, player)
      if (reply[0].error) reply[1] ||= 409
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return send(...reply)
  }
}
