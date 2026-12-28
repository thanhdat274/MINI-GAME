const { dayOf } = require('../../../frontend/src/games/ship/progress.mjs')
const { award, gain, goals, puzzle, styles, today } = require('../../../frontend/src/games/mandarin/challenges.mjs')
const { newGame, play, winner } = require('../../../frontend/src/games/mandarin/rules.mjs')

function validMove(at, dir) {
  return Number.isInteger(at) && at > 0 && at < 12 && Math.abs(dir) === 1 && typeof dir === 'number'
}
function verify(event, player, score) {
  const { kind, day, proof, round } = event
  if (kind === 'style') return styles.some(([id]) => id === proof)
  if (kind === 'online') return typeof round === 'string' && dayOf(score.get(round, player)?.finished) === day
  if (kind === 'puzzle') {
    if (!validMove(proof?.at, proof?.dir)) return false
    const { game, target } = puzzle(day), frames = []
    return play(game, proof.at, proof.dir, frames) && gain(frames) >= target
  }
  if (!['win','finish'].includes(kind) || typeof proof?.moves !== 'string' ||
      !/^[a-x]{1,200}$/.test(proof.moves) || ![0,1].includes(proof.first) || typeof proof.protect !== 'boolean') return false
  let game = newGame(proof)
  for (const letter of proof.moves) {
    const code = letter.charCodeAt(0) - 97
    game = play(game, code >> 1, code & 1 ? 1 : -1)
    if (!game) return false
  }
  return game.done && (winner(game) > 0) === (kind === 'win')
}

const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 1000000 ? n : 0
function migrate(state, old, day) {
  const stars = count(old.stars), streak = count(old.streak)
  const style = styles.find(([id, , cost]) => id === old.style && cost <= stars)
  if (stars > state.stars || !state.stars) {
    state.style = style?.[0] || state.style
    state.streak = streak
  }
  state.stars = Math.max(state.stars, stars)
  state.best = Math.max(state.best, streak, count(old.best))
  if (old.day === day && Array.isArray(old.done)) {
    state.done = goals.map(([key]) => key).filter(key => state.done.includes(key) || old.done.includes(key))
  }
  return state
}

module.exports = db => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mandarin_progress(player TEXT PRIMARY KEY, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS mandarin_receipts(player TEXT, id TEXT, PRIMARY KEY(player,id));
    CREATE TABLE IF NOT EXISTS mandarin_days(player TEXT, day INTEGER, goals TEXT, PRIMARY KEY(player,day));
  `)
  const load = db.prepare('SELECT state FROM mandarin_progress WHERE player=?')
  const put = db.prepare('INSERT OR REPLACE INTO mandarin_progress VALUES(?,?)')
  const seen = db.prepare('SELECT 1 AS ok FROM mandarin_receipts WHERE player=? AND id=?')
  const mark = db.prepare('INSERT INTO mandarin_receipts VALUES(?,?)')
  const daily = db.prepare('SELECT goals FROM mandarin_days WHERE player=? AND day=?')
  const saveDay = db.prepare('INSERT OR REPLACE INTO mandarin_days VALUES(?,?,?)')
  const score = db.prepare('SELECT finished FROM mandarin_scores WHERE game=? AND player=?')
  return (body, member, now, send) => {
    if (!member || body.name !== member || body.type !== 'user') return send({ error: 'Hãy đăng nhập lại đúng tài khoản.' }, 401)
    const player = 'user:' + member, day = dayOf(now), event = body.event
    const read = () => today(JSON.parse(load.get(player)?.state || 'null'), day)
    if (!event) return send(read())
    if (typeof event.id !== 'string' || !/^[a-z0-9-]{12,64}$/.test(event.id)) return send({ error: 'Mã đồng bộ không hợp lệ.' }, 400)
    let state, error
    db.exec('BEGIN IMMEDIATE')
    try {
      state = read()
      if (!seen.get(player, event.id)) {
        const when = event.day
        if (event.kind === 'import' && event.proof && typeof event.proof === 'object') {
          migrate(state, event.proof, day)
        } else if (!Number.isInteger(when) || when < 0 || when > day || !verify(event, player, score)) {
          error = 'Không xác nhận được kết quả.'
        } else if (event.kind === 'style') {
          if (styles.some(([id, , cost]) => id === event.proof && cost <= state.stars)) state.style = event.proof
          else error = 'Chưa mở khóa bàn cờ.'
        } else {
          const done = when === day ? state.done : JSON.parse(daily.get(player, when)?.goals || '[]')
          const updated = award({ ...state, done }, event.kind)
          if (when !== day) saveDay.run(player, when, JSON.stringify(updated.done))
          state = { ...updated, done: when === day ? updated.done : state.done }
          if (event.kind === 'online') state.round = event.round
        }
        if (!error) {
          put.run(player, JSON.stringify(state))
          saveDay.run(player, day, JSON.stringify(state.done))
          mark.run(player, event.id)
        }
      }
      db.exec('COMMIT')
    } catch (err) { db.exec('ROLLBACK'); throw err }
    return error ? send({ error }, 422) : send(state)
  }
}
