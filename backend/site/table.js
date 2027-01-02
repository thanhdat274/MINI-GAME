// Khung phòng chung cho các trò theo lượt: tạo, vào, đổi luật, bắt đầu, rời phòng, ghi kết quả.
// Mỗi trò chỉ khai báo luật của mình qua `spec`:
//   id        tên trò, cũng là tiền tố bảng `<id>_rooms`
//   seats     số người nhiều nhất một phòng, `least` là số người thật ít nhất để bắt đầu (mặc định 2)
//   options   { khóa: [các giá trị được chọn] }, giá trị đầu là mặc định
//   begin     (phòng, ghế máy, giờ, số ván) → ván mới; có options.size thì máy bù cho đủ
//   tick      (ván, giờ) → true khi ván tự đổi trạng thái
//   play      (ván, ghế, dữ liệu, giờ) → true khi nước đi hợp lệ
//   view      (ván, ghế) → phần ghế đó được thấy
//   winners   (ván) → các ghế thắng, rỗng là hòa
//   side      (ván, ghế) → phe, mặc định mỗi ghế một phe
const { randomInt } = require('node:crypto')
const { keep, configure, ending, attend, away, regroup, settle } = require('./rooms')

const isBot = id => id.startsWith('bot:')

module.exports = (db, spec) => {
  const { id: src, seats, least = 2, options } = spec
  const table = src + '_rooms', record = ending(db)
  db.exec(`CREATE TABLE IF NOT EXISTS ${table}(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)`)
  const insert = db.prepare(`INSERT OR IGNORE INTO ${table} VALUES(?,?,?,0)`)
  const update = db.prepare(`UPDATE ${table} SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?`)
  const read = db.prepare(`SELECT * FROM ${table} WHERE code=?`)
  const remove = db.prepare(`DELETE FROM ${table} WHERE code=? AND rev=?`)
  const expire = db.prepare(`DELETE FROM ${table} WHERE touched<?`)
  // Người thắng về cùng một phe 'win' để nhiều người cùng thắng vẫn tính đúng.
  const sides = g => {
    const won = spec.winners(g)
    return { winner: won.length ? 'win' : -1, side: i => won.includes(i) ? 'win' : spec.side?.(g, i) ?? i }
  }
  const close = (r, code, now) => {
    const { winner, side } = r.game.phase === 'end' ? sides(r.game) : { winner: -1, side: i => spec.side?.(r.game, i) ?? i }
    settle(record, src, code, r, winner, now, side)
  }
  const most = r => Math.min(seats, r.size || seats)

  return (op, d, id, send) => {
    if (!id) return send({}, 403)
    const now = Date.now(), cut = now - 3600000
    let code = String(d.code)
    const name = String(d.nick || d.name || 'Khách').slice(0, 24)
    const reply = (r, i) => send({
      ...(r.game ? spec.view(r.game, i) : {}), phase: r.game?.phase || 'lobby', match: r.game?.match,
      ...Object.fromEntries(Object.keys(options).map(key => [key, r[key]])),
      names: r.names, bots: r.ids.flatMap((x, j) => isBot(x) ? [j] : []), me: i, code, now, host: r.host ?? 0
    })
    if (op === 'create') {
      const r = { ids: [id], names: [name], public: d.public === true }
      for (const key in options) r[key] = options[key].includes(d[key]) ? d[key] : options[key][0]
      expire.run(cut)
      do { code = String(randomInt(100000, 1000000)) } while (!insert.run(code, JSON.stringify(r), now).changes)
      return reply(r, 0)
    }
    for (let tries = 0; tries < 8; tries++) {
      const row = read.get(code)
      if (!row || row.touched < cut) return send({ error: 'Phòng đã hết hạn.' }, 404)
      const r = JSON.parse(row.data)
      let i = r.ids.indexOf(id), dirty = false
      // Khách đến lúc ván đã xong: đưa cả phòng về phòng chờ để chơi chung ván sau.
      if (i < 0 && op === 'join' && r.game?.phase === 'end') regroup(r, now)
      const g = r.game
      if (i < 0) {
        if (op !== 'join') return send({ error: 'Bạn chưa vào phòng.' }, 403)
        if (g || r.ids.length >= seats) return send({ error: 'Phòng đã đầy hoặc đang chơi.' }, 409)
        i = r.ids.push(id) - 1; r.names.push(name); dirty = true
      }
      if (!g) { r.host = 0; dirty = keep(r, r.names, id, now) || dirty; i = r.ids.indexOf(id) }
      else dirty = attend(r, id, now) || dirty
      const ended = g?.phase === 'end'
      if (g && spec.tick(g, now)) dirty = true
      const isHost = i === (r.host ?? 0)
      if (op === 'leave') {
        // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
        if (r.ids.every((x, j) => j === i || away(r, x, now))) {
          if (!remove.run(code, row.rev).changes) continue
          if (g && !ended) close(r, code, now)
          return send({ left: true })
        }
        if (!g) { r.ids.splice(i, 1); r.names.splice(i, 1) }
        else {
          const over = g.phase === 'end'
          if (!ended) (r.quit ??= []).push([id, r.names[i], !over ? -1 : !spec.winners(g).length ? 0 : spec.winners(g).includes(i) ? 1 : -1, i])
          if (!g.bots.includes(i)) g.bots.push(i)
          r.ids[i] = 'bot:' + i; r.names[i] = 'Máy ' + (i + 1)
          if (isHost) r.host = r.ids.findIndex(x => !away(r, x, now))
        }
        dirty = true
      } else if (!g && op === 'configure' && isHost) {
        dirty = configure(r, d, options) || dirty
      } else if (op === 'start' && isHost && (ended || !g)) {
        if (ended) regroup(r, now)
        // Người đến sau đông hơn số ghế đã chọn thì vẫn cho tất cả cùng chơi.
        if (r.ids.length >= least) {
          if (options.size) while (r.ids.length < most(r)) { r.names.push('Máy ' + (r.ids.length + 1)); r.ids.push('bot:' + r.ids.length) }
          const bots = r.ids.flatMap((x, j) => isBot(x) ? [j] : [])
          r.game = { ...spec.begin(r, bots, now), bots, match: (r.match || 0) + 1 }; r.quit = []
        } else if (!ended) return send({ error: `Cần ít nhất ${least} người để bắt đầu.` }, 409)
        i = r.ids.indexOf(id); dirty = true
      } else if (op === 'play') {
        if (g && g.match === d.match && g.phase !== 'end' && spec.play(g, i, d, now)) { spec.tick(g, now); dirty = true }
      } else if (!['sync', 'join', 'configure'].includes(op)) return send({ error: 'Chỉ chủ phòng mới bắt đầu được.' }, 409)
      if (!dirty) return reply(r, i)
      if (update.run(JSON.stringify(r), now, code, row.rev).changes) {
        if (!ended && g?.phase === 'end') close(r, code, now)
        return op === 'leave' ? send({ left: true }) : reply(r, i)
      }
    }
    send({ error: 'Phòng đang bận.' }, 409)
  }
}
