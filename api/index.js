// Vercel chạy tệp này cho mọi địa chỉ /api/...
let gate
module.exports = (req, res) => {
  try {
    // Tệp do backend/bundle.mjs tạo ra lúc triển khai.
    gate ||= require('../backend/dist/api')
    gate(req, res, { secure: true })
  } catch (error) {
    console.error(error)
    if (res.headersSent) return res.end()
    res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ error: 'Máy chủ chưa sẵn sàng. Hãy thử lại sau ít phút.' }))
  }
}
