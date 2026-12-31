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
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:640,height:320},reducedMotion:'reduce'})
 p.on('pageerror',e=>console.error(e.message))
 p.setDefaultTimeout(4500)
 let n=2, mode='regular'
 await p.route('**/api/prism/**',route=>{
   const hand=Array.from({length:mode==='long'?24:mode==='call'?1:8},(_,i)=>['0+2','w+4','w★','3⊘','0↶','15','27','38'][i%8])
   const players=Array.from({length:n},(_,i)=>({name:i===n-1?'Nguyễn Minh Hoàng An':'Người chơi '+(i+1),count:i?10+i:hand.length}))
   const json={rooms:[],code:'123456',token:'mock',rules:{limit:20},canDraw:mode==='long',canShout:mode==='call',mustShout:false,catchSeats:[],color:'0',drawnIndex:-1,match:'m',phase:'play',me:0,players,hand,playable:hand.map((_,i)=>i%2===0),turn:mode==='long'?0:n-1,dir:1,until:20000,now:0,last:'Người chơi vừa đánh +4',top:'w+4',debt:12,callBy:mode==='call'?5000:null}
   return route.fulfill({json})
 })
 await p.goto('http://127.0.0.1:'+server.address().port+'/UNO')
   await p.getByText(/Chơi online/).first().tap()
   await p.getByText(/Vào sảnh online/).first().tap()
 await p.getByText('Tạo phòng riêng',{exact:true}).tap()
 const check=async()=>{
   await p.waitForTimeout(200)
   const a=await p.evaluate(()=>{
     const all=s=>Array.from(document.querySelectorAll(s))
     return all('.ps-people b,.ps-people small,.ps-turn b,.ps-table button,.ps-hand button,.ps-call').filter(el=>{
       const b=el.getBoundingClientRect()
       return b.y<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth||b.width<8||el.matches('.ps-hand button')&&(b.width<42||b.height<60)||el.scrollHeight>el.clientHeight+2&&el.tagName==='BUTTON'
     }).map(e=>e.outerHTML.slice(0,55))
   })
   assert.deepEqual(a,[],JSON.stringify([n,p.viewportSize(),a]))
   assert.equal(await p.locator('.ps-people .active small').textContent(),'▶'+(mode==='long'?1:n))
   assert.equal(await p.locator('.ps-people b').last().textContent(),String(n+9))
 }
 for(;n<=20;n++){
   await p.locator('.ps-people span').nth(n-1).waitFor()
   for(const [width,height] of [[568,320],[640,360],[812,375],[932,430]]){
     await p.setViewportSize({width,height})
     if(process.env.SCREENSHOT && n===20&&width===568) await p.screenshot({path:'prism-check.png'})
     await check()
   }
 }
 n=20
 await p.setViewportSize({width:568,height:320})
 mode='call'
 await p.locator('.ps-call').waitFor()
 await check()
 mode='long'
 await p.locator('.ps-hand button').nth(23).waitFor()
 assert.equal(await p.locator('.ps-people .active em').textContent(),'Bạn');await p.locator('.ps-hand button').last().scrollIntoViewIfNeeded()
 assert.ok(await p.locator('.ps-hand').evaluate(e=>e.scrollLeft>0))
 console.log('76 layouts + shout + long hand passed')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})




