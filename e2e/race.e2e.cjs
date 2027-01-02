const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/dua-xe-mini-3d'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const [a,b]=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:360,height:740}:{width:1000,height:740},hasTouch:!!i})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await p.goto(url)
  return p
 }))
 const click=(p,s)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first().click()
 const ok=p=>p.locator('.cv-ask .primary').click()
 const go=p=>click(p,'Bắt đầu chơi')
 const field=p=>p.locator('.raceLive canvas')
 const menu=async()=>{await a.getByLabel('Tạm dừng',{exact:true}).click();await click(a,'Đổi chế độ');await ok(a);await a.locator('.game-entry').waitFor()}
 await a.locator('.raceCars').waitFor()
 assert.equal(await a.locator('.raceCars button:disabled').count(),4)
 await click(a,'Nắng hạ')
 await go(a)
 await field(a).waitFor()
 await a.waitForTimeout(1300)
 if(process.env.RACE_SCREEN)await a.locator('.raceLive').screenshot({path:'race-check.png'})
 assert(await field(a).evaluate(el=>!!el.getContext('webgl2')))
 await a.locator('.raceBar strong').filter({hasText:/[1-9]/}).waitFor()
 await a.keyboard.down('ArrowRight');await a.keyboard.down('Space')
 await a.waitForTimeout(450);await a.keyboard.up('ArrowRight');await a.keyboard.up('Space')
 await a.keyboard.press('n')
 await a.locator('.raceBtns button').filter({hasText:/Nitro [123]\d/}).waitFor()
 await menu()
 console.log('WebGL, garage, steering and Nitro OK')
 for(const track of ['Sa mạc đỏ','Đỉnh băng','Miệng núi lửa']){
  await click(a,track);await go(a);await field(a).waitFor()
  await a.waitForTimeout(420);await menu()
 }
 await click(a,'Giải vô địch');await go(a);await field(a).waitFor();await menu()
 console.log('tracks and cup OK')
 await click(a,'Online');await go(a);await click(a,'Tạo phòng')
 await a.locator('.miniRace h2').filter({hasText:'Phòng chờ'}).waitFor()
 let attempts=0
 await b.route('**/api/race/join',route=>++attempts===1?route.abort('failed'):route.continue())
 await b.goto(a.url());await b.locator('.miniRace h2').filter({hasText:'Phòng chờ'}).waitFor()
 assert.ok(attempts>=2)
 await b.unroute('**/api/race/join')
 await click(b,'Nắng hạ');await a.locator('.room-seats li:not(.room-free)').nth(1).getByText(/Nắng hạ/).waitFor()
 await b.goto(url);await b.locator('.miniRace h2').filter({hasText:'Phòng chờ'}).waitFor()
 await click(a,'Xuất phát')
 await field(a).waitFor();await field(b).waitFor()
 await b.context().setOffline(true)
 await b.getByText(/Mất mạng ·/).waitFor()
 await b.waitForTimeout(450)
 const recovered=b.waitForResponse(r=>r.url().endsWith('/api/race/sync')&&r.ok())
 await b.context().setOffline(false)
 await recovered
 assert(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await b.locator('.raceBar strong').filter({hasText:/[1-9]/}).waitFor()
 await b.locator('.raceBtns button').filter({hasText:'Nitro'}).tap()
 await b.locator('.raceBtns button').filter({hasText:'Nitro 20'}).waitFor()
 await click(b,'Rời phòng');await ok(b);await b.locator('.game-entry').waitFor()
 await a.locator('.miniRace h2').filter({hasText:'Hạng'}).waitFor()
 await click(a,'Đua lại cùng phòng');await a.locator('.miniRace h2').filter({hasText:'Phòng chờ'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('touch and multiplayer OK')
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
