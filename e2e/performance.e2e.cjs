const assert = require('node:assert/strict')
const {chromium} = require('playwright')
process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run() {
  const {server} = await import('../serve.mjs')
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    const page = await browser.newPage({serviceWorkers:'block'})
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    let requests = 0
    page.on('request',r=>{if(r.url().includes('/dictionary-')) requests++})
    await page.goto('http://127.0.0.1:'+server.address().port+'/noi-tu-viet')
    const english = page.getByRole('button',{name:/English/}).first()
    await english.waitFor()
    await page.waitForLoadState('networkidle')
    assert.equal(requests,0)
    const session=await page.context().newCDPSession(page)
    await session.send('Performance.enable')
    async function stats() {
      await session.send('HeapProfiler.collectGarbage')
      const {metrics}=await session.send('Performance.getMetrics')
      return Object.fromEntries(metrics.filter(m=>['JSHeapUsedSize','TaskDuration'].includes(m.name)).map(m=>[m.name,m.value]))
    }
    console.log('VI',await stats())
    await english.click()
    await page.getByRole('button',{name:/Tiếng Việt/}).first().click()
    await english.click()
    assert.equal(requests,0)
    // Vào ván chỉ tải chữ đầu và chữ cuối của từ mở màn.
    await page.getByRole('button',{name:/Bắt đầu chơi/}).click()
    await page.getByLabel('Từ tiếng Anh').and(page.locator(':enabled')).waitFor()
    await page.getByText(/Đang tải từ điển/).waitFor({state:'hidden'})
    assert.ok(requests>=1 && requests<=2,String(requests))
    console.log('EN',await stats())
    assert.deepEqual(errors,[])
  } finally {await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

