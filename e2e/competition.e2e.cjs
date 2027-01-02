const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const root='http://127.0.0.1:'+server.address().port+'/'
 const errors=[]
 const click=(p,name)=>p.getByRole('button',{name}).first().click()
 try{
  const [a,b]=await Promise.all([360,1180].map(async width=>{
   const p=await browser.newPage({viewport:{width,height:740},serviceWorkers:'block'})
   p.setDefaultTimeout(9000)
   p.on('pageerror',e=>errors.push(e.message))
   return p
  }))
  for(const path of ['meo-no','mat-danh','bau-cua-tom-ca','rung-chuong-vang']){
   await a.goto(root+path)
   const dice=path==='bau-cua-tom-ca'
   if(dice){
    await click(a,/Online.*2–6/)
    await click(a,/Bắt đầu chơi/)
   }else await click(a,/Chơi online/)
   const board=dice?'.bc-online':'.matchPanel'
   await click(a,/Tạo phòng riêng/)
   const code=(await a.locator('.room-page h2').innerText()).match(/\d{6}/)[0]
   await b.goto(root+path+'?phong='+code)
   await click(a,/Bắt đầu ván/)
   for(const p of [a,b])await p.locator(board).waitFor()
   await b.reload()
   await b.locator(board).waitFor()
   if(dice){
    for(const p of [a,b]){
     await p.locator('.bc-board button').first().click()
     await p.locator('.bc-btn-main').click()
    }
    for(const p of [a,b])await p.locator('.bc-banner').filter({hasText:/—/}).waitFor()
   }else if(path==='rung-chuong-vang'){
    for(const p of [a,b])await p.locator('.matchChoices button').first().click()
    await a.locator('.matchChoices .correct').waitFor()
   }else if(path==='meo-no'){
    await click(a,/Rút bài/)
    const defuse=a.getByRole('button',{name:'Dưới cùng'})
    const next=b.getByText(/Lượt của bạn/)
    await Promise.any([defuse.waitFor(),next.waitFor()])
    if(await defuse.isVisible())await defuse.click()
    await next.waitFor()
   }else{
    const active=await Promise.any([a,b].map(async p=>{
     await p.locator('.matchWords button:enabled').first().waitFor()
     return p
    }))
    await active.locator('.matchWords button:enabled').first().click()
   }
   console.log(path,'ok')
  }
  await a.goto(root+'dai-hoi-tro-choi')
  await click(a,/^8$/)
  await click(a,/10 vòng/)
  assert.equal(await a.locator('.cupNames input').count(),8)
  await a.setViewportSize({width:740,height:360})
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await a.setViewportSize({width:360,height:740})
  await click(a,/^2$/)
  await click(a,/10 vòng/)
  await a.clock.install()
  await a.getByLabel('Người 1',{exact:true}).fill('Linh')
  await click(a,/Khai mạc/)
  for(let round=0;round<10;round++){
   if(round)await click(a,/Vòng tiếp theo/)
   for(let turn=0;turn<2;turn++){
    await click(a,/Sẵn sàng/)
    await a.locator('.festClock').waitFor()
    await a.clock.fastForward(5000)
    await a.locator('.festChallenge').waitFor()
    if(!turn){
     const lit=a.locator('.festButtons button.lit')
     if(await lit.count())await lit.click()
     await click(a,/Tạm dừng/)
     await a.clock.fastForward(20000)
     await click(a,/Tiếp tục/)
    }
    await a.clock.fastForward(15000)
   }
  }
  await a.getByText(/Chung cuộc/).first().waitFor()
  await a.getByText(/Đã mở sân/).waitFor()
  await click(a,/Đổi chế độ/)
  await click(a,/Sân hoàng hôn/)
  await click(a,/Khai mạc/)
  await a.locator('.cupGame.sunset').waitFor()
  assert.deepEqual(errors,[])
  console.log('Cup OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
