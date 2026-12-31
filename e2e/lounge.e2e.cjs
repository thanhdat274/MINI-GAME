const {chromium} = require('playwright')
const assert = require('node:assert/strict')
process.env.DB_PATH = ':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL

;(async () => {
  const {server} = await import('../serve.mjs')
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  const base = 'http://127.0.0.1:'+server.address().port
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  try {
    const errors = []
    const a = await browser.newPage({viewport:{width:390,height:844}})
    const b = await browser.newPage()
    for (const p of [a,b]) {
      p.setDefaultTimeout(7000)
      p.on('pageerror',e=>errors.push(e.message))
    }
    for (const [name,selector] of [['UNO','.ps-people span'],['Đoán từ','.gs-player']]) {
      await a.goto(base)
      await a.locator('.lounge-games button').filter({hasText:name}).click()
      await a.locator('.lounge-find').click()
      await a.locator(selector).first().waitFor()
      const code = name==='UNO' ? await a.getByLabel('Mã mời bạn').inputValue()
        : (await a.getByText(/Mã phòng ·/).innerText()).match(/\d{8}/)[0]
      await b.goto(base)
      await b.locator('#lounge-code').fill(name==='UNO'?base+'/UNO?phong='+code+'&from=friend':code)
      await b.locator('.lounge-code button').click()
      await b.locator(selector).nth(1).waitFor()
      await a.locator(selector).nth(1).waitFor()
      console.log(name,'joined from home')
    }
    await a.goto(base)
    await a.locator('.lounge-games button').filter({hasText:'Rắn săn mồi'}).click()
    await a.locator('.lounge-find').click()
    await a.locator('.snake-arena-shell').waitFor()
    await a.goto(base+'/do-min')
    await a.getByText(/Bắt đầu chơi/).click()
    await a.context().setOffline(true)
    const failed=a.waitForEvent('requestfailed',r=>r.url().endsWith('/results/finish'))
    const hidden = a.locator('.xpGrid button:not(.opened)')
    for(let i=0;i<81 && !await a.locator('.xpGrid .hit').count() && await hidden.count();i++)
      await hidden.first().click()
    await failed
    const saved = a.waitForResponse(r=>r.url().endsWith('/results/finish'))
    await a.context().setOffline(false)
    assert.equal((await saved).status(),200)
    const profile = await a.request.post(base+'/api/profile/view',{data:{name:'Khách'}})
    const {games,xp} = await profile.json()
    assert.equal(games.find(g=>g.game==='mines').games,1)
    assert.ok(xp===10 || xp===30)
    assert.deepEqual(errors,[])
    console.log('Mines result and XP synced')
  } finally { await browser.close(); server.close() }
})().catch(e=>{console.error(e);process.exit(1)})
