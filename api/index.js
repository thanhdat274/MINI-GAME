// Vercel chạy tệp này cho mọi địa chỉ /api/...
let gate
module.exports = (req, res) => {
  try {
    // Tệp do backend/bundle.mjs tạo ra lúc triển khai.
    gate ||= require('../backend/dist/api')
    // Vercel tự ghi x-forwarded-for nên người gọi không giả được.
    gate(req, res, { secure: true, ip: req.headers['x-forwarded-for']?.split(',')[0].trim() })
  } catch (error) {
    console.error(error)
    if (res.headersSent) return res.end()
    res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ error: 'Máy chủ chưa sẵn sàng. Hãy thử lại sau ít phút.' }))
  }
}
