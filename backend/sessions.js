const { createHash } = require('node:crypto')

// Phiên đăng nhập nằm trong SQLite nên khởi động lại máy chủ không bắt mọi người đăng nhập lại.
// Chỉ lưu mã băm: lộ tệp dữ liệu cũng không dùng được phiên của ai.
const DAY = 86400000

module.exports = db => {
  db.exec('CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT NOT NULL,expires INTEGER NOT NULL)')
  const key = token => createHash('sha256').update(token).digest('hex')
  const find = db.prepare('SELECT name FROM sessions WHERE id=? AND expires>?')
  const add = db.prepare('INSERT INTO sessions VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM sessions WHERE id=?')
  const clean = db.prepare('DELETE FROM sessions WHERE expires<=?')
  return {
    get: (token, now = Date.now()) => token ? find.get(key(token), now)?.name : undefined,
    set(token, name, now = Date.now()) {
      clean.run(now)
      add.run(key(token), name, now + DAY)
    },
    delete(token) { if (token) remove.run(key(token)) }
  }
}
