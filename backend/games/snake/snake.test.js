const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const snake = require('./snake')

function setup() {
  const time = { now: Date.UTC(2026, 0, 7, 5) } // Wednesday 12:00 VN time
  const db = new DatabaseSync(':memory:')
  const handle = snake(db, () => time.now)
  const call = async (action, name, body = {}, opts = {}) => {
    let out
    const member = opts.member ?? null
    const guest = opts.guest ?? (member ? null : 'guest-' + (name || 'anon'))
    const payload = name !== null
      ? { type: member ? 'user' : 'guest', name, ...body }
      : body
    await handle(action, payload, member, (data, httpStatus = 200) => {
      out = { ...data, httpStatus }
    }, guest)
    return out
  }
  return { db, time, call, wait: ms => { time.now += ms } }
}

test('create, join, capacity (8 players), host start, and privacy', async () => {
  const { call } = setup()
  const badMode = await call('create', 'An', { mode: 'invalid' })
  assert.equal(badMode.httpStatus, 400)

  const created = await call('create', 'An', { mode: 'royale', public: false, bots: false, skin: 'dragon' })
  assert.equal(created.httpStatus, 200)
  assert.match(created.code, /^\d{6}$/)
  assert.equal(created.room.status, 'waiting')
  assert.equal(created.room.mode, 'royale')
  assert.equal(created.room.public, false)
  assert.equal(created.room.bots, false)
  assert.equal(created.room.players.length, 1)
  assert.equal(created.room.players[0].skin, 'dragon')
  assert.equal(created.room.players[0].isHost, true)
  // Guest cookie IDs must never leak into room snapshots.
  assert.equal(JSON.stringify(created).includes('guest-An'), false)

  // Missing room returns 404.
  const notFound = await call('join', 'Bo', { code: '000000' })
  assert.equal(notFound.httpStatus, 404)

  // Fill up to 8 players.
  const seats = [created]
  for (let i = 2; i <= 8; i++) {
    const joined = await call('join', 'P' + i, { code: created.code, skin: 'frost' })
    assert.equal(joined.httpStatus, 200)
    assert.equal(joined.room.players.length, i)
    seats.push(joined)
  }

  // 9th player rejected.
  const full = await call('join', 'P9', { code: created.code })
  assert.equal(full.httpStatus, 409)

  // Non-host cannot start.
  const nonHostStart = await call('start', null, { code: created.code, seat: seats[1].seat })
  assert.equal(nonHostStart.httpStatus, 403)

  // Host starts the match.
  const started = await call('start', null, { code: created.code, seat: created.seat })
  assert.equal(started.httpStatus, 200)
  assert.equal(started.room.status, 'playing')
  assert.ok(started.room.food.length >= 120)
  assert.equal(started.room.powerups.length, 4)

  // Cannot join a royale match already in progress.
  await call('leave', null, { code: created.code, seat: seats[7].seat })
  const lateJoin = await call('join', 'Late', { code: created.code })
  assert.equal(lateJoin.httpStatus, 409)
})

test('quick match joins open public room by mode, skips private and stale rooms', async () => {
  const { call, wait } = setup()
  // Private endless room should be ignored by quick match.
  const priv = await call('create', 'PrivateHost', { mode: 'endless', public: false })
  assert.equal(priv.httpStatus, 200)

  const q1 = await call('quick', 'An', { mode: 'endless', skin: 'gold' })
  assert.equal(q1.httpStatus, 200)
  assert.notEqual(q1.code, priv.code)
  assert.equal(q1.room.status, 'playing')
  assert.equal(q1.room.public, true)

  // Second player matches into q1's room.
  const q2 = await call('quick', 'Bo', { mode: 'endless', skin: 'galaxy' })
  assert.equal(q2.httpStatus, 200)
  assert.equal(q2.code, q1.code)
  assert.equal(q2.room.players.length, 2)

  // Different mode creates a separate room.
  const qTimed = await call('quick', 'Chi', { mode: 'timed' })
  assert.equal(qTimed.httpStatus, 200)
  assert.notEqual(qTimed.code, q1.code)
  assert.equal(qTimed.room.mode, 'timed')

  // After >12s without sync, q1/q2 room is stale so a new quick player gets a fresh room.
  wait(13000)
  const q3 = await call('quick', 'Dung', { mode: 'endless' })
  assert.equal(q3.httpStatus, 200)
  assert.notEqual(q3.code, q1.code)
})

test('sync: multi-player visibility, food eating & respawn, powerup pickup & respawn', async () => {
  const { call } = setup()
  const p1 = await call('quick', 'An', { mode: 'endless', skin: 'emerald' })
  const p2 = await call('quick', 'Bo', { mode: 'endless', skin: 'cobra' })
  assert.equal(p2.code, p1.code)

  const eatenIds = p1.room.food.slice(0, 5).map(f => f.id)
  const puId = p1.room.powerups[0].id

  const s1 = await call('sync', null, {
    code: p1.code,
    seat: p1.seat,
    snake: {
      x: 120.4,
      y: -85.7,
      angle: 1.234,
      length: 25,
      score: 150,
      kills: 0,
      boosting: true,
      alive: true,
      skin: 'emerald',
      shield: false,
      segments: [[120, -86], [110, -86], [100, -86]]
    },
    eaten: eatenIds,
    powerups: [puId]
  })
  assert.equal(s1.httpStatus, 200)
  assert.equal(s1.players.length, 2)
  // Eaten food IDs removed and refilled back to cap (120) with fresh IDs.
  for (const id of eatenIds) {
    assert.equal(s1.food.some(f => f.id === id), false)
  }
  assert.equal(s1.food.length, 120)
  // Picked powerup removed and refilled back to 4.
  assert.equal(s1.powerups.some(p => p.id === puId), false)
  assert.equal(s1.powerups.length, 4)

  // Player 2 sees Player 1's updated position, segments, score, boosting.
  const s2 = await call('sync', null, {
    code: p1.code,
    seat: p2.seat,
    snake: { x: -300, y: 400, angle: 0, length: 12, score: 20, alive: true, segments: [[-300, 400]] }
  })
  const remoteP1 = s2.players.find(p => p.seat === p1.seat)
  assert.equal(remoteP1.x, 120)
  assert.equal(remoteP1.y, -86)
  assert.equal(remoteP1.length, 25)
  assert.equal(remoteP1.score, 150)
  assert.equal(remoteP1.boosting, true)
  assert.deepEqual(remoteP1.segments, [[120, -86], [110, -86], [100, -86]])
})

test('sync: death loot orbs, kill credit, killFeed, and idempotent death handling', async () => {
  const { call } = setup()
  const p1 = await call('quick', 'An', { mode: 'endless' })
  const p2 = await call('quick', 'Bo', { mode: 'endless' })

  const deathSync = await call('sync', null, {
    code: p1.code,
    seat: p2.seat,
    snake: { x: 50, y: 50, angle: 0, length: 30, score: 200, alive: false, segments: [[50, 50]] },
    diedBy: p1.seat,
    loot: [
      { x: 50, y: 50, v: 8 },
      { x: 60, y: 50, v: 8 },
      { x: 70, y: 50, v: 8 }
    ]
  })
  assert.equal(deathSync.httpStatus, 200)
  const killer = deathSync.players.find(p => p.seat === p1.seat)
  const victim = deathSync.players.find(p => p.seat === p2.seat)
  assert.equal(killer.kills, 1)
  assert.equal(victim.alive, false)
  assert.equal(deathSync.killFeed.length, 1)
  assert.equal(deathSync.killFeed[0].killer, 'An')
  assert.equal(deathSync.killFeed[0].victim, 'Bo')
  assert.equal(deathSync.killFeed[0].reason, 'kill')
  const lootOrbs = deathSync.food.filter(f => f.loot === 1)
  assert.equal(lootOrbs.length, 3)

  // Duplicate death sync must not double-credit kill or duplicate loot.
  const dupSync = await call('sync', null, {
    code: p1.code,
    seat: p2.seat,
    snake: { x: 50, y: 50, angle: 0, length: 30, score: 200, alive: false },
    diedBy: p1.seat,
    loot: [{ x: 50, y: 50, v: 8 }]
  })
  assert.equal(dupSync.players.find(p => p.seat === p1.seat).kills, 1)
  assert.equal(dupSync.killFeed.length, 1)
  assert.equal(dupSync.food.filter(f => f.loot === 1).length, 3)

  // Killer's own sync with stale kills=0 must NOT erase server-credited kill.
  const killerSync = await call('sync', null, {
    code: p1.code,
    seat: p1.seat,
    snake: { x: 100, y: 100, angle: 0, length: 40, score: 300, kills: 0, alive: true }
  })
  assert.equal(killerSync.players.find(p => p.seat === p1.seat).kills, 1)
})

test('royale mode: zone shrinking, survivor winner detection, no respawn, and rematch', async () => {
  const { call, wait } = setup()
  const p1 = await call('create', 'An', { mode: 'royale', bots: false })
  const p2 = await call('join', 'Bo', { code: p1.code })
  await call('start', null, { code: p1.code, seat: p1.seat })

  // During 10s grace period, zoneRadius giữ nguyên cỡ sân cho 2 rắn.
  wait(5000)
  const sGrace = await call('sync', null, { code: p1.code, seat: p1.seat, snake: { x: 0, y: 0, alive: true } })
  assert.equal(sGrace.zoneRadius, 1200)

  // After grace + 60s (halfway through 120s shrink), zoneRadius is halfway between 1200 and 220.
  await call('sync', null, { code: p1.code, seat: p2.seat, snake: { x: 10, y: 10, alive: true } })
  for (let i = 0; i < 11; i++) {
    wait(6000)
    await call('sync', null, { code: p1.code, seat: p1.seat, snake: { x: 0, y: 0, alive: true } })
    await call('sync', null, { code: p1.code, seat: p2.seat, snake: { x: 10, y: 10, alive: true } })
  }
  const sMid = await call('sync', null, { code: p1.code, seat: p1.seat, snake: { x: 0, y: 0, alive: true, score: 420 } })
  assert.ok(sMid.zoneRadius < 1200 && sMid.zoneRadius > 220)

  // Respawn is forbidden in royale mode.
  const noRespawn = await call('respawn', null, { code: p1.code, seat: p2.seat })
  assert.equal(noRespawn.httpStatus, 409)

  // Bo dies to zone -> An wins royale!
  const endSnap = await call('sync', null, {
    code: p1.code,
    seat: p2.seat,
    snake: { x: 1500, y: 0, alive: false },
    diedBy: 'zone'
  })
  assert.equal(endSnap.status, 'ended')
  assert.equal(endSnap.winner.seat, p1.seat)
  assert.equal(endSnap.winner.name, 'An')

  // Host can trigger rematch via start.
  const rematch = await call('start', null, { code: p1.code, seat: p1.seat })
  assert.equal(rematch.httpStatus, 200)
  assert.equal(rematch.room.status, 'playing')
  assert.equal(rematch.room.winner, null)
  assert.equal(rematch.room.players.every(p => p.alive), true)
})

test('timed mode: countdown, respawn allowed, and highest-score winner at 0', async () => {
  const { call, wait } = setup()
  const p1 = await call('create', 'An', { mode: 'timed' })
  const p2 = await call('join', 'Bo', { code: p1.code })
  await call('start', null, { code: p1.code, seat: p1.seat })

  // Bo dies and respawns cleanly.
  await call('sync', null, { code: p1.code, seat: p2.seat, snake: { x: 0, y: 0, score: 100, alive: false }, diedBy: 'wall' })
  const respawned = await call('respawn', null, { code: p1.code, seat: p2.seat })
  assert.equal(respawned.httpStatus, 200)
  const boRespawn = respawned.room.players.find(p => p.seat === p2.seat)
  assert.equal(boRespawn.alive, true)
  assert.equal(boRespawn.shield, true)
  assert.equal(boRespawn.score, 50) // retains 50% score in timed mode

  // Advance clock in 10s chunks to keep both players active until 180s elapsed.
  for (let i = 0; i < 18; i++) {
    wait(10000)
    await call('sync', null, { code: p1.code, seat: p1.seat, snake: { x: 0, y: 0, score: 350, length: 40, alive: true } })
    await call('sync', null, { code: p1.code, seat: p2.seat, snake: { x: 20, y: 20, score: 520, length: 55, alive: true } })
  }

  const ended = await call('sync', null, { code: p1.code, seat: p1.seat, snake: { x: 0, y: 0, score: 350, alive: true } })
  assert.equal(ended.status, 'ended')
  assert.equal(ended.timeLeft, 0)
  assert.equal(ended.winner.seat, p2.seat)
  assert.equal(ended.winner.name, 'Bo')
  assert.equal(ended.winner.score, 520)
})

test('bỏ trận Sinh tồn lúc còn sống thì người ở lại thắng', async () => {
  const { call } = setup()
  const p1 = await call('create', 'An', { mode: 'royale' })
  const p2 = await call('join', 'Bo', { code: p1.code })
  await call('start', null, { code: p1.code, seat: p1.seat })
  await call('leave', null, { code: p1.code, seat: p2.seat })
  const snap = await call('sync', null, { code: p1.code, seat: p1.seat, snake: { x: 0, y: 0, alive: true } })
  assert.equal(snap.status, 'ended')
  assert.equal(snap.winner.seat, p1.seat)
})

test('hết giờ mà bằng nhau hoàn toàn thì hòa', async () => {
  const { call, wait } = setup()
  const p1 = await call('create', 'An', { mode: 'timed' })
  const p2 = await call('join', 'Bo', { code: p1.code })
  await call('start', null, { code: p1.code, seat: p1.seat })
  let last
  for (let i = 0; i < 19; i++) {
    for (const p of [p1, p2]) last = await call('sync', null, { code: p1.code, seat: p.seat, snake: { x: 0, y: 0, score: 40, length: 20, kills: 0, alive: true } })
    wait(10000)
  }
  assert.equal(last.status, 'ended')
  assert.equal(last.winner, null)
})

test('stale player pruning (>12s) and leave deletes empty room', async () => {
  const { call, wait, db } = setup()
  const p1 = await call('quick', 'An', { mode: 'endless' })
  const p2 = await call('quick', 'Bo', { mode: 'endless' })

  // Only Bo syncs; An goes silent for >12s.
  wait(7000)
  await call('sync', null, { code: p1.code, seat: p2.seat, snake: { x: 0, y: 0, alive: true } })
  wait(6000)
  const snap = await call('sync', null, { code: p1.code, seat: p2.seat, snake: { x: 0, y: 0, alive: true } })
  assert.equal(snap.players.length, 1)
  assert.equal(snap.players[0].seat, p2.seat)
  assert.equal(snap.hostSeat, p2.seat) // Host reassigned to Bo.

  // Bo leaves -> room is deleted from SQLite.
  const left = await call('leave', null, { code: p1.code, seat: p2.seat })
  assert.equal(left.httpStatus, 200)
  assert.equal(left.deleted, true)
  const row = db.prepare('SELECT * FROM snake_rooms WHERE code=?').get(p1.code)
  assert.equal(row, undefined)
})

test('finish & ranking: idempotent recording, weekly vs all-time, mode filters, top 10 + my rank', async () => {
  const { call, wait } = setup()

  // Record 12 players last week (more than 7 days ago relative to later check).
  for (let i = 1; i <= 12; i++) {
    const res = await call('finish', 'Old' + i, {
      gameId: 'old-' + i,
      mode: i % 2 === 0 ? 'royale' : 'endless',
      difficulty: i <= 6 ? 'online' : 'hard',
      score: i * 100,
      length: i * 15,
      kills: i,
      won: i === 12
    }, { member: i === 12 ? 'Old12' : null })
    assert.equal(res.httpStatus, 200)
    assert.equal(res.saved, true)
    assert.equal(res.duplicate, false)
  }

  // Duplicate gameId is ignored idempotently.
  const dup = await call('finish', 'Old1', {
    gameId: 'old-1',
    mode: 'endless',
    difficulty: 'online',
    score: 99999,
    length: 999,
    kills: 99,
    won: true
  })
  assert.equal(dup.httpStatus, 200)
  assert.equal(dup.duplicate, true)

  // Move forward 8 days into a new week.
  wait(8 * 86400000)

  // Record a new score this week.
  await call('finish', 'Newbie', {
    mode: 'timed',
    difficulty: 'medium',
    score: 50,
    length: 12,
    kills: 0,
    won: false
  })

  // Check 'all' ranking as Newbie (outside top 10 all-time, #1 weekly).
  const rankAll = await call('ranking', 'Newbie', { mode: 'all' })
  assert.equal(rankAll.httpStatus, 200)
  assert.equal(rankAll.weekly.length, 1)
  assert.equal(rankAll.weekly[0].name, 'Newbie')
  assert.equal(rankAll.weekly[0].position, 1)
  assert.equal(rankAll.myWeekly.position, 1)

  // All-time has top 10 + Newbie at position 13!
  assert.equal(rankAll.allTime.length, 11)
  assert.equal(rankAll.allTime[0].name, 'Old12')
  assert.equal(rankAll.allTime[0].guest, 0) // member
  assert.equal(rankAll.allTime[0].score, 1200)
  assert.equal(rankAll.myAllTime.name, 'Newbie')
  assert.equal(rankAll.myAllTime.position, 13)
  assert.equal(rankAll.myAllTime.mine, 1)

  // Mode filters: online vs solo vs timed.
  const rankOnline = await call('ranking', 'Newbie', { mode: 'online' })
  assert.equal(rankOnline.allTime.length, 6)
  assert.equal(rankOnline.allTime[0].name, 'Old6')

  const rankSolo = await call('ranking', 'Newbie', { mode: 'solo' })
  assert.equal(rankSolo.allTime.length, 7) // Old7..Old12 + Newbie

  const rankTimed = await call('ranking', 'Newbie', { mode: 'timed' })
  assert.equal(rankTimed.allTime.length, 1)
  assert.equal(rankTimed.allTime[0].name, 'Newbie')

  // Invalid ranking mode returns 400.
  const badRank = await call('ranking', 'Newbie', { mode: 'bogus' })
  assert.equal(badRank.httpStatus, 400)
})

test('Không ghi điểm vượt giới hạn hoặc định dạng sai',async()=>{
  const {call}=setup()
  for(const fields of [{score:1000001},{length:-1},{kills:2.5},{score:'10'},{won:'false'}]){
    const r=await call('finish','An',{mode:'endless',score:10,length:15,kills:0,...fields})
    assert.equal(r.httpStatus,400)
  }
})

test('máy hạ gục thì bảng tin ghi tên máy, không ghi mã nội bộ', async () => {
  const { call } = setup()
  const p1 = await call('quick', 'An', { mode: 'endless' })
  const p2 = await call('quick', 'Cá Mập', { mode: 'endless' })
  const die = (seat, diedBy) => call('sync', null, { code: p1.code, seat, snake: { x: 5, y: 5, alive: false, segments: [[5, 5]] }, diedBy })
  const s = await die(p1.seat, 'bot:Cá Mập 42')
  assert.equal(s.killFeed.at(-1).killer, 'Cá Mập')
  // Người chơi trùng tên với máy không được cộng nhầm điểm hạ gục.
  assert.equal(s.players.find(p => p.seat === p2.seat).kills, 0)
  assert.equal((await die(p2.seat, 'bot_2')).killFeed.at(-1).killer, 'Máy')
})

test('Sinh tồn tìm trận nhanh phải chờ đủ người rồi mới bắt đầu', async () => {
  const { call } = setup()
  const p1 = await call('quick', 'An', { mode: 'royale' })
  assert.equal(p1.room.status, 'waiting')
  const p2 = await call('quick', 'Bo', { mode: 'royale' })
  assert.equal(p2.code, p1.code)
})

test('Đấu đội online: chia đội, đổi đội, cộng điểm cả đội kể cả người đã rời', async () => {
  const { call, wait } = setup()
  const a = await call('create', 'An', { mode: 'team', public: true })
  const at = who => ({ code: a.code, seat: who.seat })
  assert.equal(a.room.status, 'waiting')
  assert.equal((await call('start', 'An', at(a))).httpStatus, 409)
  const b = await call('join', 'Bo', { code: a.code }), c = await call('join', 'Cu', { code: a.code })
  const teams = room => room.players.map(p => p.team).join()
  assert.equal(teams(c.room), 'blue,red,blue')
  assert.equal(teams(await call('team', 'Cu', at(c))), 'blue,red,red')
  await call('team', 'An', at(a))
  // Cả ba cùng một đội thì lúc bắt đầu máy chủ chuyển bớt một người.
  const s = await call('start', 'An', at(a))
  assert.equal(s.httpStatus, 200)
  assert.equal(teams(s.room), 'red,red,blue')
  assert.equal((await call('team', 'An', at(a))).httpStatus, 409)
  wait(1000)
  const sync = (name, who, score, more = {}) => call('sync', name, { ...at(who), snake: { x: 0, y: 0, angle: 0, length: 20, score, alive: true }, ...more })
  await sync('An', a, 30); await sync('Bo', b, 50); await sync('Cu', c, 60)
  let r = await sync('An', a, 30)
  assert.deepEqual(r.teams, { blue: 60, red: 80 })
  await call('leave', 'Bo', at(b))
  r = await sync('An', a, 30)
  assert.deepEqual(r.teams, { blue: 60, red: 80 })
  for (let i = 0; i < 40 && r.status === 'playing'; i++) { wait(5000); await sync('Cu', c, 60); r = await sync('An', a, 30) }
  assert.equal(r.status, 'ended')
  assert.deepEqual(r.winner, { team: 'red', name: 'Đội Đỏ', score: 80 })
})

test('sân đấu: chủ phòng chọn và đổi, tìm nhanh ưu tiên cùng sân, mồi không nằm trong đá', async () => {
  const { rocksOf } = require('../../../frontend/src/games/snake/maps.mjs')
  const { call } = setup()
  const a = await call('create', 'An', { mode: 'team', map: 'rocks', bots: false })
  assert.equal(a.room.map, 'rocks')
  const b = await call('join', 'Bo', { code: a.code })
  assert.equal(b.room.map, 'rocks')
  assert.equal((await call('map', 'Bo', { code: a.code, seat: b.seat, map: 'ice' })).httpStatus, 403)
  assert.equal((await call('map', 'An', { code: a.code, seat: a.seat, map: 'toString' })).httpStatus, 400)
  assert.equal((await call('map', 'An', { code: a.code, seat: a.seat, map: 'portal' })).map, 'portal')
  await call('map', 'An', { code: a.code, seat: a.seat, map: 'rocks' })
  const started = (await call('start', 'An', { code: a.code, seat: a.seat })).room
  assert.equal(started.map, 'rocks')
  for (const item of [...started.food, ...started.powerups, ...started.players])
    for (const r of rocksOf('rocks', started.arenaRadius)) assert.ok(Math.hypot(item.x - r.x, item.y - r.y) > r.r)
  assert.equal((await call('map', 'An', { code: a.code, seat: a.seat, map: 'ice' })).httpStatus, 409)
  const dead = await call('sync', 'Bo', { code: a.code, seat: b.seat, snake: { alive: false }, diedBy: 'rock' })
  assert.equal(dead.killFeed.at(-1).reason, 'rock')

  const ice = await call('create', 'Ca', { mode: 'timed', map: 'ice' })
  await call('create', 'Du', { mode: 'timed', map: 'classic' })
  assert.equal((await call('quick', 'Em', { mode: 'timed', map: 'ice' })).code, ice.code)
  assert.notEqual((await call('quick', 'Gi', { mode: 'timed', map: 'portal' })).code, undefined)
})
