// Phòng Bowling online và bảng kỷ lục một mình. Trình duyệt chỉ gửi chỗ đứng, hướng, lực và độ xoáy; máy chủ tự cho bóng lăn và tính điểm.
const { randomInt, randomUUID } = require('node:crypto')
const { LENGTHS, bowl, dropOut, newMatch, strikesOf, totalOf } = require('../../../frontend/src/games/bowling/rules.mjs')
const who = require('../../core/who')

const HOUR = 3600000
const WAITING = 20000
const LATE = 45000   // 30 giây ngắm, cộng thời gian xem cú ném trước và độ trễ mạng.
const IDLE = 3       // Bỏ lỡ liền từng này lần thì coi như rời ván.
const SENT = 6       // Số cú ném gần nhất gửi kèm để trình duyệt diễn lại.
const FASTEST = 800  // Mỗi cú ném không thể xong nhanh hơn mức này.

module.exports = function bowling(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS bowling_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS bowling_scores (
      game TEXT NOT NULL,
      player TEXT NOT NULL,
      name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      finished INTEGER NOT NULL,
      PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS bowling_player ON bowling_scores(player);
    CREATE TABLE IF NOT EXISTS bowling_solo (player TEXT NOT NULL, frames INTEGER NOT NULL, id TEXT NOT NULL, started INTEGER NOT NULL, PRIMARY KEY(player,frames));
    CREATE TABLE IF NOT EXISTS bowling_records (
      player TEXT NOT NULL,
      frames INTEGER NOT NULL,
      name TEXT NOT NULL,
      score INTEGER NOT NULL,
      strikes INTEGER NOT NULL,
      finished INTEGER NOT NULL,
      PRIMARY KEY(player,frames)
    )`)

  const get = db.prepare('SELECT state FROM bowling_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO bowling_rooms VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM bowling_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM bowling_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM bowling_rooms')
  const waiting = db.prepare("SELECT code,state FROM bowling_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.since')")
  const touch = db.prepare('UPDATE bowling_rooms SET updated=? WHERE code=? AND updated<?')
  const record = db.prepare('INSERT OR IGNORE INTO bowling_scores VALUES(?,?,?,?,?)')
  const ticket = db.prepare('INSERT OR REPLACE INTO bowling_solo VALUES(?,?,?,?)')
  const taken = db.prepare('SELECT * FROM bowling_solo WHERE player=? AND id=?')
  const used = db.prepare('DELETE FROM bowling_solo WHERE player=? AND id=?')
  const beat = db.prepare(`INSERT INTO bowling_records VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(player,frames)
    DO UPDATE SET name=?3,score=?4,strikes=?5,finished=?6 WHERE ?4>score OR (?4=score AND ?5>strikes)`)
  const standing = db.prepare(`SELECT r.score,1+(SELECT count(*) FROM bowling_records o WHERE o.frames=r.frames AND (o.score>r.score OR (o.score=r.score AND o.strikes>r.strikes))) AS position
    FROM bowling_records r WHERE r.player=? AND r.frames=?`)

  const lengthOf = frames => LENGTHS.some(([n]) => n === frames) ? frames : 10
  const load = (code, now) => {
    const row = typeof code === 'string' && get.get(code, now - HOUR)
    return row ? JSON.parse(row.state) : null
  }
  const seatIn = (room, token) => typeof token === 'string' ? room.tokens.indexOf(token) : -1
  const live = room => room.started && !room.game.done
  const present = room => room.tokens.filter(Boolean).length
  const hostSeat = room => room.players.indexOf(room.players.filter((p, i) => p && room.tokens[i]).sort((a, b) => a.at - b.at)[0])
  const due = (room, now) => live(room) && now - room.since >= LATE
  // Không ai ngồi hai ghế thì mới tính xếp hạng.
  const ranked = room => new Set(room.players.map(p => p.id)).size === room.players.length
  const view = (room, seat) => ({
    code: room.code, token: room.tokens[seat], seat, capacity: room.capacity, host: hostSeat(room) === seat, boss: hostSeat(room),
    names: room.players.map(p => p && p.name), phase: !room.started ? 'lobby' : room.game.done ? 'end' : 'play',
    game: room.game, log: room.log, round: room.round, again: room.again, present: present(room), counted: room.counted, version: room.version
  })

  function deal(room, first, now) {
    Object.assign(room, { game: newMatch({ players: room.players.length, frames: room.frames, first }), log: [], again: [], idle: room.players.map(() => 0), round: randomUUID(), counted: false, since: now })
  }
  // Bỏ ghế trống rồi vào ván.
  function begin(room, first, now) {
    const stay = room.tokens.map(Boolean)
    room.players = room.players.filter((_, i) => stay[i])
    room.tokens = room.tokens.filter(Boolean)
    Object.assign(room, { started: true, open: false })
    deal(room, first % room.players.length, now)
  }
  function settle(room, now) {
    const { game } = room
    if (!game.done || !game.n) return
    room.counted = ranked(room)
    if (!room.counted) return
    // Người rời giữa chừng đã được ghi thua ở quit.
    room.players.forEach((p, seat) => game.out[seat] || record.run(room.round, p.id, p.name, !game.winners.includes(seat) ? -1 : game.winners.length > 1 ? 0 : 1, now))
  }
  function quit(room, seat, now) {
    const { id, name } = room.players[seat], mine = room.game.turn === seat
    if (room.game.n && ranked(room)) record.run(room.round, id, name, -1, now)
    room.tokens[seat] = null
    room.game = dropOut(room.game, seat)
    if (mine) room.since = now
    settle(room, now)
  }
  // Ghi một cú ném. shot là null khi người ném để hết giờ.
  function fire(room, shot, now) {
    const { game } = room, by = game.turn, res = bowl(game, shot)
    if (!res) return false
    const out = game.out.flatMap((gone, p) => gone ? [p] : [])
    room.log = [...room.log, { n: game.n, by, out, shot: res.shot }].slice(-SENT)
    Object.assign(room, { game: res.match, since: now })
    room.idle[by] = shot ? 0 : room.idle[by] + 1
    if (res.match.done) settle(room, now)
    else if (room.idle[by] >= IDLE) quit(room, by, now)
    return true
  }
  // Mọi người còn lại đều muốn chơi tiếp thì vào ván luôn.
  function rematch(room, now) {
    if (room.game.done && present(room) > 1 && room.tokens.every((t, i) => !t || room.again.includes(i))) begin(room, room.game.first + 1, now)
  }

  // Một mình: máy chủ mở lượt, chơi xong gửi lại các cú ném để chấm.
  function solo(action, body, me, now) {
    if (action === 'solo') {
      if (!LENGTHS.some(([n]) => n === body.frames)) return [{ error: 'Độ dài ván không hợp lệ.' }, 400]
      const id = randomUUID()
      ticket.run(me.id, body.frames, id, now)
      return [{ id }]
    }
    const row = typeof body.id === 'string' && taken.get(me.id, body.id)
    if (!row) return [{ error: 'Ván này đã được ghi hoặc đã bị thay bằng ván mới.' }, 409]
    const shots = Array.isArray(body.shots) ? body.shots : []
    let match = newMatch({ frames: row.frames })
    for (const shot of shots) {
      match = Array.isArray(shot) && match && bowl(match, { x: shot[0], a: shot[1], p: shot[2], s: shot[3] })?.match
      if (!match) break
    }
    if (!match?.done || now - row.started < FASTEST * shots.length) return [{ error: 'Ván chơi không hợp lệ.' }, 400]
    used.run(me.id, row.id)
    const score = totalOf(match.sheet[0])
    if (score) beat.run(me.id, row.frames, me.name, score, strikesOf(match.sheet[0]), now)
    const best = standing.get(me.id, row.frames)
    return [{ score, best: best?.score || 0, position: best?.position || null }]
  }

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body, open = false, seat
    const capacity = [2, 3, 4].includes(body.size) ? body.size : 2, frames = lengthOf(body.frames)
    if (action === 'quick') {
      // Ưu tiên phòng cùng độ dài ván, không có thì vào phòng cùng số người.
      const rooms = waiting.all(now - WAITING).map(row => JSON.parse(row.state)).filter(r => r.capacity === capacity && !r.players.some(p => p?.id === me.id))
      const found = rooms.find(r => r.frames === frames) || rooms[0]
      open = !found
      action = found ? 'join' : 'create'
      if (found) code = found.code
    }
    let room = action === 'create' ? null : load(code, now)
    if (action === 'create') {
      expire.run(now - HOUR)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      room = { code, open, lobby: open, capacity, frames, started: false, joins: 0, players: Array(capacity).fill(null), tokens: Array(capacity).fill(null), version: 0 }
      deal(room, 0, now)
    }
    if (!room) return fail(action === 'join' ? 'Không tìm thấy phòng. Kiểm tra lại mã.' : 'Phòng đã đóng hoặc hết hạn.', 404)

    if (action === 'create' || action === 'join') {
      seat = room.players.indexOf(null)
      if (room.started || seat < 0) return fail(room.started ? 'Ván đã bắt đầu.' : 'Phòng đã đủ người.')
      room.players[seat] = { ...me, at: room.joins++ }
      room.tokens[seat] = randomUUID()
      if (!room.players.includes(null)) begin(room, 0, now)
    } else seat = seatIn(room, body.token)
    if (seat < 0) return fail('Bạn không thuộc phòng này.', 403)
    const token = room.tokens[seat]

    if (action === 'state') {
      if (!due(room, now)) return [view(room, seat)]
      fire(room, null, now)
    } else if (action === 'start') {
      if (room.started || hostSeat(room) !== seat) return fail('Chỉ chủ phòng bắt đầu được.')
      if (present(room) < 2) return fail('Cần ít nhất 2 người.')
      begin(room, 0, now)
    } else if (action === 'throw') {
      if (!live(room) || room.game.turn !== seat || body.n !== room.game.n) return fail('Chưa đến lượt bạn hoặc lần ném này đã hết giờ.')
      if (body.shot === undefined || !fire(room, body.shot, now)) return fail('Cú ném không hợp lệ.', 400)
    } else if (action === 'again') {
      if (!room.started || !room.game.done || present(room) < 2) return fail('Chưa thể chơi lại lúc này.')
      if (!room.again.includes(seat)) room.again.push(seat)
      rematch(room, now)
    } else if (action === 'leave') {
      if (live(room)) quit(room, seat, now)
      else {
        room.tokens[seat] = null
        if (!room.started) room.players[seat] = null
        room.again = room.again.filter(s => s !== seat)
      }
      if (!present(room)) { remove.run(room.code); return [{}] }
      if (room.started) rematch(room, now)
    } else if (!['create', 'join'].includes(action)) return fail('Yêu cầu không hợp lệ.', 400)

    room.version++
    store.run(room.code, JSON.stringify(room), now)
    if (action === 'leave') return [{}]
    // Bắt đầu ván có thể dồn ghế, nên tìm lại chỗ theo mã ghế.
    seat = seatIn(room, token)
    return seat < 0 ? fail('Bạn bỏ lỡ 3 lần ném liền nên mất ghế.', 403) : [view(room, seat)]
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
    const alone = ['solo', 'score'].includes(action)
    let me = null
    if (alone || ['create', 'join', 'quick'].includes(action)) {
      me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
    }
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
