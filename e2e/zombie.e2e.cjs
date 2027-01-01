const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+server.address().port+'/sinh-ton-zombie'
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const [a,b]=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1280,height:800}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url)
  return p
 }))
 const click=(p,s)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first().click()
 const ok=p=>p.locator('.cv-ask .primary').click()
 const go=p=>click(p,'Bắt đầu chơi')
 const field=p=>p.locator('.zLive canvas')
 const choice=async p=>{
  const cards=p.locator('.zUpgrade button')
  await cards.first().waitFor({timeout:23000})
  assert.equal(await cards.count(),3)
  await cards.nth(1).click()
 }
 await click(a,'Tia xuyên');await click(a,'Laser đỏ')
 await go(a)
 const client=await a.context().newCDPSession(a)
 const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 const box=await field(a).boundingBox()
 await touch('touchStart',100,box.y+160);await touch('touchMove',175,box.y+160)
 await a.waitForTimeout(350);await touch('touchEnd')
 assert(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await choice(a)
 await a.getByLabel('Tạm dừng',{exact:true}).click()
 await click(a,'Tiếp tục')
 await a.setViewportSize({width:740,height:360})
 await a.waitForTimeout(300)
 const landscape=await field(a).boundingBox()
 assert.ok(landscape.y+landscape.height<=360)
 await a.getByLabel('Tạm dừng',{exact:true}).click()
 await click(a,'Đổi chế độ');await ok(a)
 await a.setViewportSize({width:360,height:740})
 console.log('touch, armory, level up OK')
 await click(a,'Online');await go(a);await click(a,'Tạo phòng')
 await a.locator('.zGame h2').filter({hasText:'Phòng chờ'}).waitFor()
 await b.goto(a.url())
 await b.locator('.zGame h2').filter({hasText:'Phòng chờ'}).waitFor()
 await a.locator('main button:enabled').filter({hasText:'Bắt đầu · 2/4'}).waitFor()
 await click(a,'Bắt đầu')
 await field(a).waitFor();await field(b).waitFor()
 await b.keyboard.down('ArrowRight');await b.waitForTimeout(300);await b.keyboard.up('ArrowRight')
 await Promise.all([choice(a),choice(b)])
 await a.locator('.zUpgrade').waitFor({state:'detached'})
 await b.locator('.zUpgrade').waitFor({state:'detached'})
 await click(b,'Rời phòng');await ok(b)
 await b.locator('.game-entry').waitFor()
 assert.deepEqual(errors,[])
 console.log('multiplayer shared XP + selection OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
