const who = require('../core/who')
const plays = require('./plays')

// Chỉ các chế độ chạy trên thiết bị mới gửi kết quả. Phòng ghi trực tiếp từ máy chủ.
const local = new Set(['stars','mines','link','guess','prism','bomb','tug','marbles','mandarin','rebus','chess','xiangqi','ludo'])
function recorder(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS game_results(
    src TEXT NOT NULL, game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
    res INTEGER NOT NULL CHECK(res IN (-1,0,1)), online INTEGER NOT NULL, finished INTEGER NOT NULL,
    PRIMARY KEY(src,game,player));
    CREATE INDEX IF NOT EXISTS results_player ON game_results(player,finished)`)
  const add = db.prepare('INSERT OR IGNORE INTO game_results VALUES(?,?,?,?,?,?,?)')
  return (src, game, player, res, online, now) => {
    if (add.run(src, game, player.id, player.name, res, Number(online), now).changes)
      plays(db).rewardStreak(player.id, now)
  }
}

module.exports = db => {
  const record = recorder(db)
  return (action, body, member, send, guest) => {
    const me = who(body, member, guest)
    if (me.error) return send({error:me.error}, me.status)
    const {src, game, res} = body
    if (action !== 'finish' || !local.has(src) || ![-1,0,1].includes(res) ||
        typeof game !== 'string' || !/^[a-zA-Z0-9_-]{8,80}$/.test(game))
      return send({error:'Kết quả không hợp lệ.'}, 400)
    record(src, 'local-' + game, me, res, false, Date.now())
    return send({ok:true})
  }
}
module.exports.recorder = recorder
