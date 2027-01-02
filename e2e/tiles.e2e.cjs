const assert = require('node:assert/strict')
const {chromium} = require('playwright')
process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL

async function run() {
  const {server} = await import('../serve.mjs')
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  let browser
  try {
    browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'})
    const page = await browser.newPage({viewport:{width:375,height:812},hasTouch:true})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.goto('http://127.0.0.1:'+server.address().port+'/san-tan-bang')
    await page.locator('.game-entry button.primary').tap()
    const moves=page.locator('.ice-board button:enabled')
    await moves.first().tap()
    await page.getByText(/Lượt Bạn · 2 bước/).waitFor()
    await page.locator('.mode-top').tap()
    await page.getByRole('button',{name:'2 người cùng máy'}).tap()
    await page.locator('.game-entry button.primary').tap()
    await page.context().setOffline(true)
    await page.getByText(/Mất mạng ·/).waitFor()
    await moves.first().tap()
    await page.getByText(/Lượt Cam · 1 bước/).waitFor()
    await page.context().setOffline(false)
    await page.getByText(/Mất mạng ·/).waitFor({state:'hidden'})
    await page.locator('.ice-duel').getByText('Chơi lại').tap()
    assert.equal(await page.locator('.ice-board .sunk').count(),0)
    const bounds=await page.locator('.ice-board').boundingBox()
    assert.ok(bounds.x>=0 && bounds.x+bounds.width<=376)
    assert.deepEqual(errors,[])
  } finally {
    await browser?.close()
    server.close()
    server.closeAllConnections()
  }
}
run().catch(err=>{console.error(err);process.exitCode=1})
