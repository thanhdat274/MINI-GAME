// Phòng Đuổi hình bắt chữ: 2–8 người cùng nhìn một hình, máy chủ giữ đáp án, chấm và tính giờ.
// Không có đồng hồ chạy nền: mỗi yêu cầu tự đẩy phòng tới đúng giai đoạn theo giờ hiện tại.
const { randomInt } = require('node:crypto')
const { ROOM, autoOpen, board, byId, cleanSettings, isRight, openOrder, roomPoints, roomQueue, unitAt } = require('../../../frontend/src/games/rebus/rules.mjs')
const who = require('../../core/who')
const HOUR = 3600000, TOUCH = 8000, AWAY = 40000, TRIES = 6

const random = () => randomInt(2 ** 32) / 2 ** 32
const active = r => r.players.filter(p => !p.left)
const here = (p, now) => !p.left && now - p.seen < AWAY

function ask(r, at) {
  const puzzle = byId.get(r.queue[r.round])
  const { byLetter, sizes, tiles } = board(puzzle, random)
  Object.assign(r, { phase: 'play', at, until: at + r.settings.seconds * 1000, board: { byLetter, sizes, tiles }, right: [] })
}
function reveal(r, at) {
  Object.assign(r, { phase: 'show', at, until: at + ROOM.reveal * 1000 })
}
function finish(r, at) {
  Object.assign(r, { phase: 'over', at, until: 0, finished: at })
}
function start(r, now) {
  r.players = r.players.filter(p => here(p, now))
  for (const p of r.players) Object.assign(p, { points: 0, right: 0 })
  Object.assign(r, { match: r.match + 1, round: 0, queue: roomQueue(r.settings, random), host: r.host })
  ask(r, now)
}
// Đẩy phòng theo thời gian. Trả về true khi có thay đổi.
function advance(r, now) {
  let changed = false
  while (r.until && now >= r.until) {
    const at = r.until
    changed = true
    if (r.phase === 'play') reveal(r, at)
    else if (r.round + 1 >= r.settings.rounds || active(r).length < 2) finish(r, at)
    // Không ai hỏi phòng lúc hết giờ thì câu mới bắt đầu từ bây giờ, để không trôi câu nào khi mọi người mất mạng.
    else { r.round++; ask(r, now - at > 2000 ? now : at) }
  }
  // Ai cũng đã trả lời đúng thì không cần đợi hết giờ. Người mất mạng không giữ chân cả phòng.
  if (r.phase === 'play') {
    const waiting = r.players.filter(p => here(p, now) && !r.right.some(x => x.id === p.id))
    if (r.right.length && !waiting.length) { reveal(r, now); changed = true }
  }
  if (['lobby', 'over'].includes(r.phase)) {
    const stay = r.players.filter(p => here(p, now))
    if (r.phase === 'lobby' && stay.length && stay.length < r.players.length) { r.players = stay; changed = true }
    if (stay.length && !stay.some(p => p.id === r.host)) { r.host = stay[0].id; changed = true }
  } else if (active(r).length && !active(r).some(p => p.id === r.host)) { r.host = active(r)[0].id; changed = true }
  return changed
}

function view(r, id, now) {
  const { code, phase, settings, match, round } = r
  const out = {
    code, phase, settings, match, round, version: r.version, host: r.host === id, left: Math.max(0, r.until - now),
    players: r.players.map(p => ({ name: p.name, me: p.id === id, host: p.id === r.host, points: p.points, right: p.right, left: Boolean(p.left), away: !here(p, now),
      got: r.right?.find(x => x.id === p.id)?.points ?? null }))
  }
  if (phase !== 'play' && phase !== 'show') return out
  const puzzle = byId.get(r.queue[round])
  out.picture = { scene: puzzle.scene, icons: puzzle.parts.map(p => p.icon) }
  out.board = r.board
  const solved = r.right.some(x => x.id === id)
  if (phase === 'show' || solved) return { ...out, solved, answer: puzzle.answer, hint: puzzle.hint, words: puzzle.parts.map(p => p.word) }
  const cells = r.board.sizes.reduce((a, b) => a + b, 0), passed = now - r.at, total = r.settings.seconds * 1000
  const open = openOrder(puzzle).slice(0, autoOpen(passed, total, cells))
  return { ...out, solved, hint: passed >= total / 4 ? puzzle.hint : null, open: open.map(i => [i, unitAt(puzzle, i)]) }
}

module.exports = (db, clock = Date.now) => {
  db.exec(`CREATE TABLE IF NOT EXISTS rebus_rooms(code TEXT PRIMARY KEY, version INTEGER, state TEXT, updated INTEGER);
    CREATE TABLE IF NOT EXISTS rebus_scores(game TEXT, player TEXT, name TEXT, outcome INTEGER, points INTEGER, correct INTEGER, finished INTEGER, PRIMARY KEY(game, player))`)
  const get = db.prepare('SELECT state FROM rebus_rooms WHERE code=? AND updated>?')
  const put = db.prepare('UPDATE rebus_rooms SET state=?,version=?,updated=? WHERE code=? AND version=?')
  const insert = db.prepare('INSERT OR IGNORE INTO rebus_rooms VALUES(?,?,?,?)')
  const clear = db.prepare('DELETE FROM rebus_rooms WHERE updated<=?')
  const waiting = db.prepare(`SELECT code FROM rebus_rooms WHERE updated>? AND json_extract(state,'$.phase')='lobby' AND json_extract(state,'$.settings.open')=1 ORDER BY updated DESC LIMIT 20`)
  const record = db.prepare('INSERT OR IGNORE INTO rebus_scores VALUES(?,?,?,?,?,?,?)')

  // Chỉ ván còn từ hai người trở lên mới vào bảng xếp hạng.
  function score(r) {
    if (r.players.length < 2) return
    const top = Math.max(0, ...active(r).map(p => p.points)), best = active(r).filter(p => top && p.points === top)
    if (!best.length) return
    for (const p of r.players) {
      const outcome = !best.includes(p) ? -1 : best.length > 1 ? 0 : 1
      record.run(r.id + '-' + r.match, p.id, p.name, outcome, p.points, p.right, r.finished)
    }
  }
  const seat = (me, now) => ({ id: me.id, name: me.name, points: 0, right: 0, seen: now })

  // Đọc phòng, sửa rồi ghi. Hai người trả lời cùng lúc thì người ghi sau đọc lại và làm lại.
  function change(code, now, edit) {
    for (let n = 0; n < TRIES; n++) {
      const row = typeof code === 'string' && get.get(code, now - HOUR)
      if (!row) return { error: 'Phòng không tồn tại hoặc đã hết hạn.', status: 404 }
      const r = JSON.parse(row.state), was = r.phase
      const moved = advance(r, now), result = edit(r) || {}
      if (!result.write && !moved) return { r, ...result }
      advance(r, now) // Câu trả lời cuối cùng có thể kết thúc câu.
      r.version++
      if (!put.run(JSON.stringify(r), r.version, now, r.code, r.version - 1).changes) continue
      if (r.phase === 'over' && was !== 'over') score(r)
      return { r, ...result }
    }
    return { error: 'Phòng đang bận, thử lại nhé.', status: 409 }
  }
  const join = (code, me, now) => change(code, now, r => {
    const mine = r.players.find(p => p.id === me.id)
    if (mine && !mine.left) { mine.seen = now; return { write: true } }
    if (mine) { mine.left = false; mine.seen = now; return { write: true } }
    if (r.phase !== 'lobby') return { error: 'Phòng đang chơi. Chờ ván sau nhé.', status: 409 }
    if (r.players.length >= ROOM.capacity) return { error: 'Phòng đã đầy.', status: 409 }
    if (r.players.some(p => p.name === me.name)) return { error: 'Tên này đã có trong phòng.', status: 409 }
    r.players.push(seat(me, now))
    return { write: true }
  })

  return (action, body, member, send, guest) => {
    const me = who(body, member, guest), now = clock()
    if (me.error) return send({ error: me.error }, me.status)
    // `token` chỉ để hợp với cách sảnh chung giữ ghế; người chơi được nhận ra bằng cookie.
    const reply = ({ r, error, status, ...more }) => error ? send({ error }, status || 400) : send({ ...view(r, me.id, now), token: 'cookie', ...more })
    const create = settings => {
      clear.run(now - HOUR)
      for (let n = 0; n < TRIES; n++) {
        const code = String(randomInt(100000, 1000000))
        const r = { id: code + '-' + now, code, version: 0, phase: 'lobby', settings, host: me.id, match: 0, round: 0, until: 0, players: [seat(me, now)] }
        if (insert.run(code, 0, JSON.stringify(r), now).changes) return reply({ r })
      }
      return send({ error: 'Hãy tạo lại phòng.' }, 503)
    }
    if (action === 'create') {
      const settings = cleanSettings(body.settings)
      return settings ? create(settings) : send({ error: 'Cài đặt phòng không hợp lệ.' }, 400)
    }
    if (action === 'quick') {
      for (const { code } of waiting.all(now - 30000)) {
        const out = join(code, me, now)
        if (!out.error) return reply(out)
      }
      return create(cleanSettings({ open: true }))
    }
    if (action === 'join') return reply(join(body.code, me, now))
    const inside = edit => reply(change(body.code, now, r => {
      const mine = r.players.find(p => p.id === me.id && !p.left)
      return mine ? edit(r, mine) : { error: 'Bạn không còn ở phòng này.', status: 403 }
    }))
    if (action === 'state') return inside((r, mine) => {
      if (now - mine.seen < TOUCH) return
      mine.seen = now
      return { write: true }
    })
    if (action === 'settings') return inside((r, mine) => {
      const settings = cleanSettings(body.settings)
      if (r.host !== mine.id || r.phase !== 'lobby') return { error: 'Chỉ chủ phòng đổi được cài đặt trước khi chơi.' }
      if (!settings) return { error: 'Cài đặt phòng không hợp lệ.' }
      r.settings = settings
      return { write: true }
    })
    if (action === 'start') return inside((r, mine) => {
      if (r.host !== mine.id) return { error: 'Chờ chủ phòng bắt đầu nhé.' }
      if (!['lobby', 'over'].includes(r.phase)) return { error: 'Ván đang diễn ra.' }
      mine.seen = now
      if (r.players.filter(p => here(p, now)).length < 2) return { error: 'Cần ít nhất 2 người để bắt đầu.' }
      start(r, now)
      return { write: true }
    })
    // Về phòng chờ để đổi cài đặt hoặc nhận thêm người.
    if (action === 'lobby') return inside((r, mine) => {
      if (r.host !== mine.id || r.phase !== 'over') return { error: 'Chỉ chủ phòng mở lại phòng chờ được.' }
      r.players = r.players.filter(p => here(p, now) || p === mine)
      for (const p of r.players) Object.assign(p, { points: 0, right: 0 })
      Object.assign(r, { phase: 'lobby', right: [] })
      return { write: true }
    })
    if (action === 'answer') return inside((r, mine) => {
      if (typeof body.value !== 'string' || !body.value.trim() || body.value.length > 80) return { error: 'Nhập đáp án từ 1 đến 80 ký tự.' }
      // Câu vừa đổi trong lúc gửi thì bỏ qua, không chấm nhầm sang câu mới.
      if (r.phase !== 'play' || body.match !== r.match || body.round !== r.round) return { late: true }
      if (r.right.some(x => x.id === mine.id)) return
      if (!isRight(byId.get(r.queue[r.round]), body.value)) return { wrong: true }
      const points = roomPoints(r.until - now, r.settings.seconds * 1000)
      mine.points += points
      mine.right++
      mine.seen = now
      r.right.push({ id: mine.id, points })
      return { write: true }
    })
    if (action === 'leave') {
      const out = change(body.code, now, r => {
        const mine = r.players.find(p => p.id === me.id && !p.left)
        if (!mine) return
        if (r.phase === 'lobby') r.players = r.players.filter(p => p !== mine)
        else mine.left = true
        // Còn một mình giữa ván thì kết thúc luôn.
        if (['play', 'show'].includes(r.phase) && active(r).length < 2) finish(r, now)
        if (!active(r).length) r.settings.open = false
        return { write: true }
      })
      return out.error && out.status !== 404 ? send({ error: out.error }, out.status) : send({})
    }
    return send({ error: 'Yêu cầu không hợp lệ.' }, 400)
  }
}
