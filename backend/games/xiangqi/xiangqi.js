const { randomInt, randomUUID } = require('node:crypto')
const { RED, BLACK, DARK, K, canWin, current, play, replay, result, shuffleDeal } = require('../../../frontend/src/games/xiangqi/rules.mjs')
const { emotes } = require('../../../frontend/src/games/ship/rules.mjs')

const HOUR = 3600000
const AWAY = 10000      // Người chờ im lặng quá mức này thì không ghép nữa.
const EMOTE_PAUSE = 1500
const EMOTE_SHOWN = 5000
// Phút cho mỗi bên và số giây được cộng sau mỗi nước.
const CLOCKS = { 5: 3, 10: 5, 20: 10 }
const colorOf = (room, seat) => seat === room.red ? RED : BLACK
const turnOf = room => room.moves.length % 2 ? BLACK : RED
const slot = color => color === RED ? 0 : 1
// Cờ úp có phần may rủi nên không tính Elo.
const ranked = room => !room.dark && room.players.length === 2 && room.players[0].id !== room.players[1].id

function deal(room, now) {
  room.round = randomUUID()
  room.moves = []
  room.deal = room.dark ? shuffleDeal(() => randomInt(2 ** 32) / 2 ** 32) : null
  room.clock = [room.minutes * 60000, room.minutes * 60000]
  room.since = now
  room.over = null
  room.offer = 0
  room.back = 0
  room.again = []
  room.gains = null
}

// Mặt quân úp mà bên `color` được biết: quân đã đi, quân mình vừa ăn; hết ván thì biết hết.
function known(room, color) {
  if (!room.deal || room.over) return room.deal
  const home = Array.from({ length: 90 }, (_, sq) => sq), open = new Set()
  room.moves.forEach(([from, to], i) => {
    open.add(home[from])
    if ((i % 2 ? BLACK : RED) === color) open.add(home[to])
    home[to] = home[from]
    home[from] = -1
  })
  return room.deal.map((piece, sq) => !piece || Math.abs(piece) === K || open.has(sq) ? piece : Math.sign(piece) * DARK)
}
const gameOf = room => replay(room.moves, { deal: room.deal })

const running = room => room.players.length === 2 && !room.over
function clocks(room, now) {
  const left = [...room.clock]
  if (running(room)) left[slot(turnOf(room))] -= now - room.since
  return left.map(ms => Math.max(0, ms))
}
const flagged = (room, now) => running(room) && !clocks(room, now)[slot(turnOf(room))]

module.exports = function createXiangqi(db) {
  const scores = require('./xiangqiScores')(db)
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS xiangqi_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
  `)
  const find = db.prepare('SELECT state FROM xiangqi_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO xiangqi_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM xiangqi_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM xiangqi_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM xiangqi_rooms')
  // Phòng chơi nhanh chỉ còn được ghép khi người chờ vẫn đang mở trang.
  const waiting = db.prepare("SELECT code,state FROM xiangqi_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY rowid")
  const touch = db.prepare('UPDATE xiangqi_rooms SET updated=? WHERE code=? AND updated<?')
  const load = code => {
    const row = typeof code === 'string' && find.get(code, Date.now() - HOUR)
    return row ? JSON.parse(row.state) : null
  }

  // Ván chưa đủ một nước mỗi bên thì hủy, không ai bị tính thua.
  function finish(room, winner, reason, now) {
    room.clock = clocks(room, now)
    const early = room.moves.length < 2
    room.over = early ? { winner: 0, reason: 'cancel' } : { winner, reason }
    room.offer = room.back = 0
    if (early || !ranked(room)) return
    room.gains = scores.record(room.round, room.players, room.players.map((_, seat) => winner * colorOf(room, seat)), now)
  }
  function flag(room, now) {
    const loser = turnOf(room)
    // Bên còn lại hết quân tấn công thì không thể thắng, nên hết giờ được xử hòa.
    finish(room, canWin(current(gameOf(room)).board, -loser, !!room.dark) ? -loser : 0, 'time', now)
  }

  const rank = room => { room.ratings = room.players.map(({ id }) => scores.ratingOf(id)) }
  const byColor = (room, list) => [room.red, 1 - room.red].map(i => list?.[i] ?? null)
  const view = (room, seat, now) => ({
    code: room.code, token: room.tokens[seat], version: room.version, round: room.round,
    color: colorOf(room, seat), names: byColor(room, room.players.map(p => p.name)), open: !!room.open,
    ratings: byColor(room, room.ratings), gains: byColor(room, room.gains),
    emotes: byColor(room, room.emotes?.map(e => e && now - e.at < EMOTE_SHOWN ? { id: e.at, emote: e.emote } : null)),
    minutes: room.minutes, bonus: CLOCKS[room.minutes], moves: room.moves, clock: clocks(room, now),
    over: room.over, offer: room.offer, back: room.back, left: room.left, ranked: ranked(room), deal: known(room, colorOf(room, seat)) || null,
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
      const found = waiting.all(now - AWAY).map(row => JSON.parse(row.state)).filter(r => r.players[0].id !== player.id && !!r.dark === (body.dark === true)).sort((a, b) => gap(a) - gap(b))[0]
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
      room = { code, version: 0, minutes: Number(body.minutes), dark: body.dark === true, red: randomInt(2),
        players: [player], tokens: [randomUUID()], left: false, open: quick, lobby: quick }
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
    } else if (['move', 'resign', 'draw', 'back'].includes(action)) {
      if (!late) {
        if (!running(room)) return fail(room.over ? 'Ván đã kết thúc.' : 'Hãy chờ đối thủ vào phòng.')
        if (body.round !== room.round) return fail('Bàn cờ đã thay đổi.')
        if (action === 'move') {
          if (turnOf(room) !== color || body.ply !== room.moves.length) return fail('Chưa đến lượt bạn hoặc bàn cờ đã thay đổi.')
          const game = gameOf(room)
          const next = play(game, { from: body.from, to: body.to })
          if (next === game) return fail('Nước đi không hợp lệ.')
          room.clock = clocks(room, now)
          room.clock[slot(color)] += CLOCKS[room.minutes] * 1000
          room.since = now
          room.moves.push([body.from, body.to])
          // Đi tiếp mà không nhận lời xin hòa nghĩa là từ chối.
          if (room.offer === -color) room.offer = 0
          room.back = 0
          const end = result(next)
          if (end) finish(room, end.winner, end.reason, now)
        } else if (action === 'resign') finish(room, -color, 'resign', now)
        else if (action === 'back') {
          if (room.dark) return fail('Cờ úp không đi lại được vì quân đã lật.')
          if (ranked(room)) return fail('Ván tính Elo không cho phép xin đi lại.')
          if (room.back === -color) {
            // Lùi tới đúng lượt của người xin: một nước nếu họ vừa đi, hai nước nếu mình đã đáp lại.
            room.clock = clocks(room, now)
            room.since = now
            room.moves.length -= turnOf(room) === color ? 1 : 2
            room.offer = room.back = 0
          } else {
            if (room.moves.length < (color === RED ? 1 : 2)) return fail('Bạn chưa đi nước nào.')
            room.back = color
          }
        }
        else if (room.moves.length < 2) return fail('Mỗi bên cần đi ít nhất một nước trước khi xin hòa.')
        else if (room.offer === -color) finish(room, 0, 'agreed', now)
        else room.offer = color
      }
    } else if (action === 'again') {
      if (!room.over) return fail('Ván chơi chưa kết thúc.')
      if (room.left) return fail('Đối thủ đã rời phòng.')
      if (!room.again.includes(seat)) room.again.push(seat)
      if (room.again.length === 2) {
        room.red = 1 - room.red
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
      reply = run(action, body, player)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return send(...reply)
  }
}
