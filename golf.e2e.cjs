const assert = require('node:assert/strict')
const { chromium } = require('playwright')

process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL

async function putt(page, dx = -80, dy = 0) {
  const canvas = page.locator('.golf-canvas')
  await canvas.scrollIntoViewIfNeeded()
  const box = await canvas.boundingBox()
  assert(box && box.width > 100 && box.height > 60, 'canvas has valid size')
  const sx = box.x + box.width * 0.25
  const sy = box.y + box.height * 0.5
  await page.mouse.move(sx, sy)
  await page.mouse.down()
  await page.mouse.move(sx + dx, sy + dy, { steps: 10 })
  await page.mouse.up()
}

async function run() {
  const { server } = await import('./serve.mjs')
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const url = 'http://127.0.0.1:' + server.address().port + '/golf-mini'
  const browser = await chromium.launch({ channel: 'chrome' })
  const errors = []

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    page.setDefaultTimeout(8000)
    page.on('pageerror', e => errors.push(e.message))

    // --- Desktop flow ---
    await page.goto(url)
    await page.getByRole('heading', { name: 'Golf mini' }).waitFor()
    await page.getByRole('button', { name: /Đấu máy/ }).waitFor()
    await page.getByRole('button', { name: /Chơi đơn/ }).waitFor()
    await page.getByRole('button', { name: /Cùng máy/ }).waitFor()
    await page.getByRole('button', { name: /9 hố/ }).waitFor()
    await page.getByRole('button', { name: /3 hố/ }).waitFor()

    // How-to-play guide check
    await page.getByRole('button', { name: /Cách chơi/ }).click()
    await page.getByText(/Đưa bóng vào lỗ với ít gậy nhất/).waitFor()
    await page.keyboard.press('Escape')
    const closeGuide = page.getByRole('button', { name: /Đóng/ }).first()
    if (await closeGuide.isVisible().catch(() => false)) await closeGuide.click()

    // Select Đấu máy + 3 hố + Dễ -> Start
    await page.getByRole('button', { name: /Đấu máy/ }).click()
    await page.getByRole('button', { name: /3 hố/ }).click()
    await page.getByRole('button', { name: 'Dễ' }).click()
    await page.getByRole('button', { name: /Bắt đầu chơi/ }).click()

    await page.getByText('Hố 1/3').waitFor()
    await page.getByText(/Par 2/).waitFor()
    await page.getByText(/Gậy:\s*0/).waitFor()

    // Mode choice groups should not be present inside the game
    assert.equal(await page.locator('.entry-choices').count(), 0)

    // Putt shot
    await putt(page, -90, 0)
    await page.waitForTimeout(400)

    // Scorecard open & close
    await page.getByRole('button', { name: 'Mở bảng điểm' }).click()
    await page.locator('.golf-score-table').waitFor()
    await page.getByRole('button', { name: 'Đóng bảng điểm' }).click()
    await page.locator('.golf-score-table').waitFor({ state: 'detached' })

    // Mute toggle
    await page.getByRole('button', { name: 'Tắt âm thanh' }).click()
    await page.getByRole('button', { name: 'Bật âm thanh' }).waitFor()

    // Return to start screen via Đổi chế độ (confirm askUser dialog)
    await page.getByRole('button', { name: /Đổi chế độ/ }).click()
    const confirmBtn = page.getByRole('button', { name: /Đồng ý|OK|Có|Bỏ ván|Rời/i }).first()
    if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmBtn.click()
    }
    await page.getByRole('heading', { name: 'Golf mini' }).waitFor()
    console.log('desktop OK')

    // --- Mobile 375x760 flow ---
    await page.setViewportSize({ width: 375, height: 760 })
    await page.waitForTimeout(150)
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      'no horizontal overflow on mobile StartScreen'
    )

    await page.getByRole('button', { name: /Cùng máy/ }).click()
    await page.getByRole('button', { name: /2 người/ }).click()
    await page.getByRole('button', { name: /3 hố/ }).click()
    await page.getByRole('button', { name: /Bắt đầu chơi/ }).click()

    await page.getByText('Hố 1/3').waitFor()
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      'no horizontal overflow on mobile in-game'
    )
    const box = await page.locator('.golf-canvas').boundingBox()
    assert(box && box.width <= 375, `canvas fits mobile width (got ${box?.width})`)

    await putt(page, -60, 0)
    await page.waitForTimeout(300)
    console.log('mobile OK')

    assert.equal(errors.length, 0, `unexpected page errors: ${errors.join('; ')}`)
  } finally {
    await browser.close()
    server.close()
  }
}

run().then(() => process.exit(0), e => {
  console.error(e)
  process.exit(1)
})
