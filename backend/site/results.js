const who = require('../core/who')
const plays = require('./plays')

// Chỉ các chế độ chạy trên thiết bị mới gửi kết quả. Phòng ghi trực tiếp từ máy chủ.
const local = new Set(['stars','color','loto','tienlen','mines','link','sokoban','escape','guess','prism','bomb','tug','marbles','archery','bowling','bida','mandarin','rebus','chess','xiangqi','ludo','fishing','tower','hotel','kitchen','race','zombie','football','orchard','ocean','blocks','danhchuyen','dacau','nemlon','covay','xidach','dicewars','deckrogue','watersort','rushhour','mahjong','flowfree','basketball','breakout','pinball','crossword'])
function recorder(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS game_results(
    src TEXT NOT NULL, game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
    res INTEGER NOT NULL CHECK(res IN (-1,0,1)), online INTEGER NOT NULL, finished INTEGER NOT NULL,
    PRIMARY KEY(src,game,player));
    CREATE INDEX IF NOT EXISTS results_player ON game_results(player,finished);
    CREATE TABLE IF NOT EXISTS game_ranks(src TEXT NOT NULL, game TEXT NOT NULL, player TEXT NOT NULL, rp INTEGER NOT NULL, PRIMARY KEY(src,game,player))`)
  const add = db.prepare('INSERT OR IGNORE INTO game_results VALUES(?,?,?,?,?,?,?)')
  const addAll = db.prepare(`INSERT OR IGNORE INTO game_results
    SELECT ?1,?2,json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),?3,?4 FROM json_each(?5)`)
  const record = (src, game, player, res, online, now) => {
    if (add.run(src, game, player.id, player.name, res, Number(online), now).changes)
      plays(db).rewardStreak(player.id, now)
  }
  // rows: [mã người chơi, tên, kết quả]. Phòng đông ghi cả bàn trong ba câu.
  record.all = (src, game, rows, online, now) => {
    if (addAll.run(src, game, Number(online), now, JSON.stringify(rows)).changes)
      plays(db).rewardStreaks(rows.map(r => r[0]), now)
  }
  return record
}

module.exports = db => {
  const record = recorder(db)
  const {dayStart}=require('../../frontend/src/progress.mjs')
  db.exec('CREATE TABLE IF NOT EXISTS rejected_scores(player TEXT,day INTEGER,count INTEGER,PRIMARY KEY(player,day))')
  const rejected=db.prepare('INSERT INTO rejected_scores VALUES(?,?,1) ON CONFLICT(player,day) DO UPDATE SET count=count+1')
  const limit=db.prepare(`SELECT count(*) n FROM game_results
    WHERE player=? AND online=0 AND finished>=?`)
  const existing=db.prepare('SELECT res FROM game_results WHERE src=? AND game=? AND player=?')
  return (action, body, member, send, guest) => {
    const me = who(body, member, guest)
    if (me.error) return send({error:me.error}, me.status)
    const {src, game, res} = body
    if (action !== 'finish' || !local.has(src) || ![-1,0,1].includes(res) ||
        typeof game !== 'string' || !/^[a-zA-Z0-9_-]{8,80}$/.test(game))
      return send({error:'Kết quả không hợp lệ.'}, 400)
    // Bỏ qua online, xp và stars do thiết bị khai báo.
    const now=Date.now()
    const old=existing.get(src,'local-'+game,me.id)
    if(old){
      if(old.res!==res)rejected.run(me.id,dayStart(now))
      return send({ok:true})
    }
    if(limit.get(me.id,now-60000).n>=30){
      rejected.run(me.id,dayStart(now))
      return send({error:'Quá nhiều kết quả trong một phút. Hãy thử lại sau.'},429)
    }
    record(src, 'local-' + game, me, res, false, now)
    return send({ok:true})
  }
}
module.exports.recorder = recorder
