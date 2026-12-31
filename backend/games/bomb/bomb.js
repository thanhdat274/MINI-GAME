// Phòng Đặt bom mê cung. Ván chạy trên máy của chủ phòng; ở đây chỉ giữ phòng, danh sách người chơi
// và hộp thư để các máy bắt tay nối thẳng với nhau (hoặc đi vòng khi mạng chặn nối thẳng).
const { randomInt, randomUUID } = require('node:crypto')
const who = require('../../core/who')
const HOUR = 3600000, SEATS = 4
const FRESH = 10000 // Còn đang mở trang.
const HOST_PLAY = 12000, HOST_LOBBY = 45000 // Chủ phòng im lặng quá mức này thì chuyển quyền.
const GONE = 180000 // Đủ lâu để sang ứng dụng khác gửi link mời rồi quay lại.
const MAIL = 20000, PACKET = 12000
const THEMES = ['garden', 'snow', 'lava', 'sub', 'haunt'], LEVELS = ['easy', 'medium', 'hard']
const HEROES = ['Mèo', 'Thỏ', 'Ếch', 'Gấu']

function clean(input, old) {
  const s = input && typeof input === 'object' ? input : {}
  const pick = (value, list, fallback) => list.includes(value) ? value : fallback
  return {
    theme: pick(s.theme, THEMES, old.theme), level: pick(s.level, LEVELS, old.level),
    wins: pick(s.wins, [1, 2, 3], old.wins), bots: pick(s.bots, [0, 1, 2, 3], old.bots),
    teams: pick(s.teams, [true, false], old.teams || false)
  }
}

// Đội 2–2: mỗi người thuộc đội 0 (xanh) hoặc 1 (đỏ), mỗi đội tối đa hai người.
const side = (room, team) => room.slots.filter(p => p.team === team)
const freeTeam = room => side(room, 0).length <= side(room, 1).length ? 0 : 1
// Chỗ ngồi trong trận: đội xanh ngồi hai chỗ đầu, đội đỏ hai chỗ sau, chỗ trống là của máy.
const lineup = room => [0, 1].flatMap(team => [0, 1].map(i => side(room, team)[i] || null))

module.exports = function bomb(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS bomb_rooms(code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS bomb_seen(code TEXT NOT NULL, pid TEXT NOT NULL, conn TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(code,pid));
    CREATE TABLE IF NOT EXISTS bomb_mail(code TEXT NOT NULL, src TEXT NOT NULL, dst TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(code,src,dst,kind))`)
  const get = db.prepare('SELECT state FROM bomb_rooms WHERE code=? AND updated>?')
  // Hỏi rất thường xuyên và mỗi câu SQL là một lần gọi mạng khi dùng Turso, nên gộp vào một câu.
  const look = db.prepare(`SELECT 'room' AS kind,NULL AS src,NULL AS dst,state AS data,updated AS at FROM bomb_rooms WHERE code=?1 AND updated>?2
    UNION ALL SELECT 'seen',pid,NULL,conn,seen FROM bomb_seen WHERE code=?1
    UNION ALL SELECT kind,src,dst,data,at FROM bomb_mail WHERE code=?1 AND at>?3`)
  const result = require('../../site/results').recorder(db)
  const store = db.prepare('INSERT OR REPLACE INTO bomb_rooms VALUES(?,?,?)')
  const touch = db.prepare('UPDATE bomb_rooms SET updated=? WHERE code=?')
  const seen = db.prepare('INSERT OR REPLACE INTO bomb_seen VALUES(?,?,?,?)')
  const people = db.prepare('SELECT pid,conn,seen FROM bomb_seen WHERE code=?')
  const mail = db.prepare('INSERT OR REPLACE INTO bomb_mail VALUES(?,?,?,?,?,?)')
  const count = db.prepare('SELECT count(*) AS n FROM bomb_rooms')
  const open = db.prepare("SELECT code,state FROM bomb_rooms WHERE updated>? AND json_extract(state,'$.public')=1 AND json_extract(state,'$.phase')='lobby' ORDER BY updated DESC LIMIT 50")
  const wipe = code => { for (const t of ['bomb_rooms', 'bomb_seen', 'bomb_mail']) db.prepare(`DELETE FROM ${t} WHERE code=?`).run(code) }
  const expire = now => {
    db.prepare('DELETE FROM bomb_rooms WHERE updated<=?').run(now - HOUR)
    for (const t of ['bomb_seen', 'bomb_mail']) db.prepare(`DELETE FROM ${t} WHERE code NOT IN (SELECT code FROM bomb_rooms)`).run()
  }

  const view = (room, me, on, now) => ({
    code: room.code, token: me.token, me: me.pid, host: room.host, public: room.public, phase: room.phase, match: room.match,
    settings: room.settings, roster: room.roster, last: room.last, version: room.version,
    slots: room.slots.map(p => ({ pid: p.pid, name: p.name, team: p.team, online: now - (on.get(p.pid)?.seen ?? 0) < FRESH, conn: on.get(p.pid)?.conn || '' }))
  })
  const presence = code => new Map(people.all(code).map(p => [p.pid, p]))
  const quiet = (on, pid, now) => now - (on.get(pid)?.seen ?? 0)
  // Ai vắng quá lâu thì mất ghế; chủ phòng vắng thì người đang có mặt lên thay. Trả về true nếu phòng đổi.
  function tidy(room, on, now, me) {
    const slots = room.slots.filter(p => p.pid === me || quiet(on, p.pid, now) < GONE)
    let changed = slots.length !== room.slots.length
    room.slots = slots
    if (!slots.some(p => p.pid === room.host) || quiet(on, room.host, now) > (room.phase === 'play' ? HOST_PLAY : HOST_LOBBY)) {
      const next = slots.find(p => p.pid !== room.host && (p.pid === me || quiet(on, p.pid, now) < FRESH))
      if (next) { stop(room, null); room.host = next.pid; changed = true }
    }
    return changed
  }
  function stop(room, last) { room.phase = 'lobby'; room.roster = null; if (last) room.last = last }

  function run(action, body, me, now) {
    const fail = (error, status = 409) => [{ error }, status]
    let { code } = body
    let pub = body.public === true
    if (action === 'quick') {
      const found = open.all(now - 15000).find(row => { const r = JSON.parse(row.state); return Boolean(r.settings.teams) === (body.settings?.teams === true) && r.slots.length < SEATS && !r.slots.some(p => p.id === me.id) })
      action = found ? 'join' : 'create'
      if (found) code = found.code
      pub = true
    }
    let room, slot
    if (action === 'create') {
      expire(now)
      if (count.get().n >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000, 1000000)) } while (get.get(code, 0))
      room = { code, public: pub, phase: 'lobby', match: 0, host: null, slots: [], roster: null, last: null, version: 0,
        settings: clean(body.settings, { theme: 'garden', level: 'easy', wins: 2, bots: 0 }) }
    } else {
      const row = typeof code === 'string' && get.get(code, now - HOUR)
      if (!row) return fail(action === 'join' ? 'Không tìm thấy phòng. Kiểm tra lại mã.' : 'Phòng đã đóng hoặc hết hạn.', 404)
      room = JSON.parse(row.state)
    }
    const on = presence(code)
    if (action === 'create' || action === 'join') {
      tidy(room, on, now)
      // Mở lại bằng thẻ khác thì lấy lại ghế cũ đang bỏ trống.
      slot = room.slots.find(p => p.id === me.id && quiet(on, p.pid, now) >= FRESH)
      if (slot) slot.token = randomUUID()
      else {
        if (room.slots.length >= SEATS) return fail('Phòng đã đủ 4 người.')
        slot = { pid: randomUUID().slice(0, 8), id: me.id, name: me.name, token: randomUUID(), team: freeTeam(room) }
        room.slots.push(slot)
      }
      room.host ||= slot.pid
      seen.run(code, slot.pid, '', now)
      on.set(slot.pid, { conn: '', seen: now })
    } else slot = room.slots.find(p => p.token === body.token)
    if (!slot) return fail('Bạn không còn trong phòng này.', 403)

    if (action === 'leave') {
      // Bỏ trận đang đấu với người khác thì tính thua, để thoát phòng không né được trận sắp thua.
      const playing = room.phase === 'play' && room.roster.some(p => p.pid === slot.pid)
      const rivals = playing ? room.slots.filter(p => p !== slot && room.roster.some(r => r.pid === p.pid)) : []
      if (rivals.length && now - (room.started ?? now) > 5000) {
        const game = randomUUID()
        result('bomb', game, slot, -1, true, now)
        // Đấu tay đôi, không có máy: người ở lại thắng luôn.
        if (room.roster.length === 2) {
          result('bomb', game, rivals[0], 1, true, now)
          const hero = room.roster.findIndex(p => p.pid === rivals[0].pid)
          stop(room, { name: rivals[0].name, hero, left: slot.name })
        }
      }
      room.slots = room.slots.filter(p => p !== slot)
      if (!room.slots.length) { wipe(code); return [{}] }
      if (room.host === slot.pid) {
        stop(room, null)
        room.host = (room.slots.find(p => quiet(on, p.pid, now) < FRESH) || room.slots[0]).pid
      }
    } else if (action === 'team') {
      if (room.phase !== 'lobby') return fail('Trận đang diễn ra.')
      if (!room.settings.teams) return fail('Phòng này không chia đội.')
      if (side(room, 1 - slot.team).length >= 2) return fail('Đội bên kia đã đủ 2 người.')
      slot.team = 1 - slot.team
    } else if (action === 'tidy') { if (!tidy(room, on, now, slot.pid)) return [view(room, slot, on, now)] }
    else if (['settings', 'start', 'finish', 'kick', 'shuffle'].includes(action)) {
      if (room.host !== slot.pid) return fail('Chỉ chủ phòng làm được việc này.', 403)
      if (action === 'finish') {
        if (room.phase !== 'play' || body.match !== room.match) return [view(room, slot, on, now)]
        const won = Number.isInteger(body.winner) ? room.roster[body.winner] : null
        const game = randomUUID(), teamed = room.settings.teams && room.roster.length === SEATS
        // Hai người cùng đội thắng toàn máy thì không tính là thắng người.
        const versus = teamed ? [0, 2].every(i => room.roster[i].pid || room.roster[i + 1].pid) : room.roster.filter(p => p.pid).length > 1
        for (const player of room.slots) {
          if (won && room.roster.some(p => p.pid === player.pid))
            result('bomb', game, player, teamed && room.roster[body.winner ^ 1].pid === player.pid || won.pid === player.pid ? 1 : -1, versus, now)
        }
        stop(room, won ? { name: teamed ? body.winner < 2 ? 'Đội xanh' : 'Đội đỏ' : won.name, hero: body.winner } : null)
      } else if (room.phase !== 'lobby') return fail('Trận đang diễn ra.')
      else if (action === 'settings') {
        room.settings = clean(body.settings, room.settings)
        if (typeof body.public === 'boolean') room.public = body.public
      } else if (action === 'kick') {
        if (body.pid === slot.pid) return fail('Không thể tự mời mình ra.', 400)
        room.slots = room.slots.filter(p => p.pid !== body.pid)
      } else if (action === 'shuffle') {
        // Đủ 4 người thì đổi người cùng đội với chủ phòng, lần lượt qua cả ba cách chia.
        const rest = room.slots.filter(p => p !== slot), mate = rest.findIndex(p => p.team === slot.team)
        if (!room.settings.teams || rest.length < 3) return fail('Chỉ xếp lại đội khi phòng đủ 4 người.')
        rest.forEach((p, i) => { p.team = i === (mate + 1) % 3 ? slot.team : 1 - slot.team })
      } else {
        const roster = room.settings.teams ? lineup(room).map((p, i) => p ? { pid: p.pid, name: p.name } : { pid: null, name: 'Máy ' + HEROES[i] })
          : room.slots.map(p => ({ pid: p.pid, name: p.name }))
        for (let n = 0; n < room.settings.bots && roster.length < SEATS; n++) roster.push({ pid: null, name: 'Máy ' + HEROES[roster.length] })
        if (roster.length < 2) return fail('Cần thêm bạn bè hoặc máy để bắt đầu.')
        Object.assign(room, { phase: 'play', match: room.match + 1, roster, last: null, started: now })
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

  // Báo còn ở đây, gửi thư và nhận thư trong một lần gọi. Mỗi hộp chỉ giữ thư mới nhất.
  function sync(body, now) {
    const rows = typeof body.code === 'string' ? look.all(body.code, now - HOUR, now - MAIL) : []
    const row = rows.find(r => r.kind === 'room')
    if (!row) return [{ error: 'Phòng đã đóng hoặc hết hạn.' }, 404]
    const room = JSON.parse(row.data), me = room.slots.find(p => p.token === body.token)
    if (!me) return [{ error: 'Bạn không còn trong phòng này.' }, 403]
    const on = new Map(rows.filter(r => r.kind === 'seen').map(r => [r.src, { conn: r.data, seen: r.at }]))
    const mine = on.get(me.pid), conn = typeof body.conn === 'string' && /^[\w-]{1,40}$/.test(body.conn) ? body.conn : mine?.conn || ''
    if (!mine || mine.conn !== conn || now - mine.seen > 2500) {
      seen.run(room.code, me.pid, conn, now)
      on.set(me.pid, { conn, seen: now })
      if (room.host === me.pid) touch.run(now, room.code)
    }
    for (const m of Array.isArray(body.mail) ? body.mail.slice(0, 6) : []) {
      const toAll = m?.dst === '*' && room.host === me.pid
      if (!['sig', 'net'].includes(m?.kind) || typeof m.data !== 'string' || m.data.length > PACKET || !(toAll || room.slots.some(p => p.pid === m.dst && p !== me))) continue
      mail.run(room.code, me.pid, m.dst, m.kind, m.data, now)
    }
    const box = rows.filter(r => ['sig', 'net'].includes(r.kind) && r.src !== me.pid && (r.dst === me.pid || r.dst === '*')).map(({ kind, src, data }) => ({ kind, src, data }))
    const check = structuredClone(room)
    if (tidy(check, on, now, me.pid)) {
      const [data, status] = locked('tidy', body, null, now)
      return [status ? data : { ...data, mail: box }, status]
    }
    return [{ ...view(room, me, on, now), mail: box }]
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
