const { randomInt } = require('node:crypto')
const { start, act, tick, view, isInt, newSeed, themes, levels } = require('../../../frontend/src/games/escape/rules.mjs')
const { keep, ending, attend, away, regroup, settle } = require('../../site/rooms')

const SIZE = 8
// theme -1: mỗi ván bốc một phòng ngẫu nhiên.
const themeOK = t => t === -1 || isInt(t, themes.length)

module.exports = (db, clock = Date.now) => {
  const record = ending(db)
  // Cả đội cùng một phe: thoát được thì cùng thắng, hết giờ hoặc bỏ dở thì cùng thua.
  const close = (r, code, now) => settle(record, 'escape', code, r, r.game.winner ?? 99, now, () => 0)
  db.exec('CREATE TABLE IF NOT EXISTS escape_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
  const insert = db.prepare('INSERT OR IGNORE INTO escape_rooms VALUES(?,?,?,0)')
  const update = db.prepare('UPDATE escape_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
  const read = db.prepare('SELECT * FROM escape_rooms WHERE code=?')

  return (op, d, id, send) => {
    if (!id) return send({}, 403)
    const now = clock(), cut = now - 3600000
    const name = String(d.nick || d.name || 'Khách').slice(0, 24)
    let code = String(d.code)

    // Chỉ gửi những gì cả đội đã tìm ra. Hạt giống và đáp án ở lại máy chủ.
    const reply = (r, i, result) => send({
      ...r.game ? view(r.game) : { phase: 'lobby' }, setup: { theme: r.theme, level: r.level, timed: r.timed },
      names: r.names, gone: r.ids.map(x => away(r, x, now)), me: i, host: r.host ?? 0, size: SIZE, code, now, result
    })

    if (op === 'create') {
      const r = { theme: themeOK(d.theme) ? d.theme : -1, level: isInt(d.level, levels.length) ? d.level : 0, timed: d.timed !== false, ids: [id], names: [name], public: d.public === true }
      db.prepare('DELETE FROM escape_rooms WHERE touched<?').run(cut)
      do code = String(randomInt(100000, 1000000)); while (!insert.run(code, JSON.stringify(r), now).changes)
      return reply(r, 0)
    }

    for (let tries = 0; tries < 8; tries++) {
      const row = read.get(code)
      if (!row || row.touched < cut) return send({ error: 'Phòng đã hết hạn.' }, 404)
      const r = JSON.parse(row.data)
      let i = r.ids.indexOf(id), dirty = false, result
      // Khách đến lúc ván đã xong: đưa cả phòng về phòng chờ để chơi chung ván sau.
      if (i < 0 && op === 'join' && r.game?.phase === 'end') regroup(r, now)
      const g = r.game
      if (i < 0) {
        if (op !== 'join') return send({ error: 'Bạn chưa vào phòng.' }, 403)
        if (g || r.ids.length >= SIZE) return send({ error: 'Phòng đã đầy hoặc đang chơi.' }, 409)
        i = r.ids.push(id) - 1
        r.names.push(name)
        dirty = true
      }
      if (g) dirty = attend(r, id, now) || dirty
      else {
        dirty = keep(r, r.names, id, now) || dirty
        i = r.ids.indexOf(id)
      }
      const ended = g?.phase === 'end'
      if (g && tick(g, now)) dirty = true

      if (op === 'leave') {
        // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
        if (r.ids.every((x, j) => j === i || away(r, x, now))) {
          if (!db.prepare('DELETE FROM escape_rooms WHERE code=? AND rev=?').run(code, row.rev).changes) continue
          if (g && !ended) close(r, code, now)
          return send({ left: true })
        }
        if (g) {
          if (!ended) (r.quit ??= []).push([id, r.names[i], -1, i])
          r.ids[i] = 'bot:' + i
          if (i === (r.host ?? 0)) r.host = r.ids.findIndex(x => !away(r, x, now))
        } else {
          r.ids.splice(i, 1)
          r.names.splice(i, 1)
        }
        dirty = true
      } else if (op === 'configure') {
        if (g || i !== (r.host ?? 0)) return send({ error: 'Chỉ chủ phòng chọn được trước ván.' }, 409)
        if (!themeOK(d.theme) || !isInt(d.level, levels.length) || typeof d.timed !== 'boolean') return send({ error: 'Lựa chọn không hợp lệ.' }, 400)
        Object.assign(r, { theme: d.theme, level: d.level, timed: d.timed })
        dirty = true
      } else if (op === 'start') {
        if (i !== (r.host ?? 0) || g && !ended || !g && r.ids.length < 2) return send({ error: 'Cần chủ phòng và ít nhất hai người.' }, 409)
        if (ended) regroup(r, now)
        // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
        if (r.ids.length >= 2) {
          r.game = start({ theme: r.theme < 0 ? randomInt(themes.length) : r.theme, level: r.level, timed: r.timed, seed: newSeed(), players: r.ids.length, now, match: (r.match || 0) + 1 })
          r.quit = []
        }
        i = r.ids.indexOf(id)
        dirty = true
      } else if (op === 'act') {
        // Ván vừa khép lại hoặc thao tác của ván trước thì chỉ gửi lại trạng thái mới.
        if (g?.phase === 'play' && g.match === d.match) {
          result = act(g, i, d.act, now) ?? { ok: false, text: 'Không làm được việc này.' }
          dirty = true
        }
      } else if (op !== 'sync' && op !== 'join') return send({ error: 'Không có thao tác này.' }, 400)

      if (!dirty) return reply(r, i)
      if (update.run(JSON.stringify(r), now, code, row.rev).changes) {
        if (!ended && g?.phase === 'end') close(r, code, now)
        return op === 'leave' ? send({ left: true }) : reply(r, i, result)
      }
    }
    send({ error: 'Phòng đang bận.' }, 409)
  }
}
