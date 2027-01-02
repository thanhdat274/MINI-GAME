// Chơi thử 15 trò một thiết bị ở máy tính và điện thoại, giao diện sáng và tối.
// Chạy: node e2e/solo15.e2e.cjs   (đổi trang bằng BASE=http://localhost:3319, lưu ảnh bằng SHOTS=<thư mục>, lọc trò bằng ONLY=bong-ro,pha-gach)
const { chromium } = require('playwright')
const path = require('path')
const { pathToFileURL } = require('url')
let base = process.env.BASE
const shots = process.env.SHOTS
const games = (process.env.ONLY || 'danh-chuyen,da-cau,nem-lon,co-vay,chiem-lanh-tho,hanh-trinh-the-bai,rot-nuoc-phan-mau,giai-cuu-ket-xe,mat-chuoc-xep-tang,noi-dong-mau,bong-ro,pha-gach,ban-bi-sat,giai-o-chu').split(',')
const views = [
  { id: 'may-tinh-sang', width: 1280, height: 800, dark: false },
  { id: 'may-tinh-toi', width: 1280, height: 800, dark: true },
  { id: 'dien-thoai-sang', width: 375, height: 720, dark: false, hasTouch: true },
  { id: 'dien-thoai-toi', width: 375, height: 720, dark: true, hasTouch: true },
]
const problems = []
const wait = ms => new Promise(r => setTimeout(r, ms))
const START = 'button.primary:has-text("Bắt đầu")'

async function play(page, game, puzzles) {
  const main = page.locator('main').last()
  const button = text => page.getByRole('button', { name: text }).first()
  const canvas = page.locator('main canvas').first()
  const box = async () => (await canvas.count()) && canvas.boundingBox()
  if (game === 'rot-nuoc-phan-mau') {
    for (let i = 0; i < 60; i++) {
      const hint = button('Gợi ý')
      if (!await hint.isEnabled()) break
      await hint.click()
      const target = page.locator('.is-target')
      if (!await target.count()) return 'gợi ý không chỉ ống đích'
      await target.first().click()
      await wait(40)
    }
    return await button('Gợi ý').isEnabled() ? 'theo gợi ý mà không xong màn' : ''
  }
  if (game === 'giai-cuu-ket-xe') {
    await button(/Gợi ý/).click()
    await wait(300)
    return ''
  }
  if (game === 'noi-dong-mau') {
    for (let i = 0; i < 9 && await button(/Gợi ý/).count(); i++) await button(/Gợi ý/).click()
    return await page.getByText(/Hoàn thành Màn/).count() ? '' : 'gợi ý hết mà chưa xong màn'
  }
  if (game === 'giai-o-chu') {
    await page.keyboard.press('A')
    await button('Câu hỏi').click()
    await main.locator('.cw-clues button').nth(1).click()
    await button(/Đổi chủ đề/).click()
    await page.getByRole('button', { name: /Chơi tiếp/ }).waitFor({ timeout: 2000 })
    await page.locator(START).click()
    if (!/^1\//.test((await page.locator('.cw-progress').innerText()).trim())) return 'không giữ chữ đã điền'
    const puzzle = puzzles[0]
    for (const e of puzzle.entries) for (let i = 0; i < e.answer.length; i++) {
      const r = e.row + (e.dir === 'down' ? i : 0), c = e.col + (e.dir === 'across' ? i : 0)
      const cell = page.getByRole('button', { name: new RegExp(`^Hàng ${r + 1}, cột ${c + 1},`) })
      if (!await cell.count()) break
      await cell.click()
      await page.keyboard.press(e.answer[i])
    }
    return await page.getByText(/Hoàn thành:/).count() ? '' : 'điền đúng hết mà chưa thắng'
  }
  if (game === 'co-vay') {
    const svg = main.locator('svg').first()
    const b = await svg.boundingBox()
    for (const [x, y] of [[.3, .3], [.7, .7], [.3, .7]]) { await page.mouse.click(b.x + b.width * x, b.y + b.height * y); await wait(1200) }
    return ''
  }
  // Các trò còn lại: bấm nút trong ván và vuốt trên sân vài giây.
  const end = Date.now() + 6000
  for (let i = 0; Date.now() < end; i++) {
    const b = await box()
    if (b) {
      await page.mouse.move(b.x + b.width / 2, b.y + b.height * .85)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width * (.5 + (i % 3 - 1) * .04), b.y + b.height * .45, { steps: 5 })
      await page.mouse.up()
      // Ván vừa xong thì cú vuốt có thể chạm nút trên bảng kết quả: bỏ chọn để Space không bấm nút đó.
      await page.evaluate(() => document.activeElement?.blur())
      for (const key of ['Space', 'ArrowLeft', 'ArrowRight', 'KeyI']) await page.keyboard.press(key, { delay: 40 })
    }
    const list = main.locator('button:enabled:visible, main svg polygon, main svg path')
    const n = await list.count()
    if (n) {
      // Giữ đúng nút đã đọc chữ, vì ván có thể kết thúc và đổi nút giữa chừng.
      const one = await list.nth(Math.floor(Math.random() * n)).elementHandle({ timeout: 300 }).catch(() => null)
      if (!one) continue
      const text = await one.textContent().catch(() => 'Kho')
      if (!/Đổi|Chơi lại|Ván mới|Làm lại|Kho|Chọn|Chế độ/.test(text)) await one.click({ timeout: 300, force: true }).catch(() => {})
    }
    await wait(120)
  }
  return ''
}

async function one(context, view, game, puzzles) {
  const page = await context.newPage()
  const bad = text => problems.push(`${view.id} · ${game}: ${text}`)
  page.on('pageerror', e => bad('lỗi trang ' + e.message.slice(0, 200)))
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebSocket|net::/.test(m.text())) bad('console ' + m.text().slice(0, 200)) })
  const shot = name => shots && page.screenshot({ path: path.join(shots, `${game}-${view.id}-${name}.png`) })
  const wide = async where => {
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (over > 1) bad(`${where} tràn ngang ${over}px`)
  }
  try {
    await page.goto(`${base}/${game}`, { waitUntil: 'domcontentloaded' })
    await page.locator(START).waitFor({ timeout: 20000 })
    await wide('màn bắt đầu')
    await shot('1')
    await page.locator(START).click()
    await page.locator(START).waitFor({ state: 'detached', timeout: 5000 })
    await wait(500)
    await wide('trong ván')
    await shot('2')
    const wrong = await play(page, game, puzzles)
    if (wrong) bad(wrong)
    await wide('sau khi chơi')
    await shot('3')
    // Lượt bấm ngẫu nhiên có thể đang mở hộp hỏi: đóng lại đã.
    if (await page.locator('dialog[open]').count()) await page.keyboard.press('Escape')
    const leave = page.locator('.mode-top').first()
    await leave.click({ timeout: 4000 })
    const ok = page.locator('dialog[open] button.primary')
    await wait(200)
    if (await ok.count()) await ok.click()
    await page.locator(START).waitFor({ timeout: 4000 })
  } catch (e) {
    bad(e.message.split('\n').slice(0, 3).join(' ').slice(0, 300))
    await shot('loi')
  }
  await page.close()
}

;(async () => {
  const { PUZZLES } = await import(pathToFileURL(path.join(__dirname, '../frontend/src/games/crossword/puzzles.mjs')))
  let server
  if (!base) {
    process.env.DB_PATH = ':memory:'
    delete process.env.TURSO_DATABASE_URL
    delete process.env.VERCEL
    delete process.env.ALERT_WEBHOOK
    server = (await import('../serve.mjs')).server
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    base = 'http://127.0.0.1:' + server.address().port
  }
  const browser = await chromium.launch(require('./browser-options.cjs'))
  for (const view of views) {
    const context = await browser.newContext({ viewport: { width: view.width, height: view.height }, hasTouch: !!view.hasTouch })
    await context.addInitScript(dark => localStorage.setItem('color-scheme', dark ? 'dark' : 'light'), view.dark)
    try {
      for (const game of games) await one(context, view, game, PUZZLES)
    } finally {
      await context.close()
    }
  }
  await browser.close()
  server?.close()
  console.log(problems.length ? problems.join('\n') : `Đạt: ${games.length} trò × ${views.length} kiểu màn hình`)
  process.exit(problems.length ? 1 : 0)
})().catch(error => { console.error(error); process.exit(1) })
