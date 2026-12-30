import { createRequire } from 'node:module'
import { Worker } from 'node:worker_threads'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
let api

// API chạy ở luồng riêng: mã đổi thì mở luồng mới. Node không nạp lại được rules.mjs trong cùng một luồng.
function listen(port) {
  return new Promise((resolve, reject) => {
    api = new Worker(`
      const { parentPort, workerData } = require('node:worker_threads')
      const server = require(workerData.entry)
      server.on('error', error => { throw error })
      server.listen(workerData.port, '127.0.0.1', () => parentPort.postMessage(server.address().port))
    `, { eval: true, workerData: { entry: join(root, 'backend/server.js'), port } })
    let ready
    api.once('message', port => { ready = true; resolve(port) })
    api.on('error', error => ready ? console.error('API dừng vì lỗi, lưu lại mã để chạy lại.', error) : reject(error))
  })
}

let port
try {
  port = await listen(Number(process.env.PORT || 3001))
} catch (error) {
  if (error.code !== 'EADDRINUSE' || process.env.PORT) throw error
  console.warn('Cổng 3001 đang bận, tự chọn cổng khác cho API.')
  port = await listen(0)
}
const apiUrl = 'http://127.0.0.1:' + port
process.env.API_TARGET ||= apiUrl
console.log('API:', apiUrl)

const { createServer } = createRequire(new URL('./frontend/package.json', import.meta.url))('vite')
const frontend = await createServer({ root: 'frontend', server: { strictPort: false } })

let timer, restarting = Promise.resolve()
async function restart() {
  await api.terminate()
  try {
    await listen(port)
    console.log('API đã nạp mã mới.')
  } catch (error) {
    console.error('API chưa chạy lại được, sửa mã rồi lưu để thử lại.', error)
  }
}
function changed(file) {
  const path = relative(root, file).replaceAll('\\', '/')
  // Máy chủ dùng chung các tệp luật .mjs của giao diện.
  if (!/^(backend\/.*\.js|frontend\/src\/.*\.mjs)$/.test(path) || /\.test\.|\/(node_modules|dist)\//.test(path)) return
  clearTimeout(timer)
  timer = setTimeout(() => { restarting = restarting.then(restart) }, 200)
}
frontend.watcher.add(join(root, 'backend'))
for (const event of ['add', 'change', 'unlink']) frontend.watcher.on(event, changed)

await frontend.listen()
frontend.printUrls()
