const { randomUUID, randomInt } = require('node:crypto')
const sizes = [4, 6, 8, 10, 12, 15, 18]

module.exports = function memory(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS memory_results (
      game TEXT PRIMARY KEY, player TEXT NOT NULL, name TEXT NOT NULL,
      size INTEGER NOT NULL, turns INTEGER NOT NULL, seconds INTEGER NOT NULL,
      finished INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS memory_games (id TEXT PRIMARY KEY, state TEXT NOT NULL, start INTEGER NOT NULL);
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
  // Ván đang chơi nằm trong cơ sở dữ liệu vì lượt bắt đầu và kết thúc có thể tới hai máy khác nhau.
  const lifetime = 24 * 3600000
  const deal = db.prepare('INSERT INTO memory_games VALUES (?,?,?)')
  const find = db.prepare('SELECT state FROM memory_games WHERE id=? AND start>=?')
  const remove = db.prepare('DELETE FROM memory_games WHERE id=?')
  const expire = db.prepare('DELETE FROM memory_games WHERE start<?')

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
      const start = Date.now()
      expire.run(start-lifetime)
      deal.run(id,JSON.stringify({player, name:body.nick || member || name.trim(), size, deck, start}),start)
      return send({id,deck})
    }
    if (req.url !== '/memory/finish') return send({},404)
    const {id,moves} = body
    const expired = () => send({error:'Ván chơi hoặc phiên đăng nhập đã hết hạn.'},409)
    const saved = typeof id === 'string' && find.get(id,Date.now()-lifetime)
    const game = saved && JSON.parse(saved.state)
    if (!game || game.player !== player) return expired()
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
    // Gửi trùng thì chỉ lần xóa được ván mới ghi điểm.
    if (!remove.run(id).changes) return expired()
    insert.run(id,player,name,size,moves.length/2,seconds,now)
    return send({seconds, position:leaderboard.all(size,player).find(row=>row.mine).position})
  }
}

