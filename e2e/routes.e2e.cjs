const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
;(async()=>{
  const {server}=await import('../serve.mjs')
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const base='http://127.0.0.1:'+server.address().port
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
  try{
    const p=await browser.newPage({viewport:{width:980,height:720}})
    p.setDefaultTimeout(6000)
    const errors=[]
    p.on('pageerror',e=>errors.push([p.url(),e.message]))
    await p.goto(base)
    await p.locator('.gameCard a').first().waitFor()
    const games=await p.locator('.gameCard a').evaluateAll(a=>a.map(el=>el.getAttribute('href')))
    for(const [,path] of require('node:fs').readFileSync('frontend/src/main.jsx','utf8').matchAll(/\['(\/[^']+)',\s*\[/g)) if(!games.includes(path)) games.push(path); assert.ok(games.length>=21)
    for(const path of [...games,'/ho-so','/ban-be','/huong-dan','/bang-xep-hang','/thu-thach','/dem-hoi','/huong-dan/co-caro','/the-loai/co','/thu-thach/rebus']){
      assert.ok(!path.includes('#'))
      const res=await p.goto(base+path,{waitUntil:'domcontentloaded'})
      assert.equal(res.status(),200,path)
      await p.locator('#logo').waitFor({state:'attached'})
      if(games.includes(path)) assert.ok(!(await p.title()).includes('Kho game'),path)
      assert.equal(await p.locator('a[href^="#/"]').count(),0)
    }
    await p.reload()
    await p.locator('#logo').click()
    await p.locator('.gameCard a[href="/co-caro"]').click()
    await p.waitForURL(base+'/co-caro')
    await p.goBack()
    await p.waitForURL(base+'/')
    await p.goForward()
    await p.waitForURL(base+'/co-caro')
    await p.goto(base+'/#/huong-dan/co-caro')
    await p.waitForURL(base+'/huong-dan/co-caro')
    await p.locator('.guide-head').waitFor()
    assert.deepEqual(errors,[])
    console.log(games.length,'games + 9 pages + history and legacy passed')
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})


