// Đua Sudoku 2 người: cùng một đề, ai điền đúng cả bàn trước thì thắng. Đáp án chỉ nằm ở máy chủ.
const { randomInt } = require('node:crypto')
const { DIFFICULTIES, generatePuzzle } = require('../../../frontend/src/games/sudoku/engine.js')
const { keep, attend, away } = require('../../site/rooms')

module.exports = function duel(db, clock = Date.now) {
  db.exec('CREATE TABLE IF NOT EXISTS sudoku_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
  const insert = db.prepare('INSERT OR IGNORE INTO sudoku_rooms VALUES(?,?,?,0)')
  const update = db.prepare('UPDATE sudoku_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
  const close = db.prepare('DELETE FROM sudoku_rooms WHERE code=? AND rev=?')
  const read = db.prepare('SELECT * FROM sudoku_rooms WHERE code=?')
  const level = id => DIFFICULTIES.some(d => d.id === id) ? id : 'medium'
  return (op, d, me, send) => {
    const now = clock(), cut = now - 3600000
    const fail = (error, status = 400) => send({ error }, status)
    let code = String(d.code)
    const reply = (r, i) => {
      const g = r.game
      send({ code, me: i, host: r.host ?? 0, names: r.names, difficulty: r.difficulty, now,
        game: g && { match: g.match, puzzle: g.puzzle, filled: g.filled, winner: g.winner, started: g.started, ended: g.ended } })
    }
    if (op === 'create') {
      const r = { ids: [me.id], names: [me.name], public: d.public === true, difficulty: level(d.difficulty), host: 0, game: null }
      db.prepare('DELETE FROM sudoku_rooms WHERE touched<?').run(cut)
      do { code = String(randomInt(100000, 1000000)) } while (!insert.run(code, JSON.stringify(r), now).changes)
      return reply(r, 0)
    }
    if (!['join', 'sync', 'go', 'configure', 'leave'].includes(op)) return fail('Yêu cầu không hợp lệ.')
    for (let tries = 0; tries < 8; tries++) {
      const row = read.get(code)
      if (!row || row.touched < cut) return fail('Phòng đã đóng hoặc hết hạn.', 404)
      const r = JSON.parse(row.data)
      let i = r.ids.indexOf(me.id), dirty = false
      if (i < 0) {
        if (op !== 'join') return fail('Bạn chưa vào phòng.', 403)
        // Ván đã xong mà đối thủ bỏ đi thì người mới vào thế chỗ.
        if (r.game && r.game.winner !== null) {
          const stay = r.ids.findIndex(id => !away(r, id, now))
          r.ids = stay < 0 ? [] : [r.ids[stay]]; r.names = stay < 0 ? [] : [r.names[stay]]; r.host = 0; r.game = null
        }
        if (r.game || r.ids.length >= 2) return fail('Phòng đã đủ người.', 409)
        i = r.ids.push(me.id) - 1; r.names.push(me.name); dirty = true
      }
      const g = r.game
      if (!g) { dirty = keep(r, r.names, me.id, now) || dirty; i = r.ids.indexOf(me.id) }
      else dirty = attend(r, me.id, now) || dirty
      if (op === 'leave') {
        if (g && g.winner === null) g.winner = 1 - i, g.ended = now
        if (r.ids.every((id, j) => j === i || away(r, id, now))) {
          if (!close.run(code, row.rev).changes) continue
          return send({ left: true })
        }
        r.ids.splice(i, 1); r.names.splice(i, 1); r.host = 0; r.game = null; dirty = true
      } else if (op === 'configure') {
        if (i !== r.host || g) return fail('Chỉ chủ phòng đổi được trước khi bắt đầu.', 403)
        r.difficulty = level(d.difficulty); dirty = true
      } else if (op === 'go') {
        if (i !== r.host || r.ids.length < 2 || g && g.winner === null) return fail('Chủ phòng cần đủ 2 người để bắt đầu.')
        const { puzzle, solution } = generatePuzzle(r.difficulty)
        const filled = puzzle.filter(Boolean).length
        r.game = { match: (g?.match || 0) + 1, puzzle, solution: solution.join(''), filled: [filled, filled], winner: null, started: now }
        dirty = true
      } else if (op === 'sync' && g && g.winner === null && d.match === g.match && typeof d.board === 'string' && /^[0-9]{81}$/.test(d.board)) {
        const filled = [...d.board].filter(v => v !== '0').length
        if (filled !== g.filled[i]) { g.filled[i] = filled; dirty = true }
        if (d.board === g.solution) { g.winner = i; g.ended = now; dirty = true }
      }
      if (!dirty) return reply(r, i)
      if (update.run(JSON.stringify(r), now, code, row.rev).changes) return op === 'leave' ? send({ left: true }) : reply(r, i)
    }
    fail('Phòng đang bận.', 409)
  }
}
