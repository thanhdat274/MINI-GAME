// Service worker của Chơi Vui. Chỉ lưu giao diện và tệp tĩnh, không bao giờ lưu /api.
// vite.config.js điền BUILD và FILES lúc build, nên mỗi bản mới là một kho lưu riêng.
const BUILD = '__BUILD__'
const FILES = ['__FILES__']
const PREFIX = 'choivui-shell-'
const NAME = PREFIX + BUILD
const EXTRA = ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(NAME)
  const page = await fetch('/', { cache: 'reload' })
  if (!page.ok) throw Error('Trang chủ chưa sẵn sàng')
  const html = await page.clone().text()
  const shell = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), m => m[1])
  // Trang và service worker phải cùng một bản, nếu không thì để lần sau cài lại.
  if (!shell.length || shell.some(file => !FILES.includes(file))) throw Error('Trang chủ khác bản')
  await cache.addAll([...shell, ...EXTRA])
  await cache.put('/', page)
  // An toàn vì bản liền trước vẫn được giữ cho các tab đang mở.
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  const names = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== NAME)
  for (const key of names.slice(0, -1)) await caches.delete(key)
  await self.clients.claim()
  for (const client of await self.clients.matchAll({ type: 'window' })) client.postMessage({ type: 'version', files: FILES })
})()))

// Trang gọi khi rảnh: tải nốt các trò chưa mở để chơi được lúc mất mạng.
let filling
async function reportLibrary(status) {
  for(const client of await self.clients.matchAll({type:'window'}))
    client.postMessage({type:'library',status})
}
async function fill() {
  await reportLibrary('loading')
  const cache = await caches.open(NAME)
  for (const file of FILES) {
    if (await cache.match(file)) continue
    try {
      const res = await caches.match(file) || await fetch(file, { credentials: 'omit' })
      if (!res.ok) return reportLibrary('partial')
      await cache.put(file, res)
    } catch { return reportLibrary('partial') }
  }
  await reportLibrary('ready')
}
self.addEventListener('message', event => {
  if (event.data === 'fill') event.waitUntil(filling ||= fill().finally(() => { filling = null }))
})

async function openPage(request) {
  const saved = await (await caches.open(NAME)).match('/')
  // Trang không cần cookie, đi kết nối riêng như openFile.
  const live = fetch(request, { credentials: 'omit' })
  if (!saved) return live
  live.catch(() => {})
  // Mạng chập chờn thì không bắt người chơi chờ mãi.
  const late = new Promise(done => setTimeout(done, 5000, saved))
  try { return await Promise.race([live, late]) } catch { return saved }
}
async function openFile(request) {
  const hit = await caches.match(request)
  if (hit) return hit
  // Không kèm cookie thì đi bằng kết nối riêng, tránh lỗi treo kết nối của trang (xem src/lane.js).
  const res = await fetch(request, { credentials: 'omit' })
  if (res.ok && !res.redirected) {
    const copy = res.clone()
    caches.open(NAME).then(cache => cache.put(request, copy)).catch(() => {})
  }
  return res
}
self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') event.respondWith(openPage(request))
  else if (url.pathname.startsWith('/assets/') || EXTRA.includes(url.pathname)) event.respondWith(openFile(request))
})
