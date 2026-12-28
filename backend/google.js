// Đăng nhập bằng Google: trình duyệt gửi ID token, máy chủ tự kiểm tra chữ ký rồi mới tin nội dung.
const { createPublicKey, verify } = require('node:crypto')

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs'
// Khóa công khai của Google giống nhau trên mọi máy, nên nhớ tạm trong biến vẫn đúng trên Vercel.
let keys = [], fresh = 0
async function keyOf(kid) {
  if (Date.now() > fresh) {
    const res = await fetch(CERTS, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error('Google trả lời ' + res.status)
    keys = (await res.json()).keys
    fresh = Date.now() + Number(res.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] || 0) * 1000
  }
  return keys.find(key => key.kid === kid)
}

const parse = part => JSON.parse(Buffer.from(part, 'base64url'))

// Trả về nội dung token, hoặc null nếu token sai. Không tải được khóa của Google thì báo lỗi ra ngoài.
async function check(credential, clientId) {
  const parts = typeof credential === 'string' ? credential.split('.') : []
  if (parts.length !== 3) return null
  let head, data
  try { [head, data] = parts.slice(0, 2).map(parse) } catch { return null }
  if (head?.alg !== 'RS256') return null
  const jwk = await keyOf(head.kid)
  if (!jwk) return null
  const signed = verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'))
  const valid = signed && data.aud === clientId && ['accounts.google.com', 'https://accounts.google.com'].includes(data.iss)
    && data.exp * 1000 > Date.now() && data.email_verified === true && typeof data.sub === 'string' && data.sub
  return valid ? data : null
}

module.exports = db => {
  // sub là mã cố định của tài khoản Google, không đổi khi người dùng đổi email. Không lưu email.
  db.exec('CREATE TABLE IF NOT EXISTS google_users(sub TEXT PRIMARY KEY,user TEXT NOT NULL UNIQUE)')
  require('./nick')(db)
  const find = db.prepare('SELECT u.name FROM google_users g JOIN users u ON u.id=g.user WHERE g.sub=?')
  const addUser = db.prepare('INSERT OR IGNORE INTO users SELECT ?1,?2,NULL,NULL WHERE NOT EXISTS(SELECT 1 FROM profiles WHERE key=?1)')
  const link = db.prepare('INSERT OR IGNORE INTO google_users VALUES(?,?)')

  const own = db.prepare('SELECT u.id,u.hash IS NOT NULL AS password,g.sub FROM users u LEFT JOIN google_users g ON g.user=u.id WHERE u.id=?')
  const drop = db.prepare('DELETE FROM google_users WHERE user=?')
  const of = member => own.get(member.normalize().toLowerCase())

  async function identify(credential) {
    const clientId = process.env.GOOGLE_CLIENT_ID
    if (!clientId) return { error: 'Trang chưa bật đăng nhập bằng Google.', status: 503 }
    try {
      const account = await check(credential, clientId)
      return account ? { account } : { error: 'Phiên Google không hợp lệ hoặc đã hết hạn. Hãy đăng nhập lại.', status: 401 }
    } catch (error) {
      console.error(error)
      return { error: 'Không kết nối được Google. Hãy thử lại sau ít phút.', status: 503 }
    }
  }

  function info(member) {
    const user = member && of(member)
    return { clientId: process.env.GOOGLE_CLIENT_ID || null, ...user && { linked: Boolean(user.sub), password: Boolean(user.password) } }
  }

  // name là tài khoản đang hiện trên trang: tab khác đã đổi tài khoản thì không được sửa nhầm.
  const stale = (member, name) => !member ? { error: 'Hãy đăng nhập trước.', status: 401 }
    : name !== member ? { error: 'Phiên đã thay đổi. Hãy tải lại trang.', status: 409 } : null

  async function connect({ credential, name }, member) {
    const wrong = stale(member, name)
    if (wrong) return wrong
    const { account, ...failed } = await identify(credential)
    if (!account) return failed
    const user = of(member)
    if (user.sub === account.sub) return info(member)
    if (user.sub) return { error: 'Tài khoản này đã liên kết với một Google khác.', status: 409 }
    // OR IGNORE: hai yêu cầu cùng lúc thì chỉ một cái được ghi.
    if (!link.run(account.sub, user.id).changes) return { error: 'Google này đã gắn với một tài khoản khác trong game.', status: 409 }
    return info(member)
  }

  function disconnect({ name }, member) {
    const wrong = stale(member, name)
    if (wrong) return wrong
    const user = of(member)
    // Không có mật khẩu mà bỏ Google thì chủ tài khoản không vào lại được nữa.
    if (!user.password) return { error: 'Tài khoản này chỉ đăng nhập bằng Google nên không hủy liên kết được.', status: 409 }
    drop.run(user.id)
    return info(member)
  }

  // Lần đầu chưa có tên thì trả needName để người chơi tự chọn, vì tên hiện công khai trên bảng xếp hạng.
  async function login({ credential, name }) {
    const { account, ...failed } = await identify(credential)
    if (!account) return failed
    const known = find.get(account.sub)
    if (known) return { name: known.name }
    if (name === undefined) return { needName: true, suggest: String(account.given_name || account.name || '').normalize().trim().slice(0, 20).trim() }
    if (typeof name !== 'string' || name.trim().length < 3 || name.length > 20) return { error: 'Tên cần 3–20 ký tự.', status: 400 }
    const display = name.trim(), id = display.normalize().toLowerCase()
    db.exec('BEGIN IMMEDIATE')
    try {
      // Tên đã có chủ thì từ chối, không tự gộp: Google không chứng minh được ai sở hữu tên đó.
      const made = addUser.run(id, display).changes
      if (made && !link.run(account.sub, id).changes) throw new Error('Google vừa được dùng ở yêu cầu khác.')
      db.exec('COMMIT')
      return made ? { name: display } : { error: 'Tên này đã được sử dụng.', status: 409 }
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  return { login, connect, disconnect, info }
}
