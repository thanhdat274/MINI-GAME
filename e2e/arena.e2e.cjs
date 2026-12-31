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
    await p.goto(base+'/dau-truong')
    await p.getByPlaceholder('Tên bang').fill('Mây xanh')
    await p.getByText('Lập bang',{exact:true}).click()
    await p.getByText(/Mã bang ·/).waitFor()
    await p.getByText('Tạo giải',{exact:true}).click()
    const code=(await p.getByText(/Mã giải ·/).innerText()).match(/[0-9]{8}/)[0]
    const rival=await browser.newPage()
    const api=async(action,body={})=>{
      const res=await rival.request.post(base+'/api/arena/'+action,{data:{type:'guest',name:'Tester',code,...body}})
      assert.equal(res.status(),200,await res.text())
    }
    await api('join')
    await p.getByText('Bắt đầu giải').click()
    await p.locator('.duel-board').waitFor()
    await p.getByText('👏',{exact:true}).click()
    await p.locator('.arena-log p').waitFor()
    for(const width of [320,390,768,1366]){
      await p.setViewportSize({width,height:844})
      await p.emulateMedia({colorScheme:width===390?'dark':'light'})
      if(process.env.SCREENSHOT)await p.screenshot({fullPage:true,path:process.env.TEMP+'/choivuiQA'+(width+9000)+'.jpg'})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
    }
    const watch=await browser.newPage()
    watch.setDefaultTimeout(15000)
    await watch.goto(base+'/dau-truong')
    await watch.getByPlaceholder('Mã giải 8 số').fill(code)
    await watch.getByText('Vào xem',{exact:true}).click()
    await watch.locator('.duel-board').waitFor()
    assert.equal(await watch.locator('.duel-board button:enabled').count(),0)
    for(let i=0;i<5;i++){
      await p.locator('.duel-board button').nth(i).click()
      await p.locator('.duel-board button[data-mark=X]').nth(i).waitFor()
      if(i<4)await api('move',{index:15+i,ply:i*2+1,table:0})
    }
    await watch.getByText('Xem lại',{exact:true}).click()
    await watch.getByText('Dừng',{exact:true}).click()
    await watch.locator('input[type=range]').press('Home')
    assert.equal(await watch.locator('.duel-board [data-mark=X]').count(),0)
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await p.goto(base+'/2048?nhanh')
    await p.locator('.star-board').waitFor()
    await p.context().setOffline(true)
    await p.reload()
    await p.locator('.star-board').waitFor()
    await p.context().setOffline(false)
    assert.deepEqual(errors,[])
    console.log('Guild, tournament, reaction, spectator, replay and offline 2048 passed')
  } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
