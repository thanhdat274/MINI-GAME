// Thẻ khách: mã khách đã mã hóa, thay cookie khi trình duyệt gọi API bằng kết nối không kèm cookie (xem frontend/src/lane.js).
// Trình duyệt giữ thẻ nhưng không đọc được mã khách bên trong, và thẻ tự hết hạn.
const { createCipheriv, createDecipheriv, hkdfSync, randomBytes } = require('node:crypto')

const LIFE = 24 * 3600e3
// Mọi máy của Vercel phải mở được thẻ của nhau nên khóa lấy từ bí mật chung. Chạy ở máy thì mỗi lần bật một khóa mới.
const key = Buffer.from(hkdfSync('sha256', process.env.TURSO_AUTH_TOKEN || randomBytes(32), '', 'choivui-pass', 32))

exports.issue = (guest, now = Date.now()) => {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, iv)
  const text = Buffer.concat([cipher.update(now + LIFE + ' ' + guest, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), text]).toString('base64url')
}
// Trả về mã khách, hoặc undefined nếu thẻ sai hay hết hạn.
exports.open = (pass, now = Date.now()) => {
  try {
    const raw = Buffer.from(pass, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12), { authTagLength: 16 })
    decipher.setAuthTag(raw.subarray(12, 28))
    const [end, guest] = (decipher.update(raw.subarray(28), undefined, 'utf8') + decipher.final('utf8')).split(' ')
    if (+end > now) return guest
  } catch { /* Thẻ hỏng thì coi như không có. */ }
}
