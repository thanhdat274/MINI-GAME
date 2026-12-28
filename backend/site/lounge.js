// Sảnh chung: phòng đang chờ, trận đang diễn ra, tìm phòng theo mã và gợi ý kết bạn. Chỉ đọc, không lưu gì.
const plays = require('./plays')
const who = require('../core/who')
const { GAMES } = require('../../frontend/src/progress.mjs')
const SECOND = 1000, MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR
const ONLINE = 50 * SECOND, WATCHING = 90 * SECOND, SHOWN = 60, SUGGESTED = 10, SEARCHED = 20

const fold = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const stay = room => room.slots.filter(p => p && !p.left)
// Mỗi trò: đọc trạng thái phòng thành cùng một dạng, trả về null khi phòng không nên hiện.
// `fresh`: phòng im lặng lâu hơn mức này coi như không còn ai, [đang chờ, đang chơi].
const readers = {
  caro: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.game.done && { host: r.names[0], count: r.names.length, capacity: 2,
    playing: r.names.length > 1, locked: !r.lobby, people: r.players || [] } },
  mandarin: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.game.done && r.left === null && { host: r.players[0].name, count: r.players.length, capacity: 2,
    playing: r.players.length > 1, locked: !r.lobby, people: r.players } },
  marbles: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.game.done && r.left === null && { host: r.players[0].name, count: r.players.length, capacity: 2,
    playing: r.players.length > 1, locked: !r.lobby, people: r.players } },
  chess: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.over && r.left === false && { host: r.players[0].name, count: r.players.length, capacity: 2,
    playing: r.players.length > 1, locked: !r.open && !r.lobby, people: r.players } },
  ship: { fresh: [MINUTE, MINUTE], read: r => !r.bot && r.phase !== 'done' && { host: r.names[0], count: r.names.length, capacity: 2,
    playing: r.phase !== 'lobby', locked: r.private, membersOnly: r.members, people: r.players } },
  ludo: { fresh: [90 * SECOND, 90 * SECOND], read: r => { const host = stay(r).find(p => !p.bot); return host && r.phase !== 'over' && { host: host.name, count: stay(r).length,
    capacity: r.settings.capacity, playing: r.phase === 'play', locked: r.settings.privateRoom, membersOnly: r.settings.membersOnly, people: r.slots, watchers: r.watchers } } },
  chain: { fresh: [10 * MINUTE, 2 * MINUTE], read: r => { const host = r.slots[r.host]; return host && !(r.game && r.game.winner !== null) && { host: host.name, count: stay(r).length,
    capacity: r.capacity, playing: Boolean(r.game), locked: r.privateRoom, membersOnly: r.membersOnly, people: r.slots, watchers: r.watchers } } },
  snake: { fresh: [30 * SECOND, 30 * SECOND], read: r => { const active = (r.players || []).filter(p => p && !p.left); const host = active.find(p => p.seat === r.hostSeat) || active[0]; return host && r.status !== 'ended' && { host: host.name, count: active.length,
    capacity: 8, playing: r.status === 'playing', locked: !r.public, people: active } } },
  rebus: { fresh: [30 * SECOND, 30 * SECOND], read: r => { const host = r.players.find(p => p.id === r.host && !p.left); return host && r.phase !== 'over' && { host: host.name,
    count: r.players.filter(p => !p.left).length, capacity: 8, playing: r.phase !== 'lobby', locked: !r.settings.open, people: r.players } } },
  bomb: { fresh: [20 * SECOND, 20 * SECOND], read: r => { const host = r.slots.find(p => p.pid === r.host); return host && { host: host.name, count: r.slots.length,
    capacity: 4, playing: r.phase === 'play', locked: !r.public, people: r.slots } } },
  tug: { fresh: [20 * SECOND, 20 * SECOND], read: r => { const host = r.slots.find(p => p.pid === r.host); return host && { host: host.name, count: r.slots.length,
    capacity: 8, playing: r.phase === 'play', locked: !r.public, people: r.slots } } },
  chicken: { fresh: [20 * SECOND, 20 * SECOND], read: r => { const host = r.slots.find(p => p.pid === r.host); return host && { host: host.name, count: r.slots.length,
    capacity: 2, playing: r.phase === 'play', locked: !r.public, people: r.slots } } }
}
const WATCHABLE = ['ludo', 'chain']

module.exports = function lounge(db, clock = Date.now) {
  plays(db) // Tạo view `plays`.
  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name))
  const lists = Object.entries(readers).filter(([game]) => tables.has(game + '_rooms')).map(([game, reader]) => ({ game, ...reader }))
  // Trang chủ hỏi liên tục và mỗi câu SQL là một lần gọi mạng khi dùng Turso, nên gộp mọi trò vào một câu.
  // ?1 là giờ hiện tại, ?2 là mốc còn online. Dòng 'online' mang số người online ở cột updated.
  const live = db.prepare([`SELECT 'online' AS game,NULL AS code,NULL AS state,count(*) AS updated FROM people WHERE seen>?2`, ...lists.map(({ game, fresh }) =>
    `SELECT * FROM (SELECT '${game}',code,state,updated FROM ${game}_rooms WHERE updated>?1-${Math.max(...fresh)} ORDER BY updated DESC LIMIT 100)`)].join(' UNION ALL '))
  const place = db.prepare([...lists.map(({ game }) => `SELECT '${game}' AS game FROM ${game}_rooms WHERE code=?1 AND updated>?2-${HOUR}`),
    ...(tables.has('parties') ? [`SELECT 'party' AS game FROM parties WHERE code=?1 AND updated>?2-${6 * HOUR}`] : [])].join(' UNION ALL ') + ' LIMIT 1')
  const known = `(SELECT CASE WHEN sender=?1 THEN target ELSE sender END FROM friends WHERE sender=?1 OR target=?1)`
  const met = db.prepare(`SELECT p.*,count(DISTINCT a.src||a.game) AS games FROM plays a JOIN plays b ON a.src=b.src AND a.game=b.game AND b.player<>a.player
    JOIN people p ON p.player=b.player WHERE a.player=?1 AND a.online AND b.online AND b.player NOT IN ${known}
    GROUP BY p.player ORDER BY games DESC,p.seen DESC LIMIT ${SUGGESTED}`)
  const favorite = db.prepare("SELECT src FROM plays WHERE player=? AND src<>'daily' GROUP BY src ORDER BY count(*) DESC,max(finished) DESC LIMIT 1")
  const alike = db.prepare(`SELECT p.* FROM people p WHERE p.player<>?1 AND p.seen>?3 AND p.player NOT IN ${known}
    AND p.player IN (SELECT player FROM plays WHERE src=?2 AND finished>?3) ORDER BY p.seen DESC LIMIT ${SUGGESTED * 2}`)
  const recent = db.prepare(`SELECT p.* FROM people p WHERE p.player<>?1 AND p.seen>?2 AND p.player NOT IN ${known} ORDER BY p.seen DESC LIMIT ${SUGGESTED * 2}`)
  const everyone = db.prepare('SELECT * FROM people WHERE player<>? ORDER BY seen DESC LIMIT 3000')
  const links = db.prepare('SELECT CASE WHEN sender=?1 THEN target ELSE sender END AS player,ok,sender=?1 AS sent FROM friends WHERE sender=?1 OR target=?1')

  function rooms(id, now) {
    const rows = live.all(now, now - ONLINE), online = rows.find(r => r.game === 'online').updated
    const found = rows.filter(r => r.game !== 'online').flatMap(({ game, code, state, updated }) => {
      const { fresh, read } = readers[game], room = read(JSON.parse(state))
      if (!room || updated <= now - fresh[Number(room.playing)] || (!room.playing && room.count >= room.capacity)) return []
      const { host, count, capacity, playing, people } = room, mine = people.some(p => p?.id === id && !p.left)
      const locked = Boolean(room.locked) && !mine
      // Phòng riêng chỉ cho biết là có, không lộ mã và tên người chơi.
      return [{ game, count, capacity, playing, locked, mine, updated, ...(!locked && { code, host, membersOnly: Boolean(room.membersOnly),
        watch: playing && !mine && WATCHABLE.includes(game), viewers: (room.watchers || []).filter(w => now - w.seen < WATCHING).length }) }]
    }).sort((a, b) => a.locked - b.locked || b.mine - a.mine || b.updated - a.updated).map(({ updated, ...room }) => room)
    return { online, waiting: found.filter(r => !r.playing).slice(0, SHOWN), playing: found.filter(r => r.playing).slice(0, SHOWN) }
  }

  const card = (row, now, more) => ({ code: row.code, name: row.name, guest: !row.player.startsWith('user:'), online: now - row.seen < ONLINE, ...more })
  function suggest(id, now) {
    const people = new Map(), game = favorite.get(id)?.src
    const add = (rows, reason) => { for (const row of rows) if (people.size < SUGGESTED && !people.has(row.player)) people.set(row.player, card(row, now, { reason: reason(row) })) }
    add(met.all(id), row => `Đã chơi cùng ${row.games} ván`)
    if (game) add(alike.all(id, game, now - 30 * DAY), () => 'Cũng hay chơi ' + GAMES[game].name)
    add(recent.all(id, now - DAY), row => now - row.seen < ONLINE ? 'Đang online' : 'Mới ghé Chơi Vui')
    return [...people.values()]
  }
  function search(id, text, now) {
    const status = new Map(links.all(id).map(l => [l.player, l.ok ? 'friend' : l.sent ? 'sent' : 'asked']))
    const find = fold(text), rank = row => { const name = fold(row.name); return name === find ? 0 : name.startsWith(find) ? 1 : 2 }
    return everyone.all(id).filter(row => row.code === text || fold(row.name).includes(find))
      .sort((a, b) => rank(a) - rank(b)).slice(0, SEARCHED)
      .map(row => card(row, now, { status: status.get(row.player) || null }))
  }

  return (action, body, member, send, guest) => {
    const me = who(body, member, guest), now = clock()
    if (me.error) return send({ error: me.error }, me.status)
    if (action === 'rooms') return send(rooms(me.id, now))
    if (action === 'suggest') return send({ people: suggest(me.id, now) })
    if (action === 'search') {
      const text = typeof body.text === 'string' ? body.text.trim().replace(/^@/, '') : ''
      if (text.length < 2 || text.length > 20) return send({ error: 'Hãy nhập từ 2 đến 20 ký tự.' }, 400)
      return send({ people: search(me.id, text, now) })
    }
    if (action === 'code') {
      const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : ''
      const game = /^[0-9A-Z]{6}$/.test(code) && place.get(code, now)?.game
      return game ? send({ game, code }) : send({ error: 'Không tìm thấy phòng. Kiểm tra lại mã.' }, 404)
    }
    return send({ error: 'Yêu cầu không hợp lệ.' }, 400)
  }
}
