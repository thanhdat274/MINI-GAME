const { randomUUID } = require('node:crypto')
const { DIFFICULTIES, generatePuzzle } = require('../../../frontend/src/games/sudoku/engine.js')
const who = require('../../core/who')
const duel = require('./duel')

module.exports = function sudoku(db, clock = Date.now) {
  db.exec(`CREATE TABLE IF NOT EXISTS sudoku_games (
    game TEXT PRIMARY KEY, player TEXT NOT NULL, name TEXT NOT NULL, solution TEXT,
    points INTEGER NOT NULL, started INTEGER NOT NULL, finished INTEGER);
    CREATE INDEX IF NOT EXISTS sudoku_owner ON sudoku_games(player,finished)`)
  const add = db.prepare('INSERT INTO sudoku_games VALUES(?,?,?,?,?,?,NULL)')
  const clean = db.prepare('DELETE FROM sudoku_games WHERE finished IS NULL AND started<?')
  const finish = db.prepare('UPDATE sudoku_games SET finished=?,solution=NULL WHERE game=? AND player=? AND finished IS NULL AND solution=?')
  const result = db.prepare('SELECT points FROM sudoku_games WHERE game=? AND player=? AND finished IS NOT NULL')
  const rooms = duel(db, clock)
  return (action, body, member, send, guest) => {
    const me = who(body, member, guest)
    if (me.error) return send({error:me.error}, me.status)
    if (['create','join','sync','go','configure','leave'].includes(action)) return rooms(action, body, me, send)
    const now = clock()
    if (action === 'start') {
      const points = DIFFICULTIES.findIndex(d => d.id === body.difficulty) + 1
      if (!points) return send({error:'Độ khó không hợp lệ.'}, 400)
      const { puzzle, solution } = generatePuzzle(body.difficulty)
      const game = randomUUID()
      clean.run(now - 30 * 86400000)
      add.run(game, me.id, me.name, solution.join(''), points, now)
      return send({ game, puzzle })
    }
    if (action === 'finish' && typeof body.game === 'string' && typeof body.board === 'string' && /^[1-9]{81}$/.test(body.board)) {
      finish.run(now, body.game, me.id, body.board)
      const row = result.get(body.game, me.id)
      if (row) return send(row)
    }
    return send({error:'Không xác nhận được ván Sudoku.'}, 400)
  }
}
