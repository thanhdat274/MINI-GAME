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
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    p.setDefaultTimeout(6000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(base)
    await p.locator('.mission-link small').waitFor()
    if(process.env.SCREENSHOT) await p.locator('.home-rewards').screenshot({path:process.env.TEMP+'/choivuiQA5401.jpg'})
    await p.locator('.event-link').click()
    const claim=p.locator('.stamp-btn')
    await claim.waitFor()
    assert.equal(await p.locator('.stamp-row div').count(),7)
    assert.ok(await claim.isEnabled())
    await claim.click()
    await p.getByText('✓ Đã điểm danh hôm nay').waitFor()
    await p.reload()
    await claim.waitFor()
    assert.ok(await claim.isDisabled())
    assert.equal(await p.locator('.stamp-row .earned').count(),1)
    for(const width of [320,390,768,1366]){
      await p.setViewportSize({width,height:844})
      await p.emulateMedia({colorScheme:width===390?'dark':'light'})
      if(process.env.SCREENSHOT) await p.screenshot({fullPage:true,path:process.env.TEMP+'/choivuiQA'+(width+5000)+'.jpg'})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
    }
    // Mô phỏng lúc giải đang diễn ra, kể cả tên dài trên điện thoại.
    await p.route('**/api/hub/events',async route=>{
      const response=await route.fetch()
      const data=await response.json()
      const mine={name:'Người chơi thử nghiệm',mine:1,place:2,score:12,games:6}
      data.current={mine,top:[{name:'A'.repeat(30),place:1,score:15,games:5},mine]}
      await route.fulfill({response,json:data})
    })
    await p.setViewportSize({width:320,height:760})
    await p.getByText('Cập nhật kết quả').click()
    await p.locator('.cup-table .earned').first().waitFor()
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(process.env.SCREENSHOT) await p.locator('.cup').screenshot({path:process.env.TEMP+'/choivuiQA5400.jpg'})
    await p.getByText('Mời bạn chơi →').click()
    await p.locator('.site-code').waitFor()
    assert.deepEqual(errors,[])
    console.log('Events, check-in, reload, friends, four widths passed')
  } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
