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
    p.setDefaultTimeout(12000)
    await p.goto(base)
    await p.locator('.skill-limit input').check()
    await p.locator('.lounge-find').click()
    await p.getByText(/Chưa có phòng phù hợp/).waitFor()
    const body={type:'guest',name:'Tester'}
    for(const src of ['stars','link','mines','guess']){
      await p.request.post(base+'/api/results/finish',{data:{...body,src,game:'shop-trial-'+src,res:1}})
    }
    await p.goto(base+'/cua-hang')
    const leaf=p.locator('.product').first()
    await leaf.getByRole('button',{name:/Mua/}).click()
    for(const width of [320,390,768,1366]){
      await p.setViewportSize({width,height:844})
      await p.emulateMedia({colorScheme:width===390?'dark':'light'})
      if(process.env.SCREENSHOT) await p.screenshot({fullPage:true,path:process.env.TEMP+'/choivuiQA'+(width+7000)+'.jpg'})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
    }
    await leaf.getByText('Xác nhận').click()
    await leaf.getByText(/Đang dùng/).waitFor()
    await p.goto(base+'/ho-so')
    await p.locator('.pf-name .profile-charm').waitFor()
    await p.goto(base+'/ban-be')
    await p.locator('.friend-toggle input').uncheck()
    await p.reload()
    assert.equal(await p.locator('.friend-toggle input').isChecked(),false)
    await p.locator('.friend-toggle input').check()
    const other=await browser.newPage()
    other.setDefaultTimeout(12000)
    await other.goto(base)
    await other.locator('.mission-link small').waitFor()
    const hub=async(page,action,name,friend)=>(await page.request.post(base+'/api/hub/'+action,{data:{type:'guest',name,friend}})).json()
    const me=await hub(p,'friends','Tester')
    const guest=await hub(other,'friends','Guest')
    await hub(p,'add','Tester',guest.code)
    await hub(other,'accept','Guest',me.code)
    await p.goto(base)
    await p.getByText(/vừa online/).first().waitFor()
    await p.locator('.site-news button').filter({hasText:'Đóng'}).click()
    const uno=async page=>page.locator('.lounge-games button').filter({hasText:'UNO'}).click()
    await uno(other)
    await other.locator('.lounge-find').click()
    await other.locator('.ps-people span').first().waitFor()
    await uno(p)
    await p.locator('.skill-limit input').check()
    await p.locator('.lounge-find').click()
    await other.locator('.ps-people span').nth(1).waitFor()
    await p.locator('.ps-people span').nth(1).waitFor()
    assert.deepEqual(errors,[])
    console.log('Strict search, shop, equip, alerts toggle and widths passed')
  } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
