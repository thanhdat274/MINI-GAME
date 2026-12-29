import { isPage } from './pages.mjs'
// Máy chủ để đưa Chơi Vui lên Internet, đặt sau một proxy có HTTPS. Chơi trong nhà thì dùng lan.mjs.
import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import { gzipSync } from 'node:zlib'
import gate from './backend/gate.js'

const root = new URL('./frontend/dist/', import.meta.url)
if (!existsSync(new URL('index.html', root))) throw new Error('Chưa có frontend/dist. Hãy chạy: npm --prefix frontend run build')
const types = {
  '.webmanifest':'application/manifest+json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav'
}
const files = new Map()
function add(url, name, cache) {
  const type = types[extname(name)]
  if (!type) return
  const body = readFileSync(new URL(name, root))
  files.set(url, { type, cache, body, zip: /^(text|application)|svg/.test(type) ? gzipSync(body) : null })
}
add('/', 'index.html', 'no-cache')
for(const file of ['manifest.webmanifest','sw.js','icon-192.png','icon-512.png']) add('/'+file,file,'no-cache')
// Tên tệp có mã băm nên trình duyệt giữ mãi được.
for (const name of readdirSync(new URL('assets/', root))) add('/assets/' + name, 'assets/' + name, 'public, max-age=31536000, immutable')

// Chỉ bật khi chắc chắn có proxy đứng trước, nếu không ai cũng giả được địa chỉ của mình.
const trusted = process.env.TRUST_PROXY === '1'

export const server = createServer((req, res) => {
  const secure = trusted && req.headers['x-forwarded-proto'] === 'https'
  // Âm thanh ngắn được Vite nhúng thẳng vào mã dưới dạng data:.
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  // Nút Google cần biết tên miền của trang; đường dẫn vẫn không bị gửi ra ngoài.
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  // Mã sha256 là của đoạn script chọn sáng/tối trong index.html. Sửa script thì đổi mã ở đây và trong vercel.json.
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'sha256-QuILvJ3xNpCOi3prIBCV6izoYpEW58Fb7x1e4mUVBhA=' https://accounts.google.com/gsi/client; frame-src https://accounts.google.com/gsi/; connect-src 'self' data: https://accounts.google.com/gsi/; media-src 'self' data: blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
  if (secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000')
  const path = req.url.split('?')[0]
  if (path === '/healthz') return res.end('ok')
  if (path.startsWith('/api/')) {
    const ip = trusted && req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress
    return gate(req, res, { ip, secure })
  }
  const file = req.method === 'GET' || req.method === 'HEAD' ? files.get(isPage(path) ? '/' : path) : null
  if (!file) return res.writeHead(404).end()
  const zip = file.zip && /\bgzip\b/.test(req.headers['accept-encoding'] || '')
  const body = zip ? file.zip : file.body
  res.writeHead(200, {
    'Content-Type': file.type, 'Content-Length': body.length, 'Cache-Control': file.cache, Vary: 'Accept-Encoding',
    ...zip && { 'Content-Encoding': 'gzip' }
  })
  res.end(req.method === 'HEAD' ? undefined : body)
})

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  server.listen(Number(process.env.PORT || 8080), process.env.HOST || '127.0.0.1', () => {
    const { address, port } = server.address()
    console.log(`Chơi Vui đang chạy tại ${address}:${port}`)
  })
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => {
    server.close(() => process.exit(0))
    server.closeIdleConnections()
    setTimeout(() => process.exit(0), 5000).unref()
  })
}
