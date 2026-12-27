const { randomUUID, randomInt } = require('node:crypto')
const sizes = [4, 6, 8, 10, 12, 15, 18]

module.exports = function memory(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS memory_results (
      game TEXT PRIMARY KEY, player TEXT NOT NULL, name TEXT NOT NULL,
      size INTEGER NOT NULL, turns INTEGER NOT NULL, seconds INTEGER NOT NULL,
      finished INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS memory_best ON memory_results(size,player,turns,seconds);
  `)
  const insert = db.prepare('INSERT INTO memory_results VALUES (?,?,?,?,?,?,?)')
  const leaderboard = db.prepare(`
    WITH attempts AS (
      SELECT *, row_number() OVER (PARTITION BY player ORDER BY turns,seconds,finished,rowid) AS attempt
      FROM memory_results WHERE size=?
    ), standings AS (
      SELECT name, turns, seconds, player=? AS mine, player LIKE 'guest:%' AS guest,
        rank() OVER (ORDER BY turns,seconds) AS position, finished
      FROM attempts WHERE attempt=1
    )
    SELECT name,turns,seconds,mine,guest,position FROM standings
    WHERE position<=10 OR mine ORDER BY position,finished,name
  `)
  const games = new Map()
  const lifetime = 24 * 3600000
  setInterval(() => {
    for (const [id, game] of games) if (Date.now() - game.start > lifetime) games.delete(id)
  }, 60000).unref()

  return function handle(req, res, send, member, body) {
    const guest = req.headers.cookie?.match(/(?:^|; *)cvGuest=([a-f0-9-]{36})(?:;|$)/)?.[1] || randomUUID()
    const player = member ? 'user:' + member : 'guest:' + guest
    const route = req.url.match(/^\/memory\/ranking\/(\d+)$/)
    if (req.method === 'GET' && route && sizes.includes(Number(route[1]))) return send(leaderboard.all(Number(route[1]),player))
    if (req.method !== 'POST') return send({},404)

    if (req.url === '/memory/start') {
      const { size, name } = body
      if (!sizes.includes(size) || typeof name !== 'string' || !name.trim() || name.length > 20)
        return send({error:'Thông tin ván chơi không hợp lệ.'},400)
      if (body.type !== (member ? 'user' : 'guest') || (member && member !== name))
        return send({error:'Phiên đã thay đổi. Hãy tải lại trang.'},409)
      if (!member) res.setHeader('Set-Cookie','cvGuest='+guest+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000')
      const deck = Array.from({length:2*size}, (_,i) => i % size)
      for (let i=deck.length-1; i>0; i--) {
        const j = randomInt(i+1)
        ;[deck[i],deck[j]] = [deck[j],deck[i]]
      }
      const id = randomUUID()
      games.set(id,{player, name:member || name.trim(), size, deck, start:Date.now()})
      return send({id,deck})
    }
    if (req.url !== '/memory/finish') return send({},404)
    const {id,moves} = body
    const game = games.get(id)
    if (!game || game.player !== player || Date.now()-game.start > lifetime)
      return send({error:'Ván chơi hoặc phiên đăng nhập đã hết hạn.'},409)
    const {deck,size,name,start} = game
    const invalid = () => send({error:'Lượt lật không hợp lệ.'},400)
    if (!Array.isArray(moves) || moves.length % 2) return invalid()
    const matched = new Set()
    for (let i=0; i<moves.length; i+=2) {
      const a=moves[i], b=moves[i+1]
      if (a === b || [a,b].some(n=>!Number.isInteger(n) || deck[n] === undefined || matched.has(deck[n]))) return invalid()
      if (deck[a] === deck[b]) matched.add(deck[a])
    }
    if (matched.size !== size) return invalid()
    const now = Date.now()
    const seconds = Math.floor((now-start)/1000)
    insert.run(id,player,name,size,moves.length/2,seconds,now)
    games.delete(id)
    return send({seconds, position:leaderboard.all(size,player).find(row=>row.mine).position})
  }
}

