// Trang cá nhân: thông tin, thống kê từng trò, lịch sử đấu, bạn bè và lượt thích.
const { GAMES, XP, levelOf, weekStart } = require('../../frontend/src/progress.mjs')
const { frameAllowed, validAvatar } = require('../../frontend/src/site/avatars.mjs')
const nicks = require('../core/nick')
const plays = require('./plays')
const who = require('../core/who')
const ONLINE = 50000, HISTORY = 20

module.exports = function profile(db, hub, clock = Date.now) {
  const { taken } = nicks(db)
  db.exec(`CREATE TABLE IF NOT EXISTS likes(sender TEXT NOT NULL,target TEXT NOT NULL,time INTEGER NOT NULL,PRIMARY KEY(sender,target));
    CREATE INDEX IF NOT EXISTS like_target ON likes(target)`)
  const all = plays(db), stars = require('./stars')(db)
  const safety=require('./safety')(db)
  const shop = require('./shop')(db)
  const spent = db.prepare('SELECT coalesce(sum(price),0) n FROM collectibles WHERE player=?')
  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name))
  const xp = `CASE WHEN src='memory' THEN pairs*${XP.pair} WHEN res=1 THEN ${XP.win} WHEN res=0 THEN ${XP.draw} ELSE ${XP.loss} END`
  const stats = db.prepare(`SELECT src AS game,count(*) AS games,count(DISTINCT (finished+25200000)/86400000) AS days,sum(res=1) AS wins,sum(res=0) AS draws,sum(res=-1) AS losses,sum(online) AS online,
    max(finished) AS last,min(finished) AS first,sum(${xp}) AS xp FROM plays WHERE player=? GROUP BY src ORDER BY last DESC`)
  const history = db.prepare('SELECT game,res,online,finished FROM plays WHERE player=? AND src=? ORDER BY finished DESC LIMIT ' + HISTORY)
  const rivals = db.prepare(`SELECT a.game,group_concat(b.name,', ') AS names FROM plays a JOIN plays b ON b.src=a.src AND b.game=a.game AND b.player<>a.player
    WHERE a.player=? AND a.src=? AND a.online GROUP BY a.game ORDER BY max(a.finished) DESC LIMIT ` + HISTORY)
  const byCode = db.prepare('SELECT * FROM people WHERE code=?')
  db.exec('CREATE TABLE IF NOT EXISTS featured_badges(player TEXT PRIMARY KEY, badge TEXT NOT NULL)')
  const featured = db.prepare('SELECT badge FROM featured_badges WHERE player=?')
  const pin = db.prepare('INSERT OR REPLACE INTO featured_badges VALUES(?,?)')
  const own = db.prepare('SELECT * FROM profiles WHERE player=?')
  const open = db.prepare("INSERT OR IGNORE INTO profiles VALUES(?,NULL,NULL,NULL,'',?)")
  const change = db.prepare('UPDATE profiles SET nick=?,key=?,avatar=?,bio=? WHERE player=?')
  const rename = db.prepare('UPDATE people SET name=? WHERE player=?')
  const counts = db.prepare(`SELECT (SELECT count(*) FROM friends WHERE ok AND (sender=?1 OR target=?1)) AS friends,
    (SELECT count(*) FROM likes WHERE target=?1) AS likes,(SELECT count(*) FROM likes WHERE target=?1 AND sender=?2) AS liked`)
  const link = db.prepare('SELECT ok,sender FROM friends WHERE (sender=?1 AND target=?2) OR (sender=?2 AND target=?1)')
  const like = db.prepare('INSERT OR IGNORE INTO likes VALUES(?,?,?)')
  const unlike = db.prepare('DELETE FROM likes WHERE sender=? AND target=?')
  const look = 'SELECT p.code,p.name,p.seen,r.avatar FROM'
  const friends = db.prepare(`${look} friends f JOIN people p ON p.player=CASE WHEN f.sender=?1 THEN f.target ELSE f.sender END
    LEFT JOIN profiles r ON r.player=p.player WHERE f.ok AND (f.sender=?1 OR f.target=?1) ORDER BY p.seen DESC,p.name`)
  const fans = db.prepare(`${look} likes l JOIN people p ON p.player=l.sender LEFT JOIN profiles r ON r.player=p.player WHERE l.target=? ORDER BY l.time DESC LIMIT 100`)
  const elo = tables.has('chess_ratings') && db.prepare('SELECT rating FROM chess_ratings WHERE player=?')
  const xqElo = tables.has('xiangqi_ratings') && db.prepare('SELECT rating FROM xiangqi_ratings WHERE player=?')
  // Bảng điểm giữ tên lúc chơi. Đổi tên thì sửa luôn để bảng xếp hạng không còn tên cũ.
  const scores = [...plays.tables.filter(name => name !== 'chess_bots' && name !== 'snake_scores'), 'chess_ratings', 'xiangqi_ratings', 'wordwins', 'archery_records'].filter(name => tables.has(name))
    .map(name => db.prepare(`UPDATE ${name} SET name=? WHERE player=?`))
  if (tables.has('snake_scores')) scores.push(db.prepare('UPDATE snake_scores SET player_name=? WHERE player_id=?'))

  function view(id, target, now) {
    const games = stats.all(target.player), row = own.get(target.player), total = all.xp(target.player), mine = id === target.player
    const count = counts.get(target.player, id), tie = mine ? null : link.get(id, target.player)
    const rank = all.top(weekStart(now), target.player).find(r => r.player === target.player)
    const mapped = games.map(({ first, xp, ...game }) => ({ ...game, ...levelOf(xp) }))
    const achievements = all.achievements(target.player, now, count.friends, mapped)
    const season = all.seasonRank(target.player, now)
    const goals = mine ? hub.objectives(id,now) : undefined
    if (mine) all.rewardStreak(id,now)
    const badge = featured.get(target.player)?.badge
    const earned = stars(target.player)
    return {
      mine, restrictedUntil:mine?safety.limited(id,now):undefined, code: target.code, name: target.name, guest: !target.player.startsWith('user:'), online: now - target.seen < ONLINE,
      ...mine && target.player.startsWith('user:') && { login: target.player.slice(5) },
      avatar: row.avatar, bio: row.bio, joined: Math.min(row.joined, ...games.map(g => g.first)),
      friends: count.friends, likes: count.likes, liked: Boolean(count.liked), tie: !tie ? null : tie.ok ? 'friend' : tie.sender === id ? 'sent' : 'asked',
      xp: total, ...levelOf(total), stars: earned, balance: mine ? earned-spent.get(id).n : undefined, streak: all.streak(target.player, now),
      week: rank ? { position: rank.position, xp: rank.xp } : null, elo: elo && elo.get(target.player)?.rating || null,
      xiangqiElo: xqElo && xqElo.get(target.player)?.rating || null,
      games: mapped, achievements, season, goals, badge: badge || '', wearing:shop.current(target.player)
    }
  }

  function run(action, body, me, member) {
    const fail = (error, status = 409) => [{ error }, status]
    const now = clock(), { id } = me, self = hub.visit(me, now)
    const target = body.code === undefined || body.code === self.code ? self : typeof body.code === 'string' && byCode.get(body.code)
    if (!target) return fail('Không tìm thấy người chơi này.', 404)
    open.run(target.player, now)
    if(action==='report')return safety.report(id,target,own.get(target.player).bio,body,now)
    if (action === 'view') return [view(id, target, now)]
    if (['shop','buy','equip'].includes(action)) {
      if(target!==self) return fail('Chỉ được dùng kho của bạn.',403)
      const profile=view(id,self,now)
      return shop.visit(id,profile.season,profile.stars,action,body.item,body.slot)
    }
    if (action === 'pin') {
      if (target !== self) return fail('Chỉ được ghim huy hiệu của bạn.',403)
      const profile = view(id,self,now)
      if (body.badge !== '' && !profile.achievements.some(a=>a.id===body.badge && a.done))
        return fail('Bạn chưa mở huy hiệu này.',403)
      pin.run(id,body.badge)
      return [{...profile,badge:body.badge}]
    }
    if (action === 'history') {
      if (!Object.hasOwn(GAMES, body.game)) return fail('Trò chơi không hợp lệ.', 400)
      // Tên đối thủ chỉ hiện cho chính chủ.
      const names = target === self ? new Map(rivals.all(id, body.game).map(r => [r.game, r.names])) : new Map()
      return [{ list: history.all(target.player, body.game).map(({ game, ...row }) => ({ ...row, rivals: names.get(game) || '' })) }]
    }
    if (action === 'people') {
      const card = ({ seen, ...row }) => ({ ...row, online: now - seen < ONLINE })
      return [{ friends: friends.all(target.player).map(card), fans: fans.all(target.player).map(card) }]
    }
    if (!member) return fail('Hãy đăng nhập để dùng phần này.', 401)
    if (action === 'like') {
      if (target === self) return fail('Bạn không tự thích mình được.')
      if (body.on === true) like.run(id, target.player, now)
      else unlike.run(id, target.player)
      return [view(id, target, now)]
    }
    if (action === 'save') {
      const nick = typeof body.newName === 'string' ? body.newName.normalize().trim() : '', bio = typeof body.bio === 'string' ? body.bio.trim() : ''
      if (nick.length < 3 || nick.length > 20 || /\p{C}/u.test(nick)) return fail('Tên cần 3–20 ký tự.', 400)
      if (bio.length > 120) return fail('Lời giới thiệu tối đa 120 ký tự.', 400)
      if (!validAvatar(body.avatar)) return fail('Ảnh đại diện không hợp lệ.', 400)
      if (!frameAllowed(body.avatar, stars(id))) return fail('Bạn chưa đủ sao để dùng khung này.', 403)
      if (taken(nick, member)) return fail('Tên này đã có người dùng.')
      const plain = nick === member
      change.run(plain ? null : nick, plain ? null : nicks.fold(nick), body.avatar, bio, id)
      if (nick !== self.name) {
        rename.run(nick, id)
        for (const score of scores) score.run(nick, id)
      }
      return [view(id, { ...self, name: nick }, now)]
    }
    return fail('Yêu cầu không hợp lệ.', 400)
  }

  return (action, body, member, send, guest) => {
    const me = who(body, member, guest)
    if (me.error) return send({ error: me.error }, me.status)
    db.exec('BEGIN IMMEDIATE')
    let reply
    try { reply = run(action, body, me, member); db.exec('COMMIT') } catch (err) { db.exec('ROLLBACK'); throw err }
    return send(...reply)
  }
}
