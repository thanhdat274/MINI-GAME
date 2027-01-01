const assert = require('node:assert/strict')
const path = require('node:path')
const os = require('node:os')
const { chromium } = require('playwright')
process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL

const shots = process.env.SHOTS || os.tmpdir()
const seed = 'a'.repeat(32)
const screens = { may: [1366, 768], rong: [1920, 1080], bang: [820, 1180], nho: [375, 667], cao: [390, 844], ngang: [740, 360] }

async function run() {
  const rules = await import('../frontend/src/games/reversi/rules.mjs')
  const { server } = await import('../serve.mjs')
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const root = 'http://127.0.0.1:' + server.address().port
  const browser = await chromium.launch({ channel: 'chrome' })
  const errors = []
  async function open(size, url = '/co-lat', { dark } = {}) {
    const [width, height] = screens[size]
    const context = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? 'dark' : 'light', hasTouch: width < 900 })
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', e => errors.push(size + ': ' + e.message))
    await page.goto(root + '/')
    await page.waitForLoadState('networkidle')
    await page.goto(root + url)
    return page
  }
  const click = (page, name) => page.getByRole('button', { name }).first().click()
  const start = page => page.getByRole('button', { name: /Bắt đầu chơi|Vào sảnh/ }).click()
  const discs = page => page.locator('.rv-board .rv-piece').count()
  const shot = (page, name) => page.screenshot({ path: path.join(shots, 'reversi-' + name + '.png') })
  async function fits(page, name) {
    const found = await page.evaluate(() => {
      const board = document.querySelector('.rv-frame').getBoundingClientRect()
      return { over: document.documentElement.scrollWidth - innerWidth, w: board.width, h: board.height, top: board.top + scrollY, tall: innerHeight, cell: document.querySelector('.rv-board button').getBoundingClientRect().width }
    })
    console.log(name, JSON.stringify(found))
    assert.ok(found.over <= 0, name + ' cuộn ngang')
    assert.ok(found.h <= found.tall, name + ' bàn cao hơn màn hình')
    assert.ok(Math.abs(found.w - found.h) < 8, name + ' bàn không vuông')
  }

  try {
    // Mỗi lúc chạy vài việc thôi để máy không quá tải.
    const jobs = [
      // Mọi cỡ màn hình: màn bắt đầu, vào ván, không cuộn ngang.
      ...Object.keys(screens).map((size, i) => async () => {
        const page = await open(size, '/co-lat', { dark: i % 2 === 1 })
        await page.getByRole('button', { name: /Bắt đầu chơi/ }).waitFor()
        assert.equal(await page.locator('.rv-board').count(), 0)
        await shot(page, size + '-dau')
        await start(page)
        await page.locator('.can').first().click()
        await page.waitForFunction(() => document.querySelectorAll('.rv-board .rv-piece').length === 6)
        await page.waitForTimeout(900)
        await fits(page, size)
        await shot(page, size + '-van')
        assert.equal(await page.getByRole('button', { name: 'Đấu máy', exact: true }).count(), 0)
      }),

      // Hai cỡ bàn còn lại, ở máy tính và điện thoại.
      ...[[6, 'may'], [6, 'nho'], [10, 'nho'], [10, 'ngang']].map(([n, size]) => async () => {
        const page = await open(size)
        await click(page, new RegExp('^' + n + ' × ' + n))
        await start(page)
        assert.equal(await page.locator('.rv-board > button').count(), n * n)
        await page.locator('.can').first().click()
        await page.waitForFunction(() => document.querySelectorAll('.rv-board .rv-piece').length === 6)
        await page.waitForTimeout(700)
        await fits(page, n + '-' + size)
        await shot(page, n + '-' + size)
        await page.goto(root + '/co-lat?tiep')
        await page.locator('.rv-board').waitFor()
        assert.equal(await page.locator('.rv-board > button').count(), n * n)
      }),

      // Cùng máy: đi, đi lại, gợi ý, đổi chế độ, chơi tiếp, ẩn dấu.
      async () => {
        const page = await open('may')
        await click(page, /^Cùng máy/)
        await page.getByLabel('Tên người chơi cùng').fill('Bạn Lan')
        await click(page, /^Ẩn/)
        await start(page)
        assert.equal(await page.locator('.can').count(), 0)
        await page.getByRole('button', { name: 'Ô a1, trống' }).click()
        await page.getByText('Ô a1 không kẹp được quân nào.').waitFor()
        await page.getByRole('button', { name: 'Ô d3, trống' }).click()
        assert.equal(await discs(page), 5)
        await page.getByText('Lượt của Bạn Lan · Quân trắng').waitFor()
        await click(page, 'Đi lại')
        assert.equal(await discs(page), 4)
        await click(page, 'Gợi ý')
        await page.locator('.tip').click()
        assert.equal(await discs(page), 5)
        await page.goto(root + '/co-lat?tiep')
        await page.locator('.rv-board').waitFor()
        assert.equal(await discs(page), 5)
        await click(page, 'Đổi chế độ')
        await page.locator('dialog[open] button.primary').click()
        await page.getByRole('button', { name: /Bắt đầu chơi/ }).waitFor()
      },

      // Đi từng nước tới hết ván với máy Dễ, rồi xem lại.
      async () => {
        const page = await open('cao')
        await click(page, /^Dễ/)
        await start(page)
        await page.locator('.can').first().click()
        await page.waitForFunction(() => Object.keys(localStorage).some(k => k.includes('unfinished-reversi') && localStorage[k]))
        // Viết sẵn gần hết ván vào bản lưu để khỏi chờ máy đi cả 30 lượt.
        let game = rules.emptyGame(), moves = []
        while (!game.done) {
          const i = game.turn === 'B' ? rules.legal(game)[0] : rules.computerMove(game, 'easy', seed)
          moves.push(i)
          game = rules.place(game, i)
        }
        const history = rules.replay(moves)
        let cut = moves.length - 1
        while (history[cut].turn !== 'B') cut--
        await page.evaluate(({ moves, seed }) => {
          const key = Object.keys(localStorage).find(k => k.includes('unfinished-reversi'))
          localStorage[key] = JSON.stringify({ ...JSON.parse(localStorage[key]), seed, moves })
        }, { moves: moves.slice(0, cut), seed })
        await page.goto(root + '/co-lat?tiep')
        await page.locator('.rv-board').waitFor()
        assert.equal(await discs(page), 4 + cut)
        for (const i of moves.slice(cut)) {
          if (await page.locator('dialog[open]').count()) break
          const cell = page.locator('.rv-board > button').nth(i)
          if (!await cell.locator('.rv-piece').count()) await cell.click({ timeout: 8000 }).catch(() => {})
        }
        await page.locator('.rv-result[open]').waitFor()
        await page.locator('.rv-result').getByText('Đã lưu kết quả').waitFor()
        await page.waitForTimeout(400)
        await shot(page, 'ket-qua')
        await page.locator('.rv-result').getByRole('button', { name: /Xem lại ván/ }).click()
        await page.waitForFunction(() => !document.body.innerText.includes('Đang tìm nước thua'))
        await shot(page, 'xem-lai')
        await page.getByLabel('Chọn nước đi để xem').fill('10')
        await click(page, 'Thử từ đây')
        await page.locator('.can').first().click()
        await click(page, 'Về ván gốc')
        await click(page, /Xem bảng|Bảng xếp hạng|Xếp hạng/)
        await page.locator('.rv-ranks[open] table').waitFor()
        await page.waitForTimeout(300)
        await shot(page, 'xep-hang')
      },

      // Hai người vào phòng, mời bằng đường dẫn, tải lại vẫn ở trong phòng.
      async () => {
        const [a, b] = [await open('may', '/co-lat', { dark: true }), await open('nho')]
        await click(a, /^Phòng online/)
        await shot(a, 'chon-online')
        await start(a)
        await shot(a, 'sanh')
        await click(a, 'Tạo phòng riêng')
        await a.locator('.ship-invite').waitFor()
        // Chủ phòng đổi cỡ bàn, người được mời vào thấy đúng bàn đó.
        assert.equal(await a.locator('.rv-board > button').count(), 64)
        await a.getByLabel('Cỡ bàn').click()
        await a.getByRole('option', { name: '10 × 10' }).click()
        await a.waitForFunction(() => document.querySelectorAll('.rv-board > button').length === 100)
        await a.waitForTimeout(400)
        await shot(a, 'cho-ban')
        const code = (await a.locator('.ship-invite strong').innerText()).trim()
        await b.goto(root + '/co-lat?phong=' + code)
        await b.locator('.rv-board').waitFor()
        assert.equal(await b.locator('.rv-board > button').count(), 100)
        await b.getByText('Bàn 10 × 10').waitFor()
        await a.locator('.can').first().click()
        await b.getByText(/Đến lượt bạn/).waitFor()
        await b.locator('.can').first().click()
        await a.getByText(/Đến lượt bạn/).waitFor()
        await a.reload()
        await a.locator('.rv-board').waitFor()
        assert.equal(await discs(a), 6)
        await fits(b, 'phòng 375')
        await shot(b, 'phong')
        await click(a, 'Rời phòng')
        if (await a.locator('dialog[open] button.primary').count()) await a.locator('dialog[open] button.primary').click()
        await b.locator('.rv-result[open]').getByText('Bạn thắng!').waitFor()
      },

      // Tìm trận nhanh ghép hai người.
      async () => {
        const pages = await Promise.all([open('may'), open('cao')])
        for (const page of pages) {
          await click(page, /^Phòng online/)
          await start(page)
          await click(page, 'Tìm trận nhanh')
          await page.locator('.rv-seats, .rv-board').first().waitFor({ state: 'attached' })
        }
        // Bàn cờ chỉ hiện khi đã đủ hai người.
        for (const page of pages) await page.locator('.rv-board').waitFor()
        await pages[0].getByText(/Đến lượt bạn|Chờ đối thủ · /).waitFor()
      },

      // Kho và trang hướng dẫn.
      async () => {
        const page = await open('may', '/')
        const card = page.locator('a[href="/co-lat"]').first()
        await card.scrollIntoViewIfNeeded()
        await page.waitForTimeout(500)
        await shot(page, 'kho')
        await page.goto(root + '/co-lat')
        await click(page, /Cách chơi/)
        await page.getByText(/kẹp được ít nhất một quân/).first().waitFor()
        await page.waitForTimeout(300)
        await shot(page, 'cach-choi')
      }
    ]
    await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await jobs.shift()() }))
    assert.deepEqual(errors, [])
    console.log('Cờ lật: đạt')
  } finally {
    await browser.close()
    server.close()
    server.closeAllConnections()
  }
}
run().then(() => process.exit(0), e => { console.error(e); process.exit(1) })
