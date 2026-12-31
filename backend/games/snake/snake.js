const { randomInt, randomUUID } = require('node:crypto')
const who = require('../../core/who')
const { BOT_NAMES } = require('../../../frontend/src/games/snake/bots.mjs')
const { MAPS, cleanMap, clearPoint, portalsOf, rocksOf } = require('../../../frontend/src/games/snake/maps.mjs')

const MODES = ['endless', 'royale', 'timed', 'team']
// Giữ vương miện chỉ chơi với máy, không có phòng online.
const SOLO_MODES = ['crown']
const DIFFICULTIES = ['easy', 'medium', 'hard', 'online']
const RANKING_MODES = ['all', 'solo', 'online', 'endless', 'royale', 'timed']
const POWERUP_TYPES = ['magnet', 'shield', 'double', 'turbo']

const ARENA_RADIUS = 1800
// Phòng ít rắn thì sân nhỏ lại để còn gặp nhau. Rắn máy (5 con) cũng tính.
const arenaFor = room => {
  const n = room.players.length + (room.bots ? 5 : 0)
  return n < 3 ? 1200 : n < 5 ? 1450 : n < 7 ? 1650 : ARENA_RADIUS
}
const arenaOf = room => room.arena || ARENA_RADIUS
const MIN_ZONE_RADIUS = 220
const ROYALE_GRACE_MS = 10000
const ROYALE_SHRINK_MS = 120000
const TIMED_DURATION_MS = 180000
const MAX_PLAYERS = 8
const TEAM_NAMES = { blue: 'Đội Xanh', red: 'Đội Đỏ' }
const hasClock = room => room.mode === 'timed' || room.mode === 'team'
const other = team => team === 'blue' ? 'red' : 'blue'
const side = (room, team) => room.players.filter(p => p.team === team)
// Người mới vào đội đang ít người hơn.
const nextTeam = room => side(room, 'blue').length <= side(room, 'red').length ? 'blue' : 'red'
// Điểm đội gồm cả điểm của người đã rời giữa trận.
function teamScores(room) {
  const sum = team => (room.gone?.[team] || 0) + side(room, team).reduce((n, p) => n + p.score, 0)
  return { blue: sum('blue'), red: sum('red') }
}
function keepScore(room, p) {
  if (room.mode !== 'team' || room.status !== 'playing' || !p.team) return
  room.gone ??= { blue: 0, red: 0 }
  room.gone[p.team] += p.score
}
const MAX_ROOMS = 1000
const ROOM_TTL_MS = 3600000
const STALE_MS = 12000
const FOOD_CAP = 120
const MAX_TOTAL_FOOD = 220
const POWERUP_CAP = 4
const MAX_SEGMENTS = 60
const MAX_KILL_FEED = 10

// Vietnam week start (Monday 00:00 UTC+7), matching ship/ludo/hall conventions.
const DAY_MS = 86400000
const VN_OFFSET_MS = 7 * 3600000
function weekStart(now) {
  const day = Math.floor((now + VN_OFFSET_MS) / DAY_MS)
  const dayStart = day * DAY_MS - VN_OFFSET_MS
  return dayStart - ((day + 3) % 7) * DAY_MS
}

// Deterministic PRNG (Mulberry32) stored in room state so spawns are reproducible.
function nextRand(room) {
  let t = (room.rng = (room.rng + 0x6D2B79F5) >>> 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Rơi trúng đá hoặc cổng thì dời ra ngoài mép.
function randomPointInCircle(room, radius, gap = 24) {
  const angle = nextRand(room) * Math.PI * 2
  const r = Math.sqrt(nextRand(room)) * radius
  const { x, y } = clearPoint(Math.cos(angle) * r, Math.sin(angle) * r, [...rocksOf(room.map, arenaOf(room)), ...portalsOf(room.map)], gap)
  return [Math.round(x), Math.round(y)]
}

function cleanSkin(skin) {
  if (typeof skin !== 'string') return 'emerald'
  const s = skin.trim().slice(0, 24)
  return /^[a-zA-Z0-9_-]+$/.test(s) ? s : 'emerald'
}

function cleanNum(v, fallback = 0, min = -1e7, max = 1e7) {
  const n = Number(v)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function cleanInt(v, fallback = 0, min = 0, max = 1e7) {
  return Math.round(cleanNum(v, fallback, min, max))
}

function cleanSegments(segments) {
  if (!Array.isArray(segments)) return []
  const step = segments.length > MAX_SEGMENTS ? segments.length / MAX_SEGMENTS : 1
  const out = []
  for (let i = 0; i < segments.length && out.length < MAX_SEGMENTS; i += step) {
    const pt = segments[Math.floor(i)]
    if (Array.isArray(pt) && pt.length >= 2) {
      const x = cleanNum(pt[0], 0, -ARENA_RADIUS * 2, ARENA_RADIUS * 2)
      const y = cleanNum(pt[1], 0, -ARENA_RADIUS * 2, ARENA_RADIUS * 2)
      out.push([Math.round(x), Math.round(y)])
    }
  }
  return out
}

function computeZoneRadius(room, now) {
  if (room.mode !== 'royale' || room.status !== 'playing' || !room.startedAt) return arenaOf(room)
  const elapsed = Math.max(0, now - room.startedAt - ROYALE_GRACE_MS)
  const progress = Math.min(1, elapsed / ROYALE_SHRINK_MS)
  return Math.round(arenaOf(room) - (arenaOf(room) - MIN_ZONE_RADIUS) * progress)
}

function computeTimeLeft(room, now) {
  if (!hasClock(room)) return null
  if (room.status === 'waiting') return TIMED_DURATION_MS
  if (room.status === 'ended' || !room.startedAt) return 0
  return Math.max(0, TIMED_DURATION_MS - (now - room.startedAt))
}

function refillArena(room, zoneRadius) {
  const spawnR = Math.max(120, zoneRadius * 0.92)
  while (room.food.length < FOOD_CAP) {
    const [x, y] = randomPointInCircle(room, spawnR)
    const big = nextRand(room) < 0.08
    const v = big ? 5 + Math.floor(nextRand(room) * 4) : 1 + Math.floor(nextRand(room) * 3)
    const c = Math.floor(nextRand(room) * 8)
    room.food.push({ id: room.nextFoodId++, x, y, v, c })
  }
  while (room.powerups.length < POWERUP_CAP) {
    const [x, y] = randomPointInCircle(room, spawnR * 0.85)
    const type = POWERUP_TYPES[Math.floor(nextRand(room) * POWERUP_TYPES.length)]
    room.powerups.push({ id: room.nextPuId++, type, x, y })
  }
}

function spawnPlayer(room, { id, name }, skin, now) {
  const seat = 's' + randomUUID().slice(0, 8)
  const [x, y] = randomPointInCircle(room, arenaOf(room) * 0.65, 110)
  const angle = Math.round(nextRand(room) * Math.PI * 2 * 100) / 100
  const player = {
    seat,
    id,
    name,
    skin: cleanSkin(skin),
    ...(room.mode === 'team' && { team: nextTeam(room) }),
    alive: true,
    x,
    y,
    angle,
    length: 10,
    score: 0,
    kills: 0,
    boosting: false,
    shield: false,
    segments: [[x, y]],
    lastSeen: now
  }
  room.players.push(player)
  // Vào giữa ván thì sân chỉ nới ra, không co lại đè lên rắn đang chơi.
  room.arena = room.status === 'playing' && room.mode !== 'royale' ? Math.max(arenaOf(room), arenaFor(room)) : arenaFor(room)
  if (!room.hostSeat) room.hostSeat = seat
  if (room.players.length >= 2) room.hadMultiple = true
  return player
}

function resetPlayerForMatch(room, p, now) {
  const [x, y] = randomPointInCircle(room, arenaOf(room) * 0.65, 110)
  p.alive = true
  p.x = x
  p.y = y
  p.angle = Math.round(nextRand(room) * Math.PI * 2 * 100) / 100
  p.length = 10
  p.score = 0
  p.kills = 0
  p.boosting = false
  p.shield = false
  p.segments = [[x, y]]
  p.lastSeen = now
}

function startMatch(room, now) {
  room.status = 'playing'
  room.startedAt = now
  room.winner = null
  room.killFeed = []
  room.food = []
  room.powerups = []
  room.hadMultiple = room.players.length >= 2
  if (room.mode === 'team') {
    delete room.gone
    // Dồn hết về một đội thì chuyển bớt một người sang.
    for (const team of ['blue', 'red']) if (!side(room, team).length) room.players.at(-1).team = team
  }
  room.arena = arenaFor(room)
  for (const p of room.players) resetPlayerForMatch(room, p, now)
  refillArena(room, arenaOf(room))
}

function pruneStale(room, now) {
  const before = room.players.length
  room.players = room.players.filter(p => {
    if (now - p.lastSeen <= STALE_MS) return true
    keepScore(room, p)
    return false
  })
  if (room.players.length !== before) {
    if (!room.players.some(p => p.seat === room.hostSeat)) {
      room.hostSeat = room.players[0]?.seat || null
    }
    return true
  }
  return false
}

// Bằng nhau cả điểm, độ dài lẫn số lần hạ gục thì hòa, không xử thắng cho người vào phòng trước.
function champion(players) {
  const [top, next] = [...players].sort((a, b) => b.score - a.score || b.length - a.length || b.kills - a.kills)
  if (!top || (next && next.score === top.score && next.length === top.length && next.kills === top.kills)) return null
  return top
}

function evaluateMatchEnd(room, now) {
  if (room.status !== 'playing') return
  if (room.mode === 'team') {
    if (computeTimeLeft(room, now) > 0) return
    room.status = 'ended'
    const { blue, red } = teamScores(room)
    const team = blue === red ? null : blue > red ? 'blue' : 'red'
    room.winner = { team, name: team ? TEAM_NAMES[team] : 'Hòa', score: Math.max(blue, red) }
  } else if (room.mode === 'timed') {
    if (computeTimeLeft(room, now) <= 0) {
      room.status = 'ended'
      const top = champion(room.players)
      room.winner = top ? { seat: top.seat, name: top.name, score: top.score, length: top.length, kills: top.kills } : null
    }
  } else if (room.mode === 'royale') {
    const alive = room.players.filter(p => p.alive)
    if (room.hadMultiple && alive.length <= 1) {
      room.status = 'ended'
      const top = alive[0] || champion(room.players)
      room.winner = top ? { seat: top.seat, name: top.name, score: top.score, length: top.length, kills: top.kills } : null
    } else if (!room.hadMultiple && !room.bots && alive.length === 0 && room.players.length > 0) {
      room.status = 'ended'
      room.winner = null
    }
  }
}

function snapshot(room, now) {
  const zoneRadius = computeZoneRadius(room, now)
  const timeLeft = computeTimeLeft(room, now)
  return {
    code: room.code,
    status: room.status,
    mode: room.mode,
    map: cleanMap(room.map),
    public: room.public,
    bots: room.bots,
    hostSeat: room.hostSeat,
    startedAt: room.startedAt,
    now,
    arenaRadius: room.status === 'waiting' ? arenaFor(room) : arenaOf(room),
    zoneRadius,
    timeLeft,
    ...(room.mode === 'team' && { teams: teamScores(room) }),
    players: room.players.map(p => ({
      seat: p.seat,
      name: p.name,
      skin: p.skin,
      ...(p.team && { team: p.team }),
      isHost: p.seat === room.hostSeat,
      alive: p.alive,
      x: p.x,
      y: p.y,
      angle: p.angle,
      length: p.length,
      score: p.score,
      kills: p.kills,
      boosting: p.boosting,
      shield: p.shield,
      segments: p.segments
    })),
    food: room.food,
    powerups: room.powerups,
    killFeed: room.killFeed,
    winner: room.winner
  }
}

module.exports = function snake(db, clock = Date.now) {
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS snake_rooms (
      code TEXT PRIMARY KEY,
      state TEXT NOT NULL,
      public INTEGER NOT NULL DEFAULT 1,
      mode TEXT NOT NULL DEFAULT 'endless',
      updated INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS snake_rooms_public ON snake_rooms(public, mode, updated);
    CREATE TABLE IF NOT EXISTS snake_scores (
      id TEXT PRIMARY KEY,
      player_id TEXT NOT NULL,
      player_name TEXT NOT NULL,
      mode TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      score INTEGER NOT NULL,
      length INTEGER NOT NULL,
      kills INTEGER NOT NULL,
      won INTEGER NOT NULL CHECK(won IN (0, 1)),
      played_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS snake_scores_mode_time ON snake_scores(mode, played_at);
    CREATE INDEX IF NOT EXISTS snake_scores_player ON snake_scores(player_id, played_at);
  `)

  const getRoom = db.prepare('SELECT state FROM snake_rooms WHERE code=? AND updated>?')
  const findPublic = db.prepare('SELECT code, state FROM snake_rooms WHERE public=1 AND mode=? AND updated>? ORDER BY updated DESC LIMIT 20')
  const saveRoom = db.prepare(`INSERT INTO snake_rooms(code, state, public, mode, updated) VALUES(?,?,?,?,?)
    ON CONFLICT(code) DO UPDATE SET state=excluded.state, public=excluded.public, mode=excluded.mode, updated=excluded.updated`)
  const deleteRoom = db.prepare('DELETE FROM snake_rooms WHERE code=?')
  const expireRooms = db.prepare('DELETE FROM snake_rooms WHERE updated<=?')
  const countRooms = db.prepare('SELECT count(*) AS n FROM snake_rooms')

  const scoreCount=db.prepare('SELECT count(*) n FROM snake_scores WHERE player_id=? AND played_at>=?')
  const sameScore=db.prepare('SELECT 1 FROM snake_scores WHERE id=?')
  const insertScore = db.prepare(`INSERT OR IGNORE INTO snake_scores(id, player_id, player_name, mode, difficulty, score, length, kills, won, played_at)
    VALUES(?,?,?,?,?,?,?,?,?,?)`)

  function buildRankingQuery(filterSql) {
    return db.prepare(`
      WITH stats AS (
        SELECT player_id, player_name,
          max(score) AS score,
          max(length) AS bestLength,
          sum(kills) AS kills,
          sum(won) AS wins,
          count(*) AS games,
          max(played_at) AS latest
        FROM snake_scores
        WHERE played_at>=? ${filterSql}
        GROUP BY player_id
      ), ranked AS (
        SELECT player_id, player_name AS name,
          player_id=? AS mine,
          player_id NOT LIKE 'user:%' AS guest,
          score, bestLength, kills, wins, games,
          rank() OVER (ORDER BY score DESC, bestLength DESC, kills DESC) AS position,
          row_number() OVER (ORDER BY score DESC, bestLength DESC, kills DESC, latest DESC) AS n
        FROM stats
      )
      SELECT name, mine, guest, score, bestLength, kills, wins, games, position
      FROM ranked WHERE n<=10 OR mine ORDER BY n
    `)
  }

  const rankingQueries = {
    all: buildRankingQuery(''),
    solo: buildRankingQuery("AND difficulty<>'online'"),
    online: buildRankingQuery("AND difficulty='online'"),
    endless: buildRankingQuery("AND mode='endless'"),
    royale: buildRankingQuery("AND mode='royale'"),
    timed: buildRankingQuery("AND mode='timed'")
  }

  function loadRoom(code, now) {
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return null
    const row = getRoom.get(code, now - ROOM_TTL_MS)
    return row ? JSON.parse(row.state) : null
  }

  function persistRoom(room, now) {
    saveRoom.run(room.code, JSON.stringify(room), room.public ? 1 : 0, room.mode, now)
  }

  function createNewRoom(me, opts, now, autoPlay) {
    expireRooms.run(now - ROOM_TTL_MS)
    if (countRooms.get().n >= MAX_ROOMS) return [{ error: 'Máy chủ đang đầy phòng.' }, 409]
    let code
    do { code = String(randomInt(100000, 1000000)) } while (getRoom.get(code, 0))
    const mode = MODES.includes(opts.mode) ? opts.mode : 'endless'
    const isPublic = opts.public !== false
    const bots = opts.bots !== false
    const room = {
      code,
      mode,
      map: cleanMap(opts.map),
      public: isPublic,
      bots,
      status: 'waiting',
      hostSeat: null,
      startedAt: null,
      winner: null,
      hadMultiple: false,
      rng: randomInt(1, 0x7fffffff),
      nextFoodId: 1,
      nextPuId: 1,
      nextEventId: 1,
      players: [],
      food: [],
      powerups: [],
      killFeed: []
    }
    const player = spawnPlayer(room, me, opts.skin, now)
    if (autoPlay && mode !== 'team') startMatch(room, now)
    else refillArena(room, arenaOf(room))
    persistRoom(room, now)
    return [{ code, seat: player.seat, room: snapshot(room, now) }]
  }

  function joinExistingRoom(room, me, skin, now) {
    pruneStale(room, now)
    if (!room.players.length) {
      deleteRoom.run(room.code)
      return [{ error: 'Phòng đã đóng.' }, 404]
    }
    if (room.players.length >= MAX_PLAYERS) return [{ error: 'Phòng đã đủ 8 người chơi.' }, 409]
    if (room.status === 'ended') return [{ error: 'Trận đấu đã kết thúc.' }, 409]
    if (room.status === 'playing' && room.mode === 'royale') return [{ error: 'Trận Sinh tồn đã bắt đầu.' }, 409]
    if (room.status === 'playing' && hasClock(room) && computeTimeLeft(room, now) <= 15000) {
      return [{ error: 'Trận đấu sắp kết thúc.' }, 409]
    }
    const player = spawnPlayer(room, me, skin, now)
    persistRoom(room, now)
    return [{ code: room.code, seat: player.seat, room: snapshot(room, now) }]
  }

  function runTx(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }

  return async function handle(action, data = {}, member, send, guest) {
    const now = clock()
    const body = data && typeof data === 'object' ? data : {}

    if (action === 'ranking') {
      const mode = typeof body.mode === 'string' ? body.mode : 'all'
      if (!RANKING_MODES.includes(mode)) return send({ error: 'Chế độ xếp hạng không hợp lệ.' }, 400)
      const playerId = member ? 'user:' + member : 'guest:' + (guest || '')
      const week = weekStart(now)
      const q = rankingQueries[mode]
      const weekly = q.all(week, playerId)
      const allTime = q.all(0, playerId)
      return send({
        mode,
        resetAt: week + 7 * DAY_MS,
        weekly,
        allTime,
        myWeekly: weekly.find(r => r.mine) || null,
        myAllTime: allTime.find(r => r.mine) || null
      })
    }

    if (action === 'finish') {
      const me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
      const mode = MODES.includes(body.mode) || (SOLO_MODES.includes(body.mode) && body.difficulty !== 'online') ? body.mode : null
      const difficulty = body.difficulty === undefined ? 'medium' : (DIFFICULTIES.includes(body.difficulty) ? body.difficulty : null)
      if (!mode || !difficulty) return send({ error: 'Dữ liệu trận đấu không hợp lệ.' }, 400)
      const {score,length,kills=0}=body
      if(!Number.isSafeInteger(score)||score<0||score>1000000||
         !Number.isSafeInteger(length)||length<0||length>100000||
         !Number.isSafeInteger(kills)||kills<0||kills>1000||
         (body.won!==undefined && typeof body.won!=='boolean')){
        return send({ error: 'Điểm số không hợp lệ.' }, 400)
      }
      const won = body.won ? 1 : 0
      const recordId = typeof body.gameId === 'string' && body.gameId.trim() && body.gameId.length <= 64
        ? `${body.gameId.trim()}:${me.id}`
        : randomUUID()
      const changes = runTx(() => {
        if(scoreCount.get(me.id,now-60000).n>=30&&!sameScore.get(recordId))return -1
        return insertScore.run(recordId,me.id,me.name,mode,difficulty,score,length,kills,won,now).changes
      })
      if(changes<0)return send({error:'Quá nhiều kết quả. Hãy đợi một phút.'},429)
      let streak = null
      if (changes) {
        try {
          streak = require('../../site/plays')(db).rewardStreak(me.id, now)
        } catch {
          // Isolated DB without all game tables in plays view.
        }
      }
      return send({ saved: true, id: recordId, duplicate: !changes, streak })
    }

    if (action === 'create') {
      const me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
      if (body.mode !== undefined && !MODES.includes(body.mode)) return send({ error: 'Chế độ chơi không hợp lệ.' }, 400)
      const autoPlay = body.autoStart === true
      const result = runTx(() => createNewRoom(me, body, now, autoPlay))
      return send(...result)
    }

    if (action === 'quick') {
      const me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
      const mode = body.mode === undefined ? 'endless' : body.mode
      if (!MODES.includes(mode)) return send({ error: 'Chế độ chơi không hợp lệ.' }, 400)
      const result = runTx(() => {
        // Ưu tiên phòng cùng sân, không có thì vào phòng nào còn chỗ.
        const map = cleanMap(body.map)
        const candidates = findPublic.all(mode, now - STALE_MS).map(row => JSON.parse(row.state))
          .sort((a, b) => (cleanMap(b.map) === map) - (cleanMap(a.map) === map))
        for (const room of candidates) {
          pruneStale(room, now)
          if (!room.players.length) { deleteRoom.run(room.code); continue }
          if (room.players.length >= MAX_PLAYERS) continue
          if (room.status === 'ended') continue
          if (room.status === 'playing' && room.mode === 'royale') continue
          if (room.status === 'playing' && hasClock(room) && computeTimeLeft(room, now) <= 15000) continue
          if (room.players.some(p => p.id === me.id)) continue
          return joinExistingRoom(room, me, body.skin, now)
        }
        // Sinh tồn không cho vào giữa trận, Đấu đội cần đủ hai đội, nên phải chờ ở phòng.
        return createNewRoom(me, { ...body, mode, public: true }, now, mode !== 'royale' && mode !== 'team')
      })
      return send(...result)
    }

    if (action === 'join') {
      const me = who(body, member, guest)
      if (me.error) return send({ error: me.error }, me.status)
      const result = runTx(() => {
        const room = loadRoom(body.code, now)
        if (!room) return [{ error: 'Không tìm thấy phòng. Kiểm tra lại mã.' }, 404]
        return joinExistingRoom(room, me, body.skin, now)
      })
      return send(...result)
    }

    if (action === 'start') {
      const result = runTx(() => {
        const room = loadRoom(body.code, now)
        if (!room) return [{ error: 'Phòng đã đóng hoặc hết hạn.' }, 404]
        pruneStale(room, now)
        const me = room.players.find(p => p.seat === body.seat)
        if (!me) return [{ error: 'Bạn không thuộc phòng này.' }, 403]
        if (room.hostSeat !== me.seat) return [{ error: 'Chỉ chủ phòng mới có thể bắt đầu trận.' }, 403]
        // Sinh tồn một người với rắn máy: máy chủ không biết ván đã xong nên phải cho mở ván mới.
        const alone = room.mode === 'royale' && !room.players.some(p => p !== me && p.alive)
        if (room.status === 'playing' && !alone) return [{ code: room.code, seat: me.seat, room: snapshot(room, now) }]
        if (room.mode === 'team' && room.players.length < 2) return [{ error: 'Đấu đội cần ít nhất hai người.' }, 409]
        startMatch(room, now)
        persistRoom(room, now)
        return [{ code: room.code, seat: me.seat, room: snapshot(room, now) }]
      })
      return send(...result)
    }

    // Đổi đội ở phòng chờ hoặc sau khi xong trận.
    if (action === 'team') {
      const result = runTx(() => {
        const room = loadRoom(body.code, now)
        if (!room) return [{ error: 'Phòng đã đóng hoặc hết hạn.' }, 404]
        pruneStale(room, now)
        const me = room.players.find(p => p.seat === body.seat)
        if (!me) return [{ error: 'Bạn không thuộc phòng này.' }, 403]
        if (room.mode !== 'team' || room.status === 'playing') return [{ error: 'Chỉ đổi đội trước khi bắt đầu trận.' }, 409]
        if (side(room, other(me.team)).length >= MAX_PLAYERS / 2) return [{ error: 'Đội bên kia đã đủ 4 người.' }, 409]
        me.team = other(me.team)
        me.lastSeen = now
        persistRoom(room, now)
        return [snapshot(room, now)]
      })
      return send(...result)
    }

    // Chủ phòng đổi sân trước khi bắt đầu trận.
    if (action === 'map') {
      if (!Object.hasOwn(MAPS, body.map)) return send({ error: 'Sân đấu không hợp lệ.' }, 400)
      const result = runTx(() => {
        const room = loadRoom(body.code, now)
        if (!room) return [{ error: 'Phòng đã đóng hoặc hết hạn.' }, 404]
        pruneStale(room, now)
        const me = room.players.find(p => p.seat === body.seat)
        if (!me) return [{ error: 'Bạn không thuộc phòng này.' }, 403]
        if (room.hostSeat !== me.seat) return [{ error: 'Chỉ chủ phòng mới đổi được sân.' }, 403]
        if (room.status === 'playing') return [{ error: 'Chỉ đổi sân trước khi bắt đầu trận.' }, 409]
        room.map = body.map
        me.lastSeen = now
        persistRoom(room, now)
        return [snapshot(room, now)]
      })
      return send(...result)
    }

    if (action === 'respawn') {
      const result = runTx(() => {
        const room = loadRoom(body.code, now)
        if (!room) return [{ error: 'Phòng đã đóng hoặc hết hạn.' }, 404]
        pruneStale(room, now)
        const me = room.players.find(p => p.seat === body.seat)
        if (!me) return [{ error: 'Bạn không thuộc phòng này.' }, 403]
        if (room.status !== 'playing') return [{ error: 'Trận đấu chưa bắt đầu hoặc đã kết thúc.' }, 409]
        if (room.mode === 'royale') return [{ error: 'Không thể hồi sinh trong chế độ Sinh tồn.' }, 409]
        const zoneRadius = computeZoneRadius(room, now)
        const [x, y] = randomPointInCircle(room, Math.max(120, zoneRadius * 0.6), 110)
        me.alive = true
        me.x = x
        me.y = y
        me.angle = Math.round(nextRand(room) * Math.PI * 2 * 100) / 100
        me.length = 10
        if (room.mode !== 'team') me.score = room.mode === 'timed' ? Math.floor(me.score * 0.5) : 0
        me.boosting = false
        me.shield = true
        me.segments = [[x, y]]
        if (body.skin) me.skin = cleanSkin(body.skin)
        me.lastSeen = now
        persistRoom(room, now)
        return [{ code: room.code, seat: me.seat, room: snapshot(room, now) }]
      })
      return send(...result)
    }

    if (action === 'leave') {
      const result = runTx(() => {
        const room = loadRoom(body.code, now)
        if (!room) return [{ ok: true, deleted: true }]
        const idx = room.players.findIndex(p => p.seat === body.seat)
        if (idx < 0) return [{ error: 'Bạn không thuộc phòng này.' }, 403]
        keepScore(room, room.players[idx])
        room.players.splice(idx, 1)
        if (!room.players.length) {
          deleteRoom.run(room.code)
          return [{ ok: true, deleted: true }]
        }
        if (room.hostSeat === body.seat) room.hostSeat = room.players[0].seat
        evaluateMatchEnd(room, now)
        persistRoom(room, now)
        return [{ ok: true, deleted: false }]
      })
      return send(...result)
    }

    if (action === 'sync') {
      const result = runTx(() => {
        const room = loadRoom(body.code, now)
        if (!room) return [{ error: 'Phòng đã đóng hoặc hết hạn.' }, 404]
        const me = room.players.find(p => p.seat === body.seat)
        if (!me) return [{ error: 'Bạn không thuộc phòng này.' }, 403]

        me.lastSeen = now
        // Chủ phòng vừa mở ván mới mà máy này còn gửi con rắn của ván cũ: bỏ qua, nếu không rắn mới chết ngay.
        const stale = body.match !== undefined && body.match !== room.startedAt
        const s = !stale && body.snake && typeof body.snake === 'object' ? body.snake : null
        // Hồi sinh bị rớt mạng thì máy chủ vẫn tưởng đã chết. Sinh tồn thì chết là hết.
        if (s && s.alive === true && room.status === 'playing' && room.mode !== 'royale') me.alive = true
        const wasAlive = me.alive

        if (s) {
          me.x = Math.round(cleanNum(s.x, me.x, -ARENA_RADIUS * 2, ARENA_RADIUS * 2))
          me.y = Math.round(cleanNum(s.y, me.y, -ARENA_RADIUS * 2, ARENA_RADIUS * 2))
          me.angle = Math.round(cleanNum(s.angle, me.angle, -Math.PI * 4, Math.PI * 4) * 100) / 100
          me.length = cleanInt(s.length, me.length, 1, 100000)
          me.score = cleanInt(s.score, me.score, 0, 1000000)
          // Preserve server-credited kills while allowing client bot kills if bots are enabled.
          if (s.kills !== undefined) me.kills = Math.max(me.kills, cleanInt(s.kills, me.kills, 0, 1000))
          me.boosting = Boolean(s.boosting)
          me.shield = Boolean(s.shield)
          if (s.skin) me.skin = cleanSkin(s.skin)
          if (Array.isArray(s.segments)) me.segments = cleanSegments(s.segments)
        }

        // Handle eaten food orbs.
        if (!stale && Array.isArray(body.eaten) && body.eaten.length) {
          const eatenSet = new Set(body.eaten.slice(0, 64))
          room.food = room.food.filter(f => !eatenSet.has(f.id))
        }

        // Handle picked-up power-ups.
        if (!stale && Array.isArray(body.powerups) && body.powerups.length) {
          const puSet = new Set(body.powerups.slice(0, 16))
          room.powerups = room.powerups.filter(p => !puSet.has(p.id))
        }

        // Handle player death, kill credit, kill feed, and death loot orbs.
        const diedNow = !stale && wasAlive && ((s && s.alive === false) || typeof body.diedBy === 'string')
        if (diedNow) {
          me.alive = false
          me.boosting = false
          const sent = typeof body.diedBy === 'string' ? body.diedBy.trim().slice(0, 32) : ''
          const bot = sent.startsWith('bot:') || sent.startsWith('bot_')
          const diedBy = !bot ? sent : BOT_NAMES.find(name => sent.startsWith('bot:' + name)) || 'Máy'
          const killer = diedBy && !bot
            ? room.players.find(p => p.seat !== me.seat && (p.seat === diedBy || p.name === diedBy))
            : null
          // Đấu đội: không tính công hạ đồng đội.
          if (killer && !(room.mode === 'team' && killer.team === me.team)) {
            killer.kills = (killer.kills || 0) + 1
            room.killFeed.push({
              id: room.nextEventId++,
              killer: killer.name,
              killerSeat: killer.seat,
              victim: me.name,
              victimSeat: me.seat,
              reason: 'kill',
              at: now
            })
          } else {
            const reason = diedBy === 'wall' ? 'wall' : diedBy === 'zone' ? 'zone' : diedBy === 'rock' ? 'rock' : (diedBy ? 'kill' : 'crash')
            room.killFeed.push({
              id: room.nextEventId++,
              killer: reason === 'kill' ? diedBy : null,
              killerSeat: null,
              victim: me.name,
              victimSeat: me.seat,
              reason,
              at: now
            })
          }
          if (room.killFeed.length > MAX_KILL_FEED) room.killFeed = room.killFeed.slice(-MAX_KILL_FEED)

          if (Array.isArray(body.loot) && body.loot.length) {
            const maxLoot = Math.min(40, Math.max(0, MAX_TOTAL_FOOD - room.food.length))
            for (let i = 0; i < body.loot.length && i < maxLoot; i++) {
              const orb = body.loot[i]
              if (!orb || typeof orb !== 'object') continue
              const lx = Math.round(cleanNum(orb.x, me.x, -ARENA_RADIUS, ARENA_RADIUS))
              const ly = Math.round(cleanNum(orb.y, me.y, -ARENA_RADIUS, ARENA_RADIUS))
              const lv = cleanInt(orb.v, 5, 1, 25)
              const spot = clearPoint(lx, ly, rocksOf(room.map, arenaOf(room)), 10)
              room.food.push({ id: room.nextFoodId++, x: Math.round(spot.x), y: Math.round(spot.y), v: lv, c: i % 8, loot: 1 })
            }
          }
        } else if (s && s.alive === false) {
          me.alive = false
        }

        pruneStale(room, now)
        const zoneRadius = computeZoneRadius(room, now)
        if (room.status === 'playing') {
          refillArena(room, zoneRadius)
          evaluateMatchEnd(room, now)
        }
        persistRoom(room, now)
        return [snapshot(room, now)]
      })
      return send(...result)
    }

    return send({ error: 'Yêu cầu không hợp lệ.' }, 400)
  }
}

module.exports.ARENA_RADIUS = ARENA_RADIUS
module.exports.MODES = MODES
module.exports.STALE_MS = STALE_MS
module.exports.TIMED_DURATION_MS = TIMED_DURATION_MS
