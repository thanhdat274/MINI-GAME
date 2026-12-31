const assert = require('node:assert/strict')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { chromium } = require('playwright')
process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots = process.env.SHOTS || tmpdir()

async function run() {
  const { server } = await import('../serve.mjs')
  const { solve } = await import('../frontend/src/games/escape/solver.mjs')
  const { themes, unpack, view, DIRS } = await import('../frontend/src/games/escape/rules.mjs')
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const home = 'http://127.0.0.1:' + server.address().port, root = home + '/giai-ma-can-phong'
  const browser = await chromium.launch({ channel: 'chrome' }), errors = []
  const button = (p, name) => p.getByRole('button', { name }).first()
  const click = (p, name) => button(p, name).click()
  const photo = (p, name) => p.screenshot({ path: join(shots, 'escape-' + name + '.png'), fullPage: true })
  const flat = async p => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'không cuộn ngang')
  async function open(width, height, scheme) {
    const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: width < 500, colorScheme: scheme })).newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror', e => errors.push(e.message))
    p.on('response', async r => {
      if (!/\/escape\/(act|sync|start|join|create)$/.test(r.url()) || !r.ok()) return
      const text = await r.text().catch(() => '')
      if (/"(seed|answer|needs)"/.test(text)) errors.push('Lộ đáp án')
      if (text) p.last = JSON.parse(text)
    })
    return p
  }
  // Nhập đáp án bằng đúng những nút người chơi thấy.
  async function enter(p, lock, answer, v) {
    const box = p.locator('dialog.esc-sheet'), { face, type } = lock
    const tap = async (label, times = 1) => { for (let i = 0; i < times; i++) await box.getByRole('button', { name: label, exact: true }).click() }
    if (type === 'key') return tap(new RegExp(v.items.find(i => i.id === answer).name + '$'))
    if (['cipher', 'count', 'door'].includes(type)) for (let i = 0; i < answer.length; i++) await tap(face.symbols[i] + (answer[i] > 5 ? ' giảm' : ' tăng'), answer[i] > 5 ? 10 - answer[i] : +answer[i])
    if (type === 'order') for (const i of answer) await tap('Xếp ' + face.things[i])
    if (type === 'path') for (const d of answer) await tap('Đi ' + DIRS[d][3])
    if (type === 'clock') { await tap('+1 giờ', Math.floor(answer / 60)); await tap('+5 phút', answer % 60 / 5) }
    if (type === 'switch') for (let i = 0; i < answer.length; i++) if (+answer[i]) await box.locator('.esc-bulbs button').nth(i).click()
    if (type === 'weights') for (let i = 0; i < answer.length; i++) if (+answer[i]) await tap(`Quả ${face.weights[i]} kg`)
    await tap('Mở khóa')
  }
  // Giải cả phòng. Nhiều trang thì thay nhau mỗi người một việc.
  async function solveRoom(pages, state, snap = async () => {}) {
    const v0 = await state(), theme = themes[v0.theme], tried = new Set(), box = p => p.locator('dialog.esc-sheet')
    let turn = 0
    const next = () => pages[turn++ % pages.length]
    for (const s of theme.spots.filter(s => !v0.locks.some(l => l.spot === s.id))) {
      const p = next()
      await p.locator('.esc-room').getByRole('button', { name: new RegExp('^' + s.name + ',') }).click()
      await box(p).getByRole('button', { name: 'Tìm tiếp' }).click()
    }
    for (let step = 0; step < 40; step++) {
      const v = await state()
      if (v.phase === 'end') return
      let job
      for (const lock of v.locks.filter(l => !l.open)) { const answer = solve(lock, v, tried); if (answer != null) { job = { lock, answer }; break } }
      assert.ok(job, 'còn khóa giải được')
      const { lock, answer } = job, p = next(), name = lock.spot === 'door' ? 'Cửa ra' : theme.spots.find(s => s.id === lock.spot).name
      await p.locator('.esc-room').getByRole('button', { name: new RegExp('^' + name + ',') }).click()
      await snap(p, lock.type)
      await enter(p, lock, answer, v)
      if (lock.spot === 'door') { await p.locator('.esc-end').waitFor(); return }
      if (lock.type === 'key') {
        await box(p).getByText(/Món này không hợp|Tìm tiếp/).first().waitFor()
        if (await box(p).getByText(/Món này không hợp/).count()) { tried.add(lock.spot + answer); await box(p).getByRole('button', { name: 'Đóng' }).click(); continue }
      }
      await box(p).getByRole('button', { name: 'Tìm tiếp' }).click()
    }
    assert.fail('không giải xong')
  }
  const soloState = p => async () => {
    const text = await p.evaluate(() => localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('["escape","game"'))))
    return view(unpack(text, Date.now()))
  }
  // Phòng mới chưa lưu gì: lục một chỗ trước để có bản lưu.
  async function first(p) {
    await p.locator('.esc-spot.free').first().click()
    await p.locator('dialog.esc-sheet').getByRole('button', { name: 'Tìm tiếp' }).click()
  }

  async function solo(theme, level, scheme, width) {
    const p = await open(width, width < 500 ? 780 : 900, scheme), tag = `${themes[theme].id}-${scheme}-${width}`
    await p.goto(root)
    assert.equal(await p.locator('.esc-room').count(), 0, 'thấy màn hình bắt đầu trước')
    if (!theme) { await photo(p, 'start-' + tag); await click(p, /^Hôm nay/); assert.equal(await p.getByText('Độ khó', { exact: true }).count(), 0); await click(p, /^Một mình/) }
    await click(p, new RegExp(themes[theme].short)); await click(p, new RegExp('^' + ['Dễ', 'Vừa', 'Khó'][level]))
    await flat(p)
    await click(p, /Bắt đầu chơi/)
    await p.locator('.esc-room').waitFor()
    await photo(p, 'room-' + tag); await flat(p)
    await first(p)
    if (!theme) {
      // Tải lại trang rồi chơi tiếp ván dở.
      await p.reload(); await button(p, /^Chơi tiếp/).waitFor(); await click(p, /Bắt đầu chơi/)
      await p.locator('.esc-spot.open').first().waitFor()
      await click(p, /Đổi chế độ/); await click(p, /^Dừng$/); await click(p, /Bắt đầu chơi/)
      await p.locator('.esc-spot.locked').first().click(); await click(p, /Gợi ý/); await p.locator('.esc-hints li').waitFor()
      await p.keyboard.press('Escape'); await p.locator('dialog.esc-sheet').waitFor({ state: 'detached' })
    }
    await solveRoom([p], soloState(p), async (page, type) => { await flat(page); await page.screenshot({ path: join(shots, `escape-lock-${type}-${tag}.png`) }) })
    await p.getByText('Thoát ra rồi!').waitFor()
    await photo(p, 'end-' + tag); await flat(p)
    if (theme) return p.context().close()
    await click(p, /^Chơi lại/); await p.locator('.esc-room').waitFor()
    assert.equal(await p.locator('.esc-spot.open').count(), 0, 'ván mới tinh')
    await p.context().close()
  }

  async function online() {
    const [a, b] = [await open(1200, 860, 'light'), await open(375, 780, 'dark')], pages = [a, b]
    await a.goto(root); await click(a, /^Online/); await click(a, /Bắt đầu chơi/); await click(a, /Tạo phòng riêng/)
    await a.getByRole('heading', { name: /Phòng \d{6}/ }).waitFor()
    const code = new URL(a.url()).searchParams.get('phong')
    assert.match(code, /^\d{6}$/)
    await b.goto(root + '?phong=' + code)
    await b.getByText(/Đợi chủ phòng bắt đầu/).waitFor()
    await a.getByText('2/8',{exact:true}).waitFor()
    for (const [i, name] of [[1, /^Vừa/], [0, /Lâu đài ma/]]) { await a.locator('.room-rules .gs-btn').nth(i).click(); await a.getByRole('option', { name }).click() }
    await b.locator('.room-rules').filter({ hasText: /Lâu đài ma[^]*Vừa/ }).waitFor()
    await photo(a, 'lobby-pc'); await photo(b, 'lobby-375'); await flat(b)
    await click(a, /Bắt đầu giải mã/)
    for (const p of pages) await p.locator('.esc-room').waitFor()
    // Tải lại khi đang chơi vẫn vào thẳng phòng, kể cả khi địa chỉ không còn mã.
    await b.goto(root); await b.locator('.esc-room').waitFor()
    await a.locator('.esc-spot.locked').first().click(); await click(a, /Gọi cả đội/)
    await b.locator('.esc-spot.call').waitFor(); await a.keyboard.press('Escape')
    // Hai người nhìn thấy cùng một phòng sau mỗi lần cập nhật.
    const state = async () => {
      const goal = Math.max(...pages.map(p => p.last.open?.length || 0))
      for (const p of pages) for (let i = 0; i < 60 && p.last.phase === 'play' && p.last.open.length < goal; i++) await p.waitForTimeout(100)
      return pages.find(p => p.last.phase === 'end')?.last || a.last
    }
    await solveRoom(pages, state)
    for (const p of pages) await p.getByText('Thoát ra rồi!').waitFor()
    await photo(a, 'online-end-pc'); await photo(b, 'online-end-375'); await flat(b)
    await click(a, /^Chơi lại/)
    await b.locator('.esc-room').waitFor()
    await photo(b, 'online-room-375')
    await click(b, /Rời phòng/); await click(b, /^Đồng ý$/); await button(b, /Bắt đầu chơi/).waitFor()
    await a.locator('.esc-team .gone').waitFor()
    // Phòng công khai: người thứ hai bấm Tìm trận nhanh là vào cùng phòng.
    await click(a, /Rời phòng/); await click(a, /^Đồng ý$/)
    for (const p of pages) { await click(p, /^Online/); await click(p, /Bắt đầu chơi/); await click(p, /Tìm trận nhanh/); await p.getByRole('heading', { name: /Phòng \d{6}/ }).waitFor() }
    await a.getByText('2/8',{exact:true}).waitFor()
    for (const p of pages) await p.context().close()
  }

  async function library() {
    const p = await open(1200, 860, 'light')
    await p.goto(home + '/huong-dan'); await p.getByText('Giải mã căn phòng').first().waitFor()
    await p.goto(root); await click(p, /^Hôm nay/); await click(p, /Bắt đầu chơi/); await p.locator('.esc-room').waitFor()
    await p.locator('.esc-spot.locked').first().focus(); await p.keyboard.press('Enter'); await p.locator('dialog.esc-sheet').waitFor(); await p.keyboard.press('Escape')
    await click(p, /Cách chơi/); await p.getByText('Các loại khóa').first().waitFor()
    await photo(p, 'guide')
    await p.context().close()
  }

  try {
    // Các luồng không phụ thuộc nhau nên chạy cùng lúc.
    const jobs = await Promise.allSettled([solo(0, 0, 'light', 375), solo(1, 1, 'dark', 1200), solo(2, 2, 'light', 1200), solo(3, 2, 'dark', 375), online(), library()])
    const bad = jobs.flatMap((j, i) => j.status === 'rejected' ? [`luồng ${i}: ${j.reason.stack}`] : [])
    if (bad.length) for (const [i, c] of browser.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: join(shots, `escape-fail-${i}.png`) })
    assert.deepEqual(bad, [])
    assert.deepEqual(errors, [])
    console.log('Escape Chrome OK')
  } finally { await browser.close(); server.close() }
}
run().then(() => process.exit(0), e => { console.error(e.message); process.exit(1) })
