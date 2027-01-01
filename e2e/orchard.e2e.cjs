const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/tha-trai-cay'
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const touch of [false,true]){
  const p=await browser.newPage({viewport:touch?{width:360,height:740}:{width:1280,height:840},hasTouch:touch})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url)
  const click=s=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first().click()
  await click('Bắt đầu')
  const field=p.getByLabel('Hộp thả trái cây')
  await field.scrollIntoViewIfNeeded()
  const {x,y,width,height}=await field.boundingBox()
  console.log({x,y,width,height})
  assert.ok(Math.abs(width/height-360/510)<.01)
  for(let i=0;i<2;i++){
    if(touch)await p.touchscreen.tap(x+width*.28,y+height*.6)
    else if(!i)await p.mouse.click(x+width*.5,y+height*.6)
    else await p.keyboard.press('Space')
    await p.waitForTimeout(750)
  }
  const score=p.locator('.orchardBar b').first()
  // Quả đến ngẫu nhiên nên thả tiếp cho tới khi có cặp ghép được.
  for(let i=0;i<25&&!/[1-9]/.test(await score.innerText());i++){await p.keyboard.press('Space');await p.waitForTimeout(750)}
  await score.filter({hasText:/[1-9]/}).waitFor()
  const points=await score.innerText()
  await p.getByLabel('Tạm dừng',{exact:true}).click()
  await click('Tiếp tục')
  await p.reload()
  await click('Bắt đầu chơi')
  assert.equal(await score.innerText(),points)
  if(touch){
    await p.setViewportSize({width:740,height:360})
    await p.waitForTimeout(300)
    const box=await field.boundingBox()
    assert.ok(box.y+box.height<=360)
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log(touch?'touch OK':'mouse + keyboard OK')
 }
 // Đấu online: mở link mời, hai bên thả quả, tải lại trang vẫn vào phòng, rời trận thì thua
 const [a,b]=await Promise.all([{width:375,height:740},{width:1280,height:840}].map(async viewport=>{
  const p=await browser.newPage({viewport});p.setDefaultTimeout(8000);p.on('pageerror',e=>{throw e});await p.goto(url);return p
 }))
 const click=(p,s)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first().click()
 await click(a,'Online');await click(a,'Bắt đầu chơi');await click(a,'Tạo phòng')
 await a.locator('h2').filter({hasText:'Phòng chờ'}).waitFor()
 if(process.env.SHOTS)await a.screenshot({path:process.env.SHOTS+'/orchard-wait.png'})
 await b.goto(a.url())
 const field=p=>p.getByLabel('Hộp thả trái cây')
 await field(a).waitFor();await field(b).waitFor()
 await a.waitForTimeout(3600)
 for(let i=0;i<8;i++){
  for(const p of [a,b]){const r=await field(p).boundingBox();await p.mouse.click(r.x+r.width*(.2+.3*(i%3)),r.y+r.height*.5)}
  await a.waitForTimeout(650)
 }
 await a.waitForTimeout(1500)
 const count=p=>p.locator('.orchardRival:visible circle,.orchardRivalBig:visible circle').count()
 assert.ok(await count(a)>0&&await count(b)>0)
 assert(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 if(process.env.SHOTS){await a.screenshot({path:process.env.SHOTS+'/orchard-duel.png'});await b.screenshot({path:process.env.SHOTS+'/orchard-duel-pc.png'})}
 const mine=p=>p.locator('.orchardBar b').first().innerText()
 const before=await mine(a)
 await a.reload();await field(a).waitFor()
 assert.equal(await mine(a),before)
 await click(b,'Rời phòng');await b.locator('.cv-ask .primary').click()
 await a.getByText('Bạn thắng').waitFor()
 await click(a,'Đấu lại cùng phòng');await a.locator('h2').filter({hasText:'Phòng chờ'}).waitFor()
 console.log('online OK')
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
