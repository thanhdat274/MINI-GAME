const assert = require('node:assert/strict')
const pick=require('./pick.cjs')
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
    for(const src of ['stars','mines','link','guess']){
      const response=await p.request.post(base+'/api/results/finish',{data:{type:'guest',name:'Tester',src,game:'badge-fixture-'+src,res:1}})
      assert.ok(response.ok(),await response.text())
    }
    for(const i of [2,3]){
      const response=await p.request.post(base+'/api/results/finish',{data:{type:'guest',name:'Tester',src:'stars',game:'another-game-'+i,res:1}})
      assert.ok(response.ok(),await response.text())
    }
    await p.reload()
    await p.locator('.next-reward').waitFor()
    await p.locator('.mission-link').click()
    await p.locator('.reward-wallet').waitFor()
    const stars=await p.locator('.reward-wallet strong').innerText()
    assert.equal(await p.locator('.quest-list li').count(),6)
    assert.equal(await p.locator('.return-quest progress').getAttribute('value'),'1')
    await pick(p,'[aria-label="Huy hiệu theo trò"]',/2048/)
    assert.equal(await p.locator('.pf-badges li').count(),3)
    assert.equal(await p.locator('.pf-badges li.done').count(),1)
    assert.equal(await p.locator('.badge-scope a').getAttribute('href'),'/2048')
    await pick(p,'[aria-label="Huy hiệu theo trò"]',0)
    for(const width of [320,390,768,1366]){
      await p.setViewportSize({width,height:844})
      await p.locator('.reward-wallet').scrollIntoViewIfNeeded()
      if(process.env.SCREENSHOT) await p.screenshot({path:process.env.TEMP+'/choivuiQA'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
    }
    await p.setViewportSize({width:360,height:800})
    await p.emulateMedia({colorScheme:'dark'})
    await p.getByRole('button',{name:/^Xem huy hiệu/}).click()
    await p.getByRole('button',{name:/^Xem thêm · còn/}).click()
    assert.ok(await p.locator('.pf-badges li').count()>6)
    if(process.env.SCREENSHOT) await p.screenshot({path:process.env.TEMP+'/choivuiQA401.jpg'})
    await p.locator('.reward-filter button').nth(1).click()
    await p.locator('.badge-pin').first().click()
    await p.locator('.featured-badge').waitFor()
    await p.reload()
    await p.locator('.featured-badge').waitFor()
    assert.equal(await p.locator('.reward-wallet strong').innerText(),stars)
    await p.locator('.badge-pin[aria-pressed=true]').click()
    await p.locator('.featured-badge').waitFor({state:'hidden'})
    await p.locator('.reward-filter button').last().click()
    assert.equal(await p.locator('.badge-pin').count(),0)
    await p.getByRole('button',{name:'Games',exact:true}).click()
    await p.getByRole('button',{name:'2048',exact:true}).click()
    await p.locator('.pf-form b').nth(2).waitFor()
    assert.equal(await p.locator('.pf-replay a').getAttribute('href'),'/2048')
    assert.deepEqual(errors,[])
    console.log('Rewards, filters, pin, reload and four widths passed')
  } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
