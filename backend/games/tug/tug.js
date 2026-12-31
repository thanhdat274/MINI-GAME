// Phòng Kéo co 2–8 người. Máy chủ chỉ giữ giờ bắt đầu hiệp và chuỗi kết quả từng nhịp của mỗi người;
// khăn ở đâu, ai thắng đều tính lại từ đó bằng `replay`, nên không cần hẹn giờ hay giữ gì trong bộ nhớ.
const { randomInt, randomUUID } = require('node:crypto')
const who = require('../../core/who')
const { grounds, levels } = require('../../../frontend/src/games/tug/rules.mjs')
const { ROUNDS, TEAM, accept, beatAt, replay } = require('../../../frontend/src/games/tug/online.mjs')
const HOUR = 3600000
const FRESH = 8000      // Im lặng quá mức này coi là tạm vắng, đang đấu thì máy kéo thay tới hết hiệp.
const LOST = 25000      // Đang đấu mà vắng quá mức này thì mất ghế.
const HOST = 45000      // Chủ phòng vắng quá mức này thì chuyển quyền.
const GONE = 180000     // Ở phòng chờ: đủ lâu để sang ứng dụng khác gửi link mời rồi quay lại.
const FIRST = 1500, NEXT = 4000 // Nghỉ trước hiệp đầu và giữa hai hiệp.
const TEAMS = ['Đỏ', 'Xanh']

module.exports = function tug(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS tug_rooms(code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS tug_hits(code TEXT NOT NULL, pid TEXT NOT NULL, turn TEXT NOT NULL, hits TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(code,pid));
    CREATE TABLE IF NOT EXISTS tug_scores(game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL, outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)), finished INTEGER NOT NULL, PRIMARY KEY(game,player));
    CREATE INDEX IF NOT EXISTS tug_player ON tug_scores(player)`)
  const get = db.prepare('SELECT state FROM tug_rooms WHERE code=? AND updated>?')
  // Hỏi rất thường xuyên và mỗi câu SQL là một lần gọi mạng khi dùng Turso, nên gộp vào một câu.
  const look = db.prepare(`SELECT 'room' AS kind,NULL AS pid,NULL AS turn,state AS data,updated AS at FROM tug_rooms WHERE code=?1 AND updated>?2
    UNION ALL SELECT 'hits',pid,turn,hits,seen FROM tug_hits WHERE code=?1`)
  const store = db.prepare('INSERT OR REPLACE INTO tug_rooms VALUES(?,?,?)')
  const touch = db.prepare('UPDATE tug_rooms SET updated=? WHERE code=?')
  const put = db.prepare('INSERT OR REPLACE INTO tug_hits VALUES(?,?,?,?,?)')
  const count = db.prepare('SELECT count(*) AS n FROM tug_rooms')
  const record = db.prepare('INSERT OR IGNORE INTO tug_scores VALUES(?,?,?,?,?)')
  const open = db.prepare("SELECT code,state FROM tug_rooms WHERE updated>? AND json_extract(state,'$.public')=1 AND json_extract(state,'$.phase')='lobby' ORDER BY updated DESC LIMIT 50")
  const wipe = code => { for (const t of ['tug_rooms', 'tug_hits']) db.prepare(`DELETE FROM ${t} WHERE code=?`).run(code) }
  const expire = now => {
    db.prepare('DELETE FROM tug_rooms WHERE updated<=?').run(now - HOUR)
    db.prepare('DELETE FROM tug_hits WHERE code NOT IN (SELECT code FROM tug_rooms)').run()
  }

  const turnOf = room => room.match + ':' + room.round
  function read(code, now) {
    const rows = typeof code === 'string' ? look.all(code, now - HOUR) : []
    const row = rows.find(r => r.kind === 'room')
    return { room: row && JSON.parse(row.data), at: row?.at, on: new Map(rows.filter(r => r.kind === 'hits').map(r => [r.pid, { turn: r.turn, hits: r.data, seen: r.at }])) }
  }
  const quiet = (on, pid, now) => now - (on.get(pid)?.seen ?? 0)
  // Chỉ lấy kết quả của đúng hiệp đang đấu.
  const hitsOf = (room, on) => Object.fromEntries(room.roster.filter(p => p.pid).map(p => [p.pid, on.get(p.pid)?.turn === turnOf(room) ? on.get(p.pid).hits : '']))
  const view = (room, me, on, now) => ({
    code: room.code, token: me.token, me: me.pid, host: room.host, public: room.public, phase: room.phase, settings: room.settings,
    match: room.match, round: room.round, wins: room.wins, start: room.start, seed: room.seed, prev: room.prev, last: room.last, version: room.version, now,
    // Mã người chơi có chứa cookie khách nên không bao giờ gửi ra ngoài.
    roster: room.roster && room.roster.map(({ id, ...p }) => p), size: room.size, scored: room.scored, hits: room.phase === 'play' ? hitsOf(room, on) : {},
    slots: room.slots.map(p => ({ pid: p.pid, name: p.name, team: p.team, online: quiet(on, p.pid, now) < FRESH }))
  })
  const inTeam = (room, team) => room.slots.filter(p => p.team === team).length

  function finish(room, winner, forfeit, now) {
    if (room.scored) for (const p of room.roster) if (p.pid) {
      const stayed = room.slots.some(s => s.pid === p.pid)
      record.run(room.game, p.id, p.name, stayed ? winner === null ? 0 : winner === p.team ? 1 : -1 : -1, now)
    }
    Object.assign(room, { phase: 'lobby', last: { match: room.match, winner, wins: room.wins, forfeit, scored: room.scored }, roster: null })
  }
  // Đưa phòng tới đúng thời điểm hiện tại: bỏ ghế vắng, chuyển chủ phòng, sang hiệp, kết thúc trận. Trả về true nếu phòng đổi.
  function tidy(room, on, now, me) {
    const before = JSON.stringify(room), playing = room.phase === 'play'
    const fighting = pid => playing && room.roster.some(p => p.pid === pid)
    room.slots = room.slots.filter(p => p.pid === me || quiet(on, p.pid, now) < (fighting(p.pid) ? LOST : GONE))
    if (!room.slots.some(p => p.pid === room.host) || (room.host !== me && quiet(on, room.host, now) > HOST)) {
      const next = room.slots.find(p => p.pid !== room.host && (p.pid === me || quiet(on, p.pid, now) < FRESH))
      if (next) room.host = next.pid
    }
    if (playing) {
      const here = pid => room.slots.some(p => p.pid === pid)
      const time = now - room.start
      for (const p of room.roster) if (p.pid && p.gone === null && !(here(p.pid) && (p.pid === me || quiet(on, p.pid, now) < FRESH))) p.gone = beatAt(time)
      const left = [0, 1].filter(team => !room.roster.some(p => p.pid && p.team === team && here(p.pid)))
      if (room.scored && left.length === 1) finish(room, 1 - left[0], true, now)
      else {
        const game = replay({ ...room, ...room.settings }, hitsOf(room, on), time)
        if (game.status !== 'play') {
          if (game.winner !== null) room.wins[game.winner]++
          const [red, blue] = room.wins
          if (Math.max(red, blue) === 2 || room.round === ROUNDS) finish(room, red === blue ? null : red > blue ? 0 : 1, false, now)
          else {
            room.prev = game.winner === null ? 'draw' : game.winner
            room.round++
            room.start = now + NEXT
            for (const p of room.roster) if (p.pid) p.gone = here(p.pid) && (p.pid === me || quiet(on, p.pid, now) < FRESH) ? null : 0
          }
        }
      }
    }
    return JSON.stringify(room) !== before
  }

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body, pub = body.public === true
    if (action === 'quick') {
      const found = open.all(now - 15000).find(row => { const r = JSON.parse(row.state); return r.slots.length < TEAM * 2 && !r.slots.some(p => p.id === me.id) })
      action = found ? 'join' : 'create'
      if (found) code = found.code
      pub = true
    }
    let room, on, slot
    if (action === 'create') {
      expire(now)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      room = { code, public: pub, phase: 'lobby', match: 0, round: 0, wins: [0, 0], start: 0, seed: 0, game: null, scored: false, prev: null,
        host: null, slots: [], roster: null, last: null, version: 0, size: 1, settings: { level: 'medium', ground: 'yard' } }
      on = new Map()
    } else {
      ({ room, on } = read(code, now))
      if (!room) return fail(action === 'join' ? 'Không tìm thấy phòng. Kiểm tra lại mã.' : 'Phòng đã đóng hoặc hết hạn.', 404)
    }
    if (action === 'create' || action === 'join') {
      tidy(room, on, now)
      // Mở lại bằng thẻ khác thì lấy lại ghế cũ đang bỏ trống.
      slot = room.slots.find(p => p.id === me.id && quiet(on, p.pid, now) >= FRESH)
      if (slot) slot.token = randomUUID()
      else {
        if (room.slots.length >= TEAM * 2) return fail(`Phòng đã đủ ${TEAM * 2} người.`)
        slot = { pid: randomUUID().slice(0, 8), id: me.id, name: me.name, token: randomUUID(), team: Number(inTeam(room, 1) < inTeam(room, 0)) }
        room.slots.push(slot)
      }
      room.host ||= slot.pid
      const old = on.get(slot.pid)
      on.set(slot.pid, { turn: old?.turn || '', hits: old?.hits || '', seen: now })
      put.run(code, slot.pid, old?.turn || '', old?.hits || '', now)
    } else slot = room.slots.find(p => p.token === body.token)
    if (!slot) return fail('Bạn không còn trong phòng này.', 403)

    if (action === 'leave') {
      room.slots = room.slots.filter(p => p !== slot)
      if (!room.slots.length) {
        if (room.phase === 'play' && room.scored) finish(room, null, true, now)
        wipe(code)
        return [{}]
      }
      if (room.host === slot.pid) room.host = (room.slots.find(p => quiet(on, p.pid, now) < FRESH) || room.slots[0]).pid
      tidy(room, on, now)
    } else if (action === 'tidy') { if (!tidy(room, on, now, slot.pid)) return [view(room, slot, on, now)] }
    else if (action === 'team') {
      if (room.phase !== 'lobby') return fail('Trận đang diễn ra.')
      if (![0, 1].includes(body.team)) return fail('Yêu cầu không hợp lệ.', 400)
      if (slot.team !== body.team && inTeam(room, body.team) >= TEAM) return fail(`Đội ${TEAMS[body.team]} đã đủ người.`)
      slot.team = body.team
    } else if (['settings', 'start', 'kick'].includes(action)) {
      if (room.host !== slot.pid) return fail('Chỉ chủ phòng làm được việc này.', 403)
      if (room.phase !== 'lobby') return fail('Trận đang diễn ra.')
      if (action === 'settings') {
        const { level, ground } = body.settings || {}
        if (levels.some(l => l.id === level)) room.settings.level = level
        if (typeof ground === 'string' && Object.hasOwn(grounds, ground)) room.settings.ground = ground
        if (typeof body.public === 'boolean') room.public = body.public
      } else if (action === 'kick') {
        if (body.pid === slot.pid) return fail('Không thể tự mời mình ra.', 400)
        room.slots = room.slots.filter(p => p.pid !== body.pid)
      } else {
        // Ai đang vắng thì không xếp vào trận, họ quay lại sẽ xem và chơi trận sau.
        const ready = room.slots.filter(p => p === slot || quiet(on, p.pid, now) < FRESH)
        if (ready.length < 2) return fail('Cần ít nhất 2 người đang có mặt.')
        // Đội ít người hơn được máy vào cho bằng.
        const size = Math.max(...[0, 1].map(team => ready.filter(p => p.team === team).length))
        const roster = [0, 1].flatMap(team => {
          const list = ready.filter(p => p.team === team).map(({ pid, id, name }) => ({ pid, id, name, team, gone: null }))
          while (list.length < size) list.push({ pid: null, name: 'Máy', team, gone: null })
          return list
        })
        const humans = roster.filter(p => p.pid)
        Object.assign(room, { phase: 'play', match: room.match + 1, round: 1, wins: [0, 0], start: now + FIRST, seed: randomInt(2 ** 31), game: randomUUID(), prev: null, roster, size, last: null,
          // Chỉ tính bảng xếp hạng khi hai đội đều có người thật và không ai tự đấu với mình.
          scored: [0, 1].every(team => humans.some(p => p.team === team)) && new Set(humans.map(p => p.id)).size === humans.length })
      }
    } else if (!['create', 'join'].includes(action)) return fail('Yêu cầu không hợp lệ.', 400)
    room.version++
    store.run(code, JSON.stringify(room), now)
    return [action === 'leave' ? {} : view(room, slot, on, now)]
  }
  function locked(...args) {
    db.exec('BEGIN IMMEDIATE')
    try { const reply = run(...args); db.exec('COMMIT'); return reply } catch (err) { db.exec('ROLLBACK'); throw err }
  }

  // Báo còn ở đây, gửi nhịp vừa bấm và nhận nhịp của mọi người trong một lần gọi.
  function sync(body, now) {
    const { room, at, on } = read(body.code, now)
    if (!room) return [{ error: 'Phòng đã đóng hoặc hết hạn.' }, 404]
    const me = room.slots.find(p => p.token === body.token)
    if (!me) return [{ error: 'Bạn không còn trong phòng này.' }, 403]
    const mine = on.get(me.pid), turn = turnOf(room), old = mine?.turn === turn ? mine.hits : ''
    let hits = old
    if (room.phase === 'play' && body.turn === turn && typeof body.hits === 'string' && body.hits.length < 200 && room.roster.some(p => p.pid === me.pid))
      hits = accept(old, body.hits, now - room.start)
    if (!mine || hits !== old || now - mine.seen > 2500) {
      on.set(me.pid, { turn, hits, seen: now })
      put.run(room.code, me.pid, turn, hits, now)
    }
    if (tidy(structuredClone(room), on, now, me.pid)) return locked('tidy', body, null, now)
    if (now - at > 5000) touch.run(now, room.code)
    return [view(room, me, on, now)]
  }

  return (action, body, member, send, guest) => {
    const now = clock()
    if (action === 'sync' || action === 'state') return send(...sync(body, now))
    let me = null
    if (['create', 'join', 'quick'].includes(action)) {
      me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
    }
    if (action === 'tidy') return send({ error: 'Yêu cầu không hợp lệ.' }, 400)
    return send(...locked(action, body, me, now))
  }
}
