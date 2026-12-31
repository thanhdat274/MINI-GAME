// Hộp hỏi của web thay cho hộp confirm của trình duyệt.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL

;(async()=>{
  const {server}=await import('../serve.mjs')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  const shots=process.env.SCREENSHOTS, errors=[]
  async function run(width,height,colorScheme){
    const context=await browser.newContext({viewport:{width,height},colorScheme}), p=await context.newPage()
    p.setDefaultTimeout(10000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('dialog',d=>{errors.push('Hộp của trình duyệt: '+d.message()); d.dismiss()})
    const box=p.locator('.cv-ask'), no=box.getByText('Hủy',{exact:true}), yes=box.locator('.primary')
    const shot=name=>shots && p.screenshot({path:`${shots}/${name}-${width}.png`})
    const change=p.getByRole('button',{name:/Đổi (chế độ|độ khó)/})

    // Đồng hồ Nối hình dừng khi đang hỏi. Esc, Hủy, bấm ra ngoài đều giữ ván.
    await p.goto(base+'/noi-hinh')
    await p.locator('.game-entry .primary').click()
    const clock=p.locator('.link-stats b').first()
    await clock.waitFor()
    await p.getByRole('button',{name:/Gợi ý/}).click()
    for(const stay of [()=>p.keyboard.press('Escape'),()=>no.click(),()=>p.mouse.click(5,5)]){
      await change.click()
      await box.waitFor()
      assert.equal(await box.count(),1)
      await stay()
      await box.waitFor({state:'detached'})
      assert.ok(await clock.isVisible())
    }
    await change.click()
    await box.waitFor()
    await shot('noi-hinh')
    const before=await clock.innerText()
    await p.waitForTimeout(2300)
    assert.equal(await clock.innerText(),before)
    const size=await yes.boundingBox()
    assert.ok(size.height>=44)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
    await yes.click()
    await p.locator('.game-entry').waitFor()

    // Rắn chơi một mình đứng yên khi đang hỏi. Phím của trò không lọt qua hộp.
    await p.goto(base+'/ran-san-moi')
    await p.locator('.game-entry .primary').click()
    await p.locator('.snake-hud').waitFor()
    await change.first().click()
    await box.waitFor()
    await shot('ran')
    await p.keyboard.press('Space') // Đang ở nút Hủy.
    await box.waitFor({state:'detached'})
    assert.ok(await p.locator('.snake-hud').isVisible())
    await change.first().click()
    await yes.click()
    await p.locator('.game-entry').waitFor()

    // Nút Quay lại của trình duyệt đóng hộp.
    await p.goto(base+'/ho-so')
    await p.evaluate(()=>history.pushState(null,'','/ho-so?x'))
    await p.getByText('Chỉnh sửa hồ sơ').first().click()
    await p.getByText(/Vẽ avatar|Vẽ tiếp/).click()
    const canvas=await p.locator('dialog[open] canvas, dialog[open] [role=grid], dialog[open] svg').first().boundingBox()
    await p.mouse.click(canvas.x+canvas.width/2,canvas.y+canvas.height/2)
    await p.keyboard.press('Escape')
    await box.waitFor()
    await shot('ve')
    await no.click()
    assert.equal(await p.locator('dialog[open]').count(),1)
    await p.keyboard.press('Escape')
    await yes.click()
    await p.waitForFunction(()=>!document.querySelector('dialog[open]'))
    await context.close()
    console.log('OK',width,colorScheme)
  }
  try {
    await Promise.all([run(1366,800,'dark'),run(375,812,'light')])
    assert.deepEqual(errors,[])
  } finally {
    await browser.close()
    server.close()
  }
  process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
