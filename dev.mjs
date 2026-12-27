import { createRequire } from 'node:module'
import { once } from 'node:events'
import backend from './backend/server.js'

async function listen(port) {
  backend.listen(port, '127.0.0.1')
  await once(backend, 'listening')
}

try {
  await listen(Number(process.env.PORT || 3001))
} catch (error) {
  if (error.code !== 'EADDRINUSE' || process.env.PORT) throw error
  console.warn('Cổng 3001 đang bận, tự chọn cổng khác cho API.')
  await listen(0)
}
const apiUrl = 'http://127.0.0.1:' + backend.address().port
process.env.API_TARGET ||= apiUrl
console.log('API:', apiUrl)

const { createServer } = createRequire(new URL('./frontend/package.json', import.meta.url))('vite')
const frontend = await createServer({ root: 'frontend', server: { strictPort: false } })
await frontend.listen()
frontend.printUrls()
