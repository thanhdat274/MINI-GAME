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
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(15000)
    const routes=Array.from(require('node:fs').readFileSync('frontend/src/main.jsx','utf8').matchAll(/\['(\/[^']+)',\s*\[/g),m=>m[1])
    await p.goto(base)
    await p.locator('.gameCard a').first().waitFor()
    const catalog=await p.locator('.gameCard a').evaluateAll(links=>links.map(a=>a.getAttribute('href')))
    for(const path of [...catalog,'/ca-ngua-2d','/ca-ngua-3d','/co-vua-2d','/co-vua-3d']){
      if(!routes.includes(path))routes.push(path)
    }
    assert.ok(routes.length>=26)
    const problems=[]
    for(const [i,path] of routes.entries()){
      await p.goto(base+path)
      await p.locator('main').first().waitFor()
      await p.waitForFunction(()=>document.querySelector('main')?.innerText.length>18&&!document.querySelector('main').innerText.startsWith('Đang tải'))
      for(const [width,height] of [[320,680],[740,360],[1366,820]]){
        await p.setViewportSize({width,height})
        await p.emulateMedia({colorScheme:width===740?'dark':'light'})
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        const stats=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,
          clipped:[...document.querySelectorAll('main button')].filter(b=>b.offsetWidth>40&&b.innerText&&b.scrollWidth>b.clientWidth+5&&getComputedStyle(b).overflowX==='hidden').map(b=>b.innerText.slice(0,30))}))
        if(stats.overflow>1)problems.push([path,width,stats])
        if(stats.clipped.length)console.log('review',path,width,stats.clipped)
        if(width===320&&process.env.SCREENSHOT)await p.screenshot({path:process.env.TEMP+'/game8-'+i+'.jpg'})
      }
      console.log(i,path)
    }
    assert.deepEqual(problems,[])
    assert.deepEqual(errors,[])
    console.log('Display checks',routes.length*3)
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
