// Ba đề mỗi ngày mở từ màn hình bắt đầu của game: Tranh số, Ô chữ, Rót nước. SHOTS=<thư mục> để chụp ảnh.
process.env.DB_PATH = ':memory:'
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { lineRuns } = require('../frontend/src/games/nonogram/rules.mjs')
const { WORDS } = require('../frontend/src/games/crossword/daily.mjs')
const { findSolution } = require('../frontend/src/games/watersort/rules.mjs')
const shots = process.env.SHOTS

function paint({ rows, cols }) {
  const lines = {}
  for (let m = 0; m < 1024; m++) { const row = Array.from({ length: 10 }, (_, i) => m >> i & 1); (lines[lineRuns(row)] ||= []).push(row) }
  let a = rows.map(c => lines[c]), b = cols.map(c => lines[c])
  const trim = (x, y) => x.map((list, i) => list.filter(line => line.every((v, j) => y[j].some(o => o[i] === v))))
  for (let i = 0; i < 40; i++) { a = trim(a, b); b = trim(b, a) }
  return a.map(r => r[0])
}
const solve = {
  async nonogram(page, run) {
    const art = paint(run.clues), cell = (r, c) => page.locator(`[data-r="${r}"][data-c="${c}"]`)
    const miss = art[0].indexOf(0) // Tô nhầm rồi bấm lại để xóa.
    await cell(0, miss).click(); await cell(0, miss).click()
    for (let r = 0; r < 10; r++) {
      if (r === 5) { await page.reload(); await page.locator('.ng-board').waitFor() } // Tải lại vẫn còn bài.
      for (let c = 0; c < 10; c++) if (art[r][c]) await cell(r, c).click()
    }
  },
  async crossword(page, run) {
    await page.getByRole('button', { name: /Mở ô này/ }).click()
    await page.locator('.cw-cell-revealed').waitFor()
    for (const e of run.entries) {
      const word = WORDS.find(w => w.clue === e.clue)
      await page.getByRole('button', { name: /Câu hỏi/ }).click()
      await page.locator('.cw-clues button', { hasText: e.clue }).click()
      for (let i = 0; i < e.length; i++) {
        const r = e.row + (e.dir === 'down' ? i : 0), c = e.col + (e.dir === 'down' ? 0 : i)
        const box = page.getByRole('button', { name: new RegExp(`^Hàng ${r + 1}, cột ${c + 1}\\D`) })
        if (/trống/.test(await box.getAttribute('aria-label'))) { await box.click(); await page.locator('.cw-key', { hasText: word.answer[i] }).click() }
      }
    }
  },
  async watersort(page, run) {
    for (const [from, to] of findSolution(run.tubes, 20000)) {
      await page.locator('.ws-tube').nth(from).click()
      await page.locator('.ws-tube').nth(to).click()
    }
  }
}
;(async () => {
  const { server } = await import('../serve.mjs')
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const base = 'http://127.0.0.1:' + server.address().port, errors = []
  const browser = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
  const list = [['nonogram', 'giai-tranh-so', 'Tranh hôm nay', /Giải xong/], ['crossword', 'giai-o-chu', 'Ô chữ hôm nay', /9\/10 điểm/], ['watersort', 'rot-nuoc-phan-mau', 'Bàn hôm nay', /bước · /]]
  await Promise.all([[1280, 720, 'light'], [375, 667, 'dark'], [740, 360, 'dark'], [360, 640, 'light']].map(async ([width, height, colorScheme]) => {
    const context = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: 'block' }), page = await context.newPage()
    page.setDefaultTimeout(15000)
    page.on('pageerror', e => errors.push(e.message))
    const shot = async name => {
      const over = await page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth])
      if (shots) { await page.screenshot({ path: `${shots}/daily-${width}-${name}.png` }); console.log(width, name, over.join()) }
      assert.ok(over[1] <= 0, name + ' tràn ngang')
    }
    for (const [kind, path, option, score] of list) {
      await page.goto(base + '/' + path)
      await page.getByRole('button', { name: option }).click()
      await shot(kind + '-menu')
      await page.getByRole('button', { name: /Bắt đầu chơi/ }).click()
      await page.waitForURL('**/thu-thach/' + kind)
      const started = page.waitForResponse('**/daily/start')
      await page.getByRole('button', { name: /Bắt đầu chơi/ }).click()
      const run = await (await started).json()
      await page.locator('.ng-board,.cw-board,.ws-stage').waitFor()
      await page.waitForTimeout(300)
      await shot(kind)
      await solve[kind](page, run)
      assert.match(await page.locator('.site-score').innerText(), score)
      await shot(kind + '-done')
    }
    await page.goto(base + '/thu-thach')
    await page.locator('.site-card').first().waitFor()
    await shot('all')
    const file = page.waitForEvent('download')
    await page.getByRole('button', { name: /Tạo ảnh/ }).click()
    if (shots && width === 1280) await (await file).saveAs(shots + '/daily-poster.png'); else await file
  }))
  assert.deepEqual(errors, [])
  console.log('daily OK')
  await browser.close(); process.exit()
})().catch(err => { console.error(err); process.exit(1) })
