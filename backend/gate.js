// Cửa vào /api khi trang ở trên Internet: bỏ tiền tố /api và thêm Secure cho cookie.
const backend = require('./server')

module.exports = (req, res, { secure }) => {
  if (secure) {
    const set = res.setHeader
    res.setHeader = (name, value) => set.call(res, name, name === 'Set-Cookie' ? [value].flat().map(v => v + '; Secure') : value)
  }
  req.url = req.url.replace(/^\/api(?=\/)/, '')
  backend.emit('request', req, res)
}
