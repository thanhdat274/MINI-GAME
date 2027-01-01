// Phòng và điểm của Bắn gà vũ trụ. Ván chạy trên máy của chủ phòng; ở đây chỉ giữ phòng, danh sách người chơi
// và hộp thư để các máy bắt tay nối thẳng với nhau (hoặc đi vòng khi mạng chặn nối thẳng).
const { randomInt, randomUUID } = require('node:crypto')
const who = require('../../core/who')
const HOUR = 3600000, SEATS = 2
const FRESH = 10000 // Còn đang mở trang.
const HOST_PLAY = 12000, HOST_LOBBY = 45000 // Chủ phòng im lặng quá mức này thì chuyển quyền.
const GONE = 180000 // Đủ lâu để sang ứng dụng khác gửi link mời rồi quay lại.
const MAIL = 20000, PACKET = 12000
const { LEVELS, MODES, ROOM_MODES, WEEKLY, ALL_WAVES, minTime, outcomeOf, scoreCap } = require('../../../frontend/src/games/chicken/rules.mjs')

const { ruleOf, weekOf } = require('../../../frontend/src/weekly.mjs')

function clean(input, old, modes = MODES) {
  const s = input && typeof input === 'object' ? input : {}
  const pick = (value, list, fallback) => typeof value === 'string' && Object.hasOwn(list, value) ? value : fallback
  return { mode: pick(s.mode, modes, old.mode), level: pick(s.level, LEVELS, old.level) }
}
// Ván chạy trên trình duyệt nên máy chủ không xem lại được từng phát bắn. Ở đây chỉ loại kết quả không thể có:
// qua đợt nhanh hơn mức tối thiểu, điểm vượt trần, chiến dịch quá số đợt.
function checked({ score, cleared, kills }, { mode, level, week }, spent) {
  const worth = mode === 'weekly' ? WEEKLY[ruleOf(WEEKLY, week)][3].worth || 1 : 1
  if (mode === 'weekly') { mode = 'campaign'; level = 'medium' }
  const whole = n => Number.isSafeInteger(n) && n >= 0
  if (![score, cleared, kills].every(whole) || cleared > (mode === 'campaign' ? ALL_WAVES : 1000) || kills > (cleared + 1) * 200) return null
  return spent >= minTime(cleared) * 1000 && score <= scoreCap(cleared, level) * worth ? { score, cleared, kills } : null
}

module.exports = function chicken(db, clock = Date.now) {
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS chicken_rooms(code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS chicken_seen(code TEXT NOT NULL, pid TEXT NOT NULL, conn TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(code,pid));
    CREATE TABLE IF NOT EXISTS chicken_mail(code TEXT NOT NULL, src TEXT NOT NULL, dst TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(code,src,dst,kind));
    CREATE TABLE IF NOT EXISTS chicken_runs(id TEXT PRIMARY KEY, player TEXT NOT NULL, mode TEXT NOT NULL, level TEXT NOT NULL, started INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS chicken_scores(game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL, mode TEXT NOT NULL, level TEXT NOT NULL, online INTEGER NOT NULL,
      score INTEGER NOT NULL, cleared INTEGER NOT NULL, kills INTEGER NOT NULL, outcome INTEGER NOT NULL CHECK(outcome IN (-1,1)), finished INTEGER NOT NULL, PRIMARY KEY(game,player));
    CREATE INDEX IF NOT EXISTS chicken_player ON chicken_scores(player)`)
  const get = db.prepare('SELECT state FROM chicken_rooms WHERE code=? AND updated>?')
  // Hỏi rất thường xuyên và mỗi câu SQL là một lần gọi mạng khi dùng Turso, nên gộp vào một câu.
  const look = db.prepare(`SELECT 'room' AS kind,NULL AS src,NULL AS dst,state AS data,updated AS at FROM chicken_rooms WHERE code=?1 AND updated>?2
    UNION ALL SELECT 'seen',pid,NULL,conn,seen FROM chicken_seen WHERE code=?1
    UNION ALL SELECT kind,src,dst,data,at FROM chicken_mail WHERE code=?1 AND at>?3`)
  const store = db.prepare('INSERT OR REPLACE INTO chicken_rooms VALUES(?,?,?)')
  const touch = db.prepare('UPDATE chicken_rooms SET updated=? WHERE code=?')
  const seen = db.prepare('INSERT OR REPLACE INTO chicken_seen VALUES(?,?,?,?)')
  const people = db.prepare('SELECT pid,conn,seen FROM chicken_seen WHERE code=?')
  const mail = db.prepare('INSERT OR REPLACE INTO chicken_mail VALUES(?,?,?,?,?,?)')
  const count = db.prepare('SELECT count(*) AS n FROM chicken_rooms')
  const open = db.prepare("SELECT code,state FROM chicken_rooms WHERE updated>? AND json_extract(state,'$.public')=1 AND json_extract(state,'$.phase')='lobby' ORDER BY updated DESC LIMIT 50")
  const begin = db.prepare('INSERT INTO chicken_runs VALUES(?,?,?,?,?)')
  const old = db.prepare('DELETE FROM chicken_runs WHERE started<?')
  const ended = db.prepare('DELETE FROM chicken_runs WHERE id=? AND player=? RETURNING mode,level,started')
  const score = db.prepare('INSERT OR IGNORE INTO chicken_scores VALUES(?,?,?,?,?,?,?,?,?,?,?)')
  const record = (game, p, { mode, level }, online, r, now) => score.run(game, p.id, p.name, mode, level, online, r.score, r.cleared, r.kills, outcomeOf(mode, r.cleared), now)
  const wipe = code => { for (const t of ['chicken_rooms', 'chicken_seen', 'chicken_mail']) db.prepare(`DELETE FROM ${t} WHERE code=?`).run(code) }
  const expire = now => {
    db.prepare('DELETE FROM chicken_rooms WHERE updated<=?').run(now - HOUR)
    for (const t of ['chicken_seen', 'chicken_mail']) db.prepare(`DELETE FROM ${t} WHERE code NOT IN (SELECT code FROM chicken_rooms)`).run()
  }

  const view = (room, me, on, now) => ({
    code: room.code, token: me.token, me: me.pid, host: room.host, public: room.public, phase: room.phase, match: room.match,
    settings: room.settings, roster: room.roster, last: room.last, version: room.version,
    slots: room.slots.map(p => ({ pid: p.pid, name: p.name, online: now - (on.get(p.pid)?.seen ?? 0) < FRESH, conn: on.get(p.pid)?.conn || '' }))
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
      const found = open.all(now - 15000).find(row => { const r = JSON.parse(row.state); return r.slots.length < SEATS && !r.slots.some(p => p.id === me.id) })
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
        settings: clean(body.settings, { mode: 'campaign', level: 'easy' }, ROOM_MODES) }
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
        if (room.slots.length >= SEATS) return fail('Phòng đã đủ 2 người.')
        slot = { pid: randomUUID().slice(0, 8), id: me.id, name: me.name, token: randomUUID() }
        room.slots.push(slot)
      }
      room.host ||= slot.pid
      seen.run(code, slot.pid, '', now)
      on.set(slot.pid, { conn: '', seen: now })
    } else slot = room.slots.find(p => p.token === body.token)
    if (!slot) return fail('Bạn không còn trong phòng này.', 403)

    if (action === 'leave') {
      room.slots = room.slots.filter(p => p !== slot)
      if (!room.slots.length) { wipe(code); return [{}] }
      if (room.host === slot.pid) {
        stop(room, null)
        room.host = (room.slots.find(p => quiet(on, p.pid, now) < FRESH) || room.slots[0]).pid
      }
    } else if (action === 'tidy') { if (!tidy(room, on, now, slot.pid)) return [view(room, slot, on, now)] }
    else if (['settings', 'start', 'finish', 'kick'].includes(action)) {
      if (room.host !== slot.pid) return fail('Chỉ chủ phòng làm được việc này.', 403)
      if (action === 'finish') {
        if (room.phase !== 'play' || body.match !== room.match) return [view(room, slot, on, now)]
        const result = checked(body, room.settings, now - room.started), here = room.slots.filter(p => room.roster.some(r => r.pid === p.pid))
        const scored = Boolean(result?.cleared) && room.settings.mode !== 'weekly' // Thử thách tuần không vào bảng xếp hạng.
        // Ai đã rời phòng giữa trận thì không được tính.
        if (scored) { const game = randomUUID(); for (const p of here) record(game, p, room.settings, Number(here.length > 1), result, now) }
        stop(room, result && { ...result, ...room.settings, scored })
      } else if (room.phase !== 'lobby') return fail('Trận đang diễn ra.')
      else if (action === 'settings') {
        room.settings = clean(body.settings, room.settings, ROOM_MODES)
        if (typeof body.public === 'boolean') room.public = body.public
      } else if (action === 'kick') {
        if (body.pid === slot.pid) return fail('Không thể tự mời mình ra.', 400)
        room.slots = room.slots.filter(p => p.pid !== body.pid)
      } else {
        const roster = room.slots.map(p => ({ pid: p.pid, name: p.name }))
        if (roster.length < SEATS) return fail('Cần đủ 2 người để bắt đầu.')
        if (room.settings.mode === 'weekly') room.settings.week = weekOf(now)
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
    if (['create', 'join', 'quick', 'begin', 'score'].includes(action)) {
      me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
    }
    // Ván một mình: xin mã lúc bắt đầu để biết ván kéo dài bao lâu, mỗi mã chỉ ghi điểm một lần.
    if (action === 'begin') {
      const { mode, level } = clean(body, { mode: 'campaign', level: 'easy' }), run = randomUUID()
      old.run(now - 7 * 24 * HOUR)
      begin.run(run, me.id, mode, level, now)
      return send({ run })
    }
    if (action === 'score') {
      const run = typeof body.run === 'string' && ended.get(body.run, me.id)
      if (!run) return send({ error: 'Ván này đã được ghi hoặc đã hết hạn.' }, 409)
      const result = checked(body, run, now - run.started)
      if (!result?.cleared) return send({ error: 'Kết quả không hợp lệ.' }, 400)
      record(body.run, me, run, 0, result, now)
      return send({ saved: true })
    }
    if (action === 'tidy') return send({ error: 'Yêu cầu không hợp lệ.' }, 400)
    return send(...locked(action, body, me, now))
  }
}
