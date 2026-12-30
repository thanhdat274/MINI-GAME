const { randomInt } = require('node:crypto')
const { ONLINE, TPS, LAG, MAX_RIDERS, BIKES, matchOf, rider, statsOf, runBot, replay, validLog, rank, teamOf } = require('../../../frontend/src/games/moto/rules.mjs')
const { keep, ending, attend, away, regroup, settle } = require('../../site/rooms')
const COUNTDOWN = 3500, CLOSING = 30 * TPS
const matches = new Map() // Chỉ nhớ đường đua để khỏi dựng lại, mất cũng không sao.
function matchFor({ mode, seed }) {
  const key = mode + seed
  if (!matches.has(key)) { if (matches.size > 50) matches.clear(); matches.set(key, matchOf({ mode, seed })) }
  return matches.get(key)
}
const elapsed = (g, now) => Math.floor((now - g.begin) * TPS / 1000)
const racing = g => g.mode === 'race' || g.mode === 'team'
// Đuổi kịp giờ thật cho người mất mạng, đóng đường đua 30 giây sau người đầu tiên về đích, rồi xếp hạng khi mọi người xong.
function advance(r, now) {
  const g = r.game
  if (g.phase === 'end') return false
  const match = matchFor(g), late = elapsed(g, now) - LAG
  let changed = false
  const first = racing(g) ? Math.min(...g.riders.filter(s => s?.done && !s.out).map(s => s.done)) : Infinity
  g.riders.forEach((s, i) => {
    if (!s || s.done) return
    if (s.t < late) { replay(match, statsOf(g.bikes[i]), s, [[s.t, 0]], Math.min(late, first + CLOSING)); changed = true }
    if (!s.done && s.t >= first + CLOSING) { s.done = s.t; s.out = true; changed = true }
  })
  if (g.riders.some(s => s && !s.done)) return changed
  // Máy chạy theo seed nên chỉ cần tính một lần lúc kết thúc, khớp với hình ảnh trên máy người chơi.
  g.riders = g.riders.map((s, i) => s || runBot(match, i, g.level, undefined, racing(g) ? first + CLOSING : Infinity))
  Object.assign(g, rank(g.mode, g.riders), { phase: 'end', endedAt: now })
  return true
}
module.exports = db => {
  const record = ending(db)
  db.exec('CREATE TABLE IF NOT EXISTS moto_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
  const insert = db.prepare('INSERT OR IGNORE INTO moto_rooms VALUES(?,?,?,0)')
  const update = db.prepare('UPDATE moto_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
  const read = db.prepare('SELECT * FROM moto_rooms WHERE code=?')
  const finish = (r, code, now) => settle(record, 'moto', code, r, r.game.winner ?? -1, now, r.game.mode === 'team' ? teamOf : undefined)
  return (op, d, id, send) => {
    if (!id) return send({}, 403)
    const now = Date.now(), cut = now - 3600000
    let code = String(d.code)
    const name = String(d.nick || d.name || 'Khách').slice(0, 24)
    const bike = Number.isInteger(d.bike) && BIKES[d.bike] ? d.bike : 0
    const mode = ONLINE.includes(d.mode) ? d.mode : null
    const reply = (r, i) => send({ ...r.game, phase: r.game?.phase || 'lobby', names: r.names, me: i, code, now, host: r.host ?? 0,
      mode: r.game?.mode || r.mode, room: r.mode, public: r.public, bikes: r.game?.bikes || r.ids.map(x => r.bikes[x] || 0) })
    if (op === 'create') {
      const r = { ids: [id], names: [name], bikes: { [id]: bike }, mode: mode || 'race', size: MAX_RIDERS, public: d.public === true }
      db.prepare('DELETE FROM moto_rooms WHERE touched<?').run(cut)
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
        if (g || r.ids.length >= MAX_RIDERS) return send({ error: 'Phòng đã đầy hoặc đang chơi.' }, 409)
        r.bikes[id] = bike; i = r.ids.push(id) - 1; r.names.push(name); dirty = true
      }
      if (!g) { dirty = keep(r, r.names, id, now) || dirty; i = r.ids.indexOf(id) }
      else dirty = attend(r, id, now) || dirty
      const ended = g?.phase === 'end'
      if (g && !ended && op === 'sync' && g.match === d.match && d.log !== undefined) {
        if (!validLog(d.log) || !Number.isInteger(d.to)) return send({ error: 'Dữ liệu không hợp lệ.' }, 400)
        const s = g.riders[i], to = Math.min(d.to, elapsed(g, now) + 8) // Không cho chạy trước giờ thật.
        if (s && !s.done && to > s.t) { replay(matchFor(g), statsOf(g.bikes[i]), s, d.log, to); dirty = true }
      }
      if (g && advance(r, now)) dirty = true
      if (op === 'leave') {
        // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
        if (r.ids.every((x, j) => j === i || away(r, x, now))) {
          if (!db.prepare('DELETE FROM moto_rooms WHERE code=? AND rev=?').run(code, row.rev).changes) continue
          if (g && !ended) finish(r, code, now)
          return send({ left: true })
        }
        if (!g) { r.ids.splice(i, 1); r.names.splice(i, 1); delete r.bikes[id] }
        else {
          if (!ended) {
            const side = g.mode === 'team' ? teamOf(i) : i
            ;(r.quit ??= []).push([id, r.names[i], g.phase !== 'end' ? -1 : g.winner < 0 ? 0 : g.winner === side ? 1 : -1, i])
          }
          const s = g.riders[i]
          if (!ended && s) { s.left = s.out = true; s.done ||= Math.max(1, s.t) }
          r.ids[i] = 'bot:' + i
          r.names[i] += ' (đã rời)'
          if (i === (r.host ?? 0)) r.host = r.ids.findIndex(x => !away(r, x, now))
          advance(r, now)
        }
        dirty = true
      } else if (op === 'setup' && !g) {
        if (Number.isInteger(d.bike) && r.bikes[id] !== bike) { r.bikes[id] = bike; dirty = true }
        if (mode && i === (r.host ?? 0) && r.mode !== mode) { r.mode = mode; dirty = true }
      } else if (op === 'start' && i === (r.host ?? 0) && (ended || !g && r.ids.length >= 2)) {
        if (ended) regroup(r, now)
        if (mode) r.mode = mode
        // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
        if (r.ids.length >= 2) {
          // Thêm máy cho đủ bốn xe, và cho chẵn khi đấu đội.
          while (r.ids.length < 4 || r.mode === 'team' && r.ids.length % 2) { r.names.push('Máy ' + (r.ids.length + 1)); r.ids.push('bot:' + r.ids.length) }
          const seed = randomInt(1, 2 ** 31), match = matchFor({ mode: r.mode, seed })
          r.game = { phase: 'play', match: (r.match || 0) + 1, mode: r.mode, seed, level: .5, begin: now + COUNTDOWN,
            bikes: r.ids.map((x, j) => x.startsWith('bot:') ? j % BIKES.length : r.bikes[x] || 0),
            bots: r.ids.flatMap((x, j) => x.startsWith('bot:') ? [j] : []), riders: r.ids.map(x => x.startsWith('bot:') ? null : rider(match)) }
          r.quit = []
        }
        i = r.ids.indexOf(id); dirty = true
      } else if (!['sync', 'join', 'setup'].includes(op)) return send({ error: 'Cần chủ phòng và ít nhất hai người.' }, 409)
      if (!dirty) return reply(r, i)
      if (update.run(JSON.stringify(r), now, code, row.rev).changes) {
        if (!ended && g?.phase === 'end' && r.game === g) finish(r, code, now)
        return op === 'leave' ? send({ left: true }) : reply(r, i)
      }
    }
    send({ error: 'Phòng đang bận.' }, 409)
  }
}
