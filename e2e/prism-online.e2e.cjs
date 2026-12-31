const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
;(async()=>{
 const {server}=await import('../serve.mjs')
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
 const pages=await Promise.all([[812,375],[640,360]].map(async ([width,height])=>{
   const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width,height}})
   p.setDefaultTimeout(6500)
   p.on('pageerror',e=>console.error(e.message))
   await p.goto('http://127.0.0.1:'+server.address().port+'/UNO')
   await p.getByText(/Chơi online/).first().tap()
   await p.getByText(/Vào sảnh online/).first().tap()
   return p
 }))
 const [a,b]=pages
 await a.getByText('Tạo phòng riêng',{exact:true}).tap()
 const code=await a.getByLabel('Mã mời bạn').inputValue()
 assert.match(code,/^\d{6}$/)
 await b.getByLabel('Mã phòng',{exact:true}).fill(code)
 await b.getByText('Vào phòng',{exact:true}).tap()
 await b.locator('.ps-wait').waitFor()
 assert.equal(await b.getByLabel('Mã mời bạn').inputValue(),code)
 await a.locator('.ps-people span').nth(1).waitFor()
 await a.getByText('Bắt đầu',{exact:true}).tap()
 for(const p of pages) await p.locator('.ps-draw').waitFor()
 console.log('Private room joined and started')
 // Cố định hai lá kế tiếp trên DB thử nghiệm. Lá đầu đánh được, lá sau không hợp lệ.
 const {db}=require('../backend/server')
 const state=JSON.parse(db.prepare('SELECT state FROM prism_rooms WHERE code=?').get(code).state)
 Object.assign(state,{top:'05',color:'0',turn:0,dir:1,debt:0,version:state.version+1})
 state.deck.push('13','08')
 db.prepare('UPDATE prism_rooms SET state=? WHERE code=?').run(JSON.stringify(state),code)
 await a.waitForResponse(r=>r.url().endsWith('/prism/state'))
 await a.locator('.ps-draw:enabled').waitFor()
 const first=0
 for(let i=0;i<2;i++){
   const player=(first+i)%2
   const p=pages[player],other=pages[1-player]
   const count=await p.locator('.ps-hand button').count()
   assert.ok(count>0)
   await p.locator('.ps-draw:enabled').tap()
   if(i===0){
     const keep=p.locator('.ps-draw:enabled').filter({hasText:'Giữ lá'})
     await keep.waitFor()
     assert.equal(await p.locator('.ps-hand button:enabled').count(),1)
     assert.equal(await p.locator('.ps-hand button').last().isEnabled(),true)
     await keep.tap()
   }
   await other.locator('.ps-draw:enabled').waitFor()
   assert.equal(await other.locator('.ps-people b').nth(player).textContent(),String(count+1))
   console.log('Seat',player+1,'draw synced',count+1)
 }
 await b.reload()
 await b.locator('.ps-draw').waitFor()
 assert.equal(await b.locator('.ps-people span').count(),2)
 assert.equal(await b.locator('.ps-draw').isEnabled(),first===1)
 console.log('Reconnect passed')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
