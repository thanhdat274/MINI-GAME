// Cửa vào /api khi trang ở trên Internet: thêm Secure cho cookie và chặn thử mật khẩu dồn dập.
const { createHash } = require('node:crypto')
const backend = require('./server')

const LIMIT = 20, SPAN = 10 * 60000
const db = backend.db
// Lưu trong cơ sở dữ liệu vì trên Vercel nhiều máy cùng phục vụ một lúc. Chỉ giữ mã băm của địa chỉ.
db.exec('CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY,count INTEGER NOT NULL,until INTEGER NOT NULL)')
const clean = db.prepare('DELETE FROM attempts WHERE until<=?')
const hit = db.prepare('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1')
const seen = db.prepare('SELECT count FROM attempts WHERE id=?')
function tooMany(ip, now = Date.now()) {
  const id = createHash('sha256').update(String(ip)).digest('hex')
  clean.run(now)
  hit.run(id, now + SPAN)
  return seen.get(id).count > LIMIT
}

module.exports = (req, res, { ip, secure }) => {
  if (secure) {
    const set = res.setHeader
    res.setHeader = (name, value) => set.call(res, name, name === 'Set-Cookie' ? [value].flat().map(v => v + '; Secure') : value)
  }
  req.url = req.url.replace(/^\/api(?=\/)/, '')
  if (req.method === 'POST' && ['/password','/login', '/register', '/google', '/google/link'].includes(req.url) && tooMany(ip)) {
    res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': SPAN / 1000 })
    return res.end(JSON.stringify({ error: 'Bạn thử quá nhiều lần. Hãy đợi 10 phút rồi thử lại.' }))
  }
  backend.emit('request', req, res)
}
