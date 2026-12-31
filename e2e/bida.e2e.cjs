// Hai người chơi Bida online bằng hai trình duyệt riêng.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run() {
  const { server } = await import('../serve.mjs')
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const url = 'http://127.0.0.1:' + server.address().port + '/bida-8-bong'
  const browser = await chromium.launch({ channel: 'chrome' })
  const errors = []
  try {
    const open = async (viewport, colorScheme) => {
      const p = await (await browser.newContext({ viewport, colorScheme })).newPage()
      p.setDefaultTimeout(8000)
      p.on('pageerror', e => errors.push(e.message))
      return p
    }
    const a = await open({ width: 375, height: 740 }, 'dark'), b = await open({ width: 1200, height: 850 }, 'light')
    const lobby = async p => {
      await p.goto(url)
      await p.getByRole('button', { name: /online/i }).first().click()
      await p.getByRole('button', { name: /Bắt đầu chơi/ }).click()
    }
    const banner = p => p.locator('.bida-banner')
    for (const p of [a, b]) {
      await lobby(p)
      const reply = p.waitForResponse(r => r.url().includes('/bida/quick'))
      await p.getByRole('button', { name: /Tìm trận nhanh/ }).click()
      assert.equal((await reply).status(), 200)
    }
    for (const p of [a, b]) {
      await banner(p).waitFor()
      const names = await p.locator('.bida-player strong').allInnerTexts()
      assert(names.length === 2 && names.every(n => n.replace('(Bạn)', '').trim()), names.join())
    }
    console.log('Ghép trận và tên OK')
    await a.getByText('Lượt của bạn').waitFor()
    await a.getByRole('button', { name: 'Đánh', exact: true }).click()
    // Bi phải lăn trên cả hai máy trước khi hiện kết quả.
    await Promise.all([a, b].map(async (p, i) => {
      const frames = await p.waitForFunction(() => {
        const c = document.querySelector('.bida-canvas')
        const s = (window.seen ||= new Set())
        s.add(c.toDataURL().length + ':' + c.toDataURL().slice(-4000))
        return document.querySelector('.bida-banner').innerText.startsWith('Phá bi! Có thể') ? 0 : s.size
      }, null, { timeout: 15000, polling: 200 })
      const count = await frames.jsonValue()
      assert(count >= 6, 'máy ' + i + ' chỉ thấy ' + count + ' khung hình')
    }))
    assert.doesNotMatch(await banner(a).innerText(), /chưa đủ lực/)
    assert.equal(await banner(a).innerText(), await banner(b).innerText())
    assert(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.SHOTS) for (const [i, p] of [a, b].entries()) await p.screenshot({ path: process.env.SHOTS + '/bida' + i + '.png' })
    console.log('Đánh bi và đồng bộ OK')
    await b.reload()
    await banner(b).waitFor()
    console.log('Tải lại vẫn ở phòng OK')
    await a.locator('.mode-switch').click()
    const left = a.waitForResponse(r => r.url().includes('/bida/leave'))
    await a.locator('dialog button, [role=alertdialog] button, [role=dialog] button').filter({ hasText: /Đồng ý|Rời|OK|Có|Tiếp/ }).first().click()
    assert.equal((await left).status(), 200)
    await b.getByText(/thắng!.*đã rời phòng/).waitFor()
    await b.locator('.mode-switch').click()
    console.log('Bỏ ván thì đối thủ thắng OK')
    await lobby(a)
    await a.getByRole('button', { name: /Tạo phòng riêng/ }).click()
    const code = (await a.locator('.ship-invite strong').innerText()).trim()
    await b.goto(url + '?phong=' + code)
    await banner(b).waitFor()
    await banner(a).waitFor()
    console.log('Link mời OK')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
    server.close()
  }
}
run().then(() => process.exit(0), e => { console.error(e); process.exit(1) })
