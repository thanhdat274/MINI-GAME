// Phòng Bida 8 bóng và 9 bóng online. Máy chủ chạy lại vật lý tất định cho mỗi cú đánh để đồng bộ công bằng.
const { randomInt, randomUUID } = require('node:crypto')
const { chooseAfterBreak, launchShot, newMatch, simulateShot } = require('../../../frontend/src/games/bida/rules.mjs')
const who = require('../../core/who')

const HOUR = 3600000
const WAITING = 30000
const AWAY = 90000 // Tab bị ẩn vẫn hỏi ít nhất mỗi phút một lần, nên im lâu hơn mức này mới coi là mất kết nối.
const finite = n => typeof n === 'number' && Number.isFinite(n)

module.exports = function bida(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS bida_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL)`)

  const record = require('../../site/results').recorder(db)
  const get = db.prepare('SELECT state FROM bida_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO bida_rooms VALUES(?,?,?)')
  // Hỏi trạng thái chỉ ghi giờ có mặt, không ghi đè cú đánh vừa lưu.
  const touch = db.prepare("UPDATE bida_rooms SET updated=?1,state=json_set(state,?2,?1) WHERE code=?3")
  const remove = db.prepare('DELETE FROM bida_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM bida_rooms WHERE updated<=?')
  const waiting = db.prepare("SELECT code,state FROM bida_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.since')")

  const kindOf = value => ['9', 'carom'].includes(value) ? value : '8'
  const load = (code, now) => {
    const row = typeof code === 'string' && get.get(code, now - HOUR)
    return row ? JSON.parse(row.state) : null
  }

  const away = (room, seat, now) => Boolean(room.seen?.[seat]) && now - room.seen[seat] > AWAY
  // Kết thúc ván: ghi cho cả hai người, mỗi ván một lần.
  function finish(room, winner, now) {
    for (const [i, p] of room.players.entries()) record('bida', room.match, p, i === winner ? 1 : -1, true, now)
  }

  const view = (room, seat, now) => ({
    code: room.code,
    token: room.tokens[seat],
    seat,
    names: room.players.map(p => p.name),
    match: room.match,
    away: room.players.length === 2 && away(room, 1 - seat, now),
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
        return r.players.length === 1 && r.players[0].id !== me.id && kindOf(r.game.kind) === kindOf(body.kind) &&
          (r.game.kind !== 'carom' || r.game.rails === newMatch({ kind: 'carom', rails: body.rails }).rails)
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
      const callPocket = ['free', 'all'].includes(body?.callPocket) ? body.callPocket : '8ball'
      const room = {
        code: newCode,
        players: [{ id: me.id, name: me.name }],
        tokens: [token],
        open,
        lobby: open, // Phòng riêng không hiện mã ở sảnh.
        since: now,
        seen: [now],
        match: randomUUID(),
        left: null,
        again: [],
        lastShot: null,
        version: 1,
        game: newMatch({ mode: 'online', callPocket, kind: kindOf(body?.kind), rails: body?.rails, target: body?.target })
      }
      store.run(newCode, JSON.stringify(room), now)
      return [view(room, 0, now), 200]
    }

    const room = load(code, now)
    if (!room) return fail('Phòng không tồn tại hoặc đã hết hạn', 404)

    if (action === 'join') {
      if (room.left !== null) return fail('Phòng đã đóng', 410)
      // Cùng một người mở lại link thì về ghế cũ, không tự đấu với mình.
      const existing = room.players.findIndex((p, i) => p.id === me.id || room.tokens[i] === body.token)
      if (existing >= 0) return [view(room, existing, now), 200]
      if (room.players.length >= 2) return fail('Phòng đã đủ 2 người', 409)
      const token = randomUUID()
      room.players.push({ id: me.id, name: me.name })
      room.tokens.push(token)
      room.seen[1] = now
      room.open = false
      room.lobby = false
      room.version++
      store.run(code, JSON.stringify(room), now)
      return [view(room, 1, now), 200]
    }

    const seat = room.tokens.indexOf(body?.token)
    if (seat < 0) return fail('Bạn không ở trong phòng này', 403)

    room.seen ||= []
    room.seen[seat] = now
    if (action === 'state') {
      touch.run(now, `$.seen[${seat}]`, code)
      return [view(room, seat, now), 200]
    }

    if (action === 'shoot') {
      if (room.players.length < 2) return fail('Chưa có đối thủ', 409)
      if (room.left !== null) return fail('Đối thủ đã rời phòng', 410)
      if (room.game.winner !== null) return fail('Ván đã kết thúc', 409)
      if (room.game.turn !== seat) return fail('Chưa đến lượt bạn', 409)
      if (room.game.choice) return fail('Hãy chọn đánh tiếp hoặc phá lại trước', 409)
      const { placeCue: cue, calledPocket: pocket } = body
      if (![body.angle, body.power, body.spinX ?? 0, body.spinY ?? 0].every(finite) || (cue && !(finite(cue.x) && finite(cue.y))) ||
        (pocket != null && ![0, 1, 2, 3, 4, 5].includes(pocket))) return fail('Cú đánh không hợp lệ', 400)
      const shot = {
        angle: body.angle,
        power: body.power,
        spinX: body.spinX || 0,
        spinY: body.spinY || 0,
        placeCue: body.placeCue || null,
        calledPocket: body.calledPocket ?? null,
        push: body.push === true
      }
      const balls = launchShot(room.game, shot)
      room.game = simulateShot(room.game, shot)
      room.version++
      room.lastShot = {
        seat,
        balls, // Để hai máy cùng chạy lại cảnh bi lăn.
        version: room.version
      }
      store.run(code, JSON.stringify(room), now)
      if (room.game.winner !== null) finish(room, room.game.winner, now)
      return [view(room, seat, now), 200]
    }

    if (action === 'choose') {
      if (room.left !== null || room.game.turn !== seat) return fail('Chưa đến lượt bạn', 409)
      const next = chooseAfterBreak(room.game, body.pick)
      if (!next) return fail('Lựa chọn không hợp lệ', 400)
      room.game = next
      room.version++
      store.run(code, JSON.stringify(room), now)
      return [view(room, seat, now), 200]
    }

    if (action === 'again') {
      if (room.players.length < 2 || room.left !== null || room.game.winner === null) return fail('Không thể chơi lại', 409)
      if (!room.again.includes(seat)) room.again.push(seat)
      if (room.again.length === 2) {
        room.game = newMatch({ mode: 'online', callPocket: room.game.callPocket || '8ball', kind: kindOf(room.game.kind), rails: room.game.rails, target: room.game.target })
        room.again = []
        room.lastShot = null
        room.match = randomUUID()
      }
      room.version++
      store.run(code, JSON.stringify(room), now)
      return [view(room, seat, now), 200]
    }

    if (action === 'leave') {
      // Người còn lại rời sau thì chỉ đóng phòng, ván đã tính rồi.
      if (room.left !== null) {
        if (room.left !== seat) remove.run(code)
        return [{ ok: true }, 200]
      }
      room.left = seat
      // Bỏ ván đang đánh thì thua, trừ khi đối thủ đã mất kết nối.
      if (room.players.length === 2 && room.game.winner === null && room.game.shots > 0) {
        const winner = away(room, 1 - seat, now) ? seat : 1 - seat
        room.game = { ...room.game, winner, winReason: 'left', lastEvent: `${room.players[1 - winner].name} ${winner === seat ? 'mất kết nối' : 'đã rời phòng'}.` }
        finish(room, winner, now)
      }
      room.open = false
      room.version++
      if (room.players.length < 2) remove.run(code)
      else store.run(code, JSON.stringify(room), now)
      return [{ ok: true }, 200]
    }

    return fail('Hành động không hợp lệ', 404)
  }

  return (action, body, member, send, guest) => {
    body ||= {}
    const me = who(body, member, guest)
    if (me.error) return send({ error: me.error }, me.status)
    const [data, status] = run(action, body, me, clock())
    send(data, status)
  }
}
