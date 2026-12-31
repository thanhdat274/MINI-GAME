const assert = require('node:assert/strict')
const http = require('node:http')
const { chromium } = require('playwright')
process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL

// waitForFunction không chờ hàm async nên phải tự hỏi lại.
async function until(check, label) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return
    await new Promise(done => setTimeout(done, 300))
  }
  throw Error('Quá lâu: ' + label)
}

;(async () => {
  const { server } = await import('../serve.mjs')
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const inner = 'http://127.0.0.1:' + server.address().port
  const entry = (await (await fetch(inner)).text()).match(/src="(\/assets\/[^"]+)"/)[1]
  const next = '/assets/index-banmoi.js'
  // Đứng trước serve.mjs để giả lập việc vừa triển khai bản mới.
  let deployed = false
  const front = http.createServer(async (req, res) => {
    const chunks = []
    for await (const part of req) chunks.push(part)
    const path = req.url === next ? entry : req.url
    const { host, connection, 'accept-encoding': zip, ...headers } = req.headers
    const reply = await fetch(inner + path, { method: req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined })
    let body = Buffer.from(await reply.arrayBuffer())
    const type = reply.headers.get('content-type') || ''
    if (deployed && (path === '/sw.js' || type.includes('html'))) body = Buffer.from(body.toString().replaceAll(entry, next).replace(/const BUILD = "/, '$&moi'))
    const cookies = reply.headers.getSetCookie()
    res.writeHead(reply.status, { 'Content-Type': type, 'Cache-Control': reply.headers.get('cache-control') || 'no-store',
      'Content-Security-Policy': reply.headers.get('content-security-policy') || '', ...cookies.length && { 'Set-Cookie': cookies } })
    res.end(body)
  })
  await new Promise(done => front.listen(0, '127.0.0.1', done))
  const base = 'http://127.0.0.1:' + front.address().port
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
  try {
    const context = await browser.newContext({ viewport: { width: 375, height: 760 }, reducedMotion: 'reduce' })
    const p = await context.newPage()
    p.setDefaultTimeout(15000)
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    await p.goto(base)
    const cdp = await context.newCDPSession(p)
    const manifest = await cdp.send('Page.getAppManifest')
    assert.deepEqual(manifest.errors, [])
    assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(e => e.errorId !== 'in-incognito'), [])

    const name = 'Thử PWA'
    assert.equal(await p.evaluate(async newName => (await fetch('/api/profile/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Gấu Mây 123', type: 'guest', newName, avatar: '3-1', bio: '' }) })).status, name), 200)
    await p.reload()
    await p.locator('#profile', { hasText: name }).waitFor()
    await p.waitForFunction(() => !!navigator.serviceWorker.controller)
    // Chờ tải ngầm xong mọi tệp của bản này.
    const total = JSON.parse((await (await fetch(inner + '/sw.js')).text()).match(/const FILES = (\[.*\])/)[1]).length
    await until(async () => await p.evaluate(async () => {
      const [key] = await caches.keys()
      return (await (await caches.open(key)).keys()).filter(r => r.url.includes('/assets/')).length
    }) === total, 'tải ngầm')
    assert.equal(await p.evaluate(async () => {
      for (const key of await caches.keys()) for (const r of await (await caches.open(key)).keys()) if (r.url.includes('/api/')) return r.url
    }), undefined)

    // Mất mạng: mở những trò chưa từng mở, vẫn đúng tên.
    await context.setOffline(true)
    await p.goto(base+'/UNO')
    await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
    await p.locator('.ps-hand').waitFor()
    await p.goto(base+'/co-vua-2d')
    await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
    await p.locator('.chess-board').waitFor()
    await p.goto(base+'/co-tuong')
    await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
    await p.locator('.xq-grid').waitFor()
    await p.goto(base+'/ban-tau')
    await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
    await p.locator('.practice-sea button').first().click({timeout:6000}).catch(async e=>{console.log(errors,await p.evaluate(()=>[navigator.onLine,document.body.innerText.slice(-500)]));throw e})
    await p.locator('.practice-sea .latest').first().waitFor()
    await p.reload()
    await p.getByRole('button',{name:/Bắt đầu chơi/}).click()
    await p.locator('.practice-sea .latest').first().waitFor()
    for (const path of ['2048', 'co-caro', 'co-vua-3d', 'do-min', 'sudoku', 'ban-cung', 'noi-tu', 'co-tuong']) {
      await p.goto(base + '/' + path)
      await p.getByRole('button', { name: /Bắt đầu|Chơi tiếp|Ván mới/ }).first().waitFor({ timeout: 6000 })
        .catch(async () => { throw Error(path + ': ' + (await p.locator('body').innerText()).slice(-500) + errors) })
      await p.locator('#profile', { hasText: name }).waitFor()
    }
    await p.goto(base)
    await p.getByText('Đang ngoại tuyến').waitFor()
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/offline.png' })
    await context.setOffline(false)
    await p.getByText('Đang ngoại tuyến').waitFor({ state: 'detached', timeout: 20000 }) // Trang tự thử lại mỗi 15 giây.

    // Bản mới: không tự tải lại, không hiện trong ván, giữ kho cũ rồi mới dọn.
    await p.goto(base + '/2048')
    await p.evaluate(() => { window.still = true })
    deployed = true
    await p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update() })
    await until(async () => await p.evaluate(async () => (await caches.keys()).length) === 2, 'cài bản mới')
    await p.waitForTimeout(1000)
    assert.equal(await p.getByText('có bản mới').count(), 0)
    await p.locator('#logo').click()
    // Rời ván sang trang khác thì nhận bản mới luôn.
    await p.waitForFunction(() => !window.still && document.querySelector('.home'))
    assert.equal(await p.locator(`script[src="${next}"]`).count(), 1)

    // Đang xem kho: gõ dở thì không tải lại, ngừng tay thì tự tải lại.
    const q = await context.newPage()
    q.setDefaultTimeout(15000)
    await q.goto(base)
    await q.waitForFunction(() => !!navigator.serviceWorker.controller)
    const stale = () => q.evaluate(() => { window.still = true; navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'version', files: [] } })) })
    const search = q.getByLabel('Tìm trò chơi')
    await search.fill('cờ')
    await stale()
    await q.getByText('có bản mới').waitFor()
    await q.waitForTimeout(5500)
    assert.equal(await q.evaluate(() => window.still), true)
    await search.fill('')
    await search.blur()
    await q.waitForFunction(() => !window.still && document.querySelector('.home'))
    // Vừa tự tải lại xong thì không lặp, chỉ hiện nút.
    await stale()
    await q.getByText('có bản mới').waitFor()
    await q.waitForTimeout(5500)
    assert.equal(await q.evaluate(() => window.still), true)
    await q.close()
    await p.evaluate(() => { window.still = true; sessionStorage.cvRenew = Date.now(); navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'version', files: [] } })) })
    await p.getByText('có bản mới').waitFor()
    await p.emulateMedia({ colorScheme: 'dark' })
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/update.png' })
    await p.getByRole('button', { name: 'Tải lại', exact: true }).click()
    await p.waitForFunction(() => !window.still && document.querySelector('.home'))
    assert.equal(await p.locator(`script[src="${next}"]`).count(), 1)
    await p.waitForTimeout(1000)
    assert.equal(await p.getByText('có bản mới').count(), 0)
    assert.deepEqual(errors, [])

    // iPhone không có nút cài nên phải hiện hướng dẫn.
    const phone = await browser.newContext({ viewport: { width: 375, height: 760 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' })
    const ios = await phone.newPage()
    await ios.goto(base)
    await ios.getByText('Thêm vào MH chính').waitFor()
    if (process.env.SHOT) await ios.screenshot({ path: process.env.SHOT + '/ios.png' })
    await ios.getByRole('button', { name: 'Đã hiểu' }).click()
    await ios.reload()
    await ios.locator('.home').waitFor()
    assert.equal(await ios.getByText('Thêm vào MH chính').count(), 0)
    console.log('PWA: cài đặt, ngoại tuyến, tên người chơi, bản mới và iPhone đều đạt')
  } finally { await browser.close(); front.close(); front.closeAllConnections(); server.close(); server.closeAllConnections() }
})().catch(error => { console.error(error); process.exit(1) })
