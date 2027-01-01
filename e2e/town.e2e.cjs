const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/thi-tran-hanh-phuc'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 const btn=name=>p.getByRole('button',{name}).first()
 const start=()=>btn(/Bắt đầu chơi/).click()
 await p.goto(root)
 await start()
 await p.locator('.tw-map').waitFor()
 if(process.env.TOWN_SHOT)await p.screenshot({path:'town-mobile.png'})
 await btn(/Nhà dân.*40/).click()
 await btn(/^Đất ô 24$/).tap()
 await btn(/^Nhà dân ô 24$/).waitFor()
 await btn(/Dừng xây/).click()
 assert.match(await p.locator('.business-wallet').innerText(),/140/)
 await p.setViewportSize({width:1250,height:820})
 await p.reload()
 await start()
 await btn(/^Nhà dân ô 24$/).waitFor()
 if(process.env.TOWN_SHOT)await p.screenshot({path:'town-desktop.png'})
 await p.getByRole('radio',{name:/Bạn bè/}).click()
 const code=(await p.locator('.tw-panel b').innerText()).match(/[0-9]{6}/)[0]
 const guest=await browser.newPage()
 await guest.goto(root+'?pho='+code)
 await guest.locator('.tw-map').waitFor()
 assert.equal(await guest.locator('.business-wallet,.tw-grid').count(),0)
 await p.locator('.tw-building[data-p="13"]').click()
 await p.waitForURL('**/nong-trai-vui-ve*')
 await start()
 await p.locator('.business-wallet').waitFor()
 assert.deepEqual(errors,[])
 console.log('Town OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
