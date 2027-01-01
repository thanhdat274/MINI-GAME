const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/dao-vang'
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const touch of [false,true]){
  const p=await browser.newPage({viewport:touch?{width:360,height:740}:{width:1280,height:840},hasTouch:touch})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install()
  await p.goto(url)
  const click=s=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first().click()
  // Dừng đồng hồ để móc còn thẳng đứng khi thả, máy chậm vẫn trúng cục vàng.
  await p.locator('main button, #mode-slot>:last-child').filter({hasText:'Bắt đầu chơi'}).waitFor()
  await p.clock.pauseAt(Date.now()+60000)
  await click('Bắt đầu chơi')
  const svg=p.locator('.mineStage svg[role=button]')
  if(touch)await svg.tap()
  else await p.keyboard.press('Space')
  await p.clock.resume()
  await p.locator('.mineBar strong').filter({hasText:'300 / 750'}).waitFor()
  await p.getByLabel('Tạm dừng',{exact:true}).click()
  await click('Tiếp tục')
  if(touch){
    await p.setViewportSize({width:740,height:360})
    await p.waitForTimeout(300)
    const box=await svg.boundingBox()
    assert.ok(box.y+box.height<=360)
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.reload()
  await p.getByText(/Kỷ lục trên máy · 300/).waitFor()
  await click('Bắt đầu')
  await svg.click()
  await click('Phá ×')
  await p.getByText('Phá ×0',{exact:false}).waitFor()
  assert.deepEqual(errors,[])
  console.log(touch?'touch OK':'keyboard + mouse OK')
 }
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
