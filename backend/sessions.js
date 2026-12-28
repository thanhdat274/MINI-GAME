const { createHash } = require('node:crypto')

// Phiên đăng nhập nằm trong SQLite nên khởi động lại máy chủ không bắt mọi người đăng nhập lại.
// Chỉ lưu mã băm: lộ tệp dữ liệu cũng không dùng được phiên của ai.
const DAY = 86400000

module.exports = db => {
  db.exec('CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT NOT NULL,expires INTEGER NOT NULL)')
  require('./nick')(db)
  const key = token => createHash('sha256').update(token).digest('hex')
  const find = db.prepare("SELECT s.name,p.nick,p.avatar FROM sessions s LEFT JOIN profiles p ON p.player='user:'||s.name WHERE s.id=? AND s.expires>?")
  const add = db.prepare('INSERT INTO sessions VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM sessions WHERE id=?')
  const clean = db.prepare('DELETE FROM sessions WHERE expires<=?')
  return {
    // Tên đăng nhập kèm tên hiển thị, đọc trong một câu vì yêu cầu nào cũng cần.
    who: (token, now = Date.now()) => token && find.get(key(token), now) || {},
    get: (token, now = Date.now()) => token ? find.get(key(token), now)?.name : undefined,
    set(token, name, now = Date.now()) {
      clean.run(now)
      add.run(key(token), name, now + DAY)
    },
    delete(token) { if (token) remove.run(key(token)) }
  }
}
