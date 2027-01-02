const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/tam-sao-that-ban'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(12000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  if(!i)await p.addInitScript(()=>localStorage.setItem('color-scheme','dark'))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 await a.locator('.how-open').first().click()
 await a.locator('dialog[open]').first().waitFor()
 await a.keyboard.press('Escape')
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'relay-'+n+'.png')})
 const draw=async p=>{
  const r=await p.locator('.rl-draw svg.gs-sketch').boundingBox()
  await p.mouse.move(r.x+55,r.y+65);await p.mouse.down()
  await p.mouse.move(r.x+160,r.y+170,{steps:12});await p.mouse.up()
 }
 const start=async p=>{await click(p,/3 lượt/);await click(p,/Bắt đầu chơi/)}
 await start(a)
 await click(a,/Tạm dừng/);await a.locator('.rl-wait button').click()
 await a.locator('.rl-idea button').first().click()
 await click(a,/Truyền câu/);await draw(a)
 await shot(a,'mobile')
 await click(a,/Gửi tranh/);await a.locator('.rl-guess svg path').first().waitFor()
 await a.reload()
 await click(a,/Online/);await start(a);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.rl-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.rl-game h2').waitFor()
 await click(a,/Bắt đầu trận/)
 for(const p of pages){
  await p.getByLabel('Câu mở đầu').fill(p===a?'Mèo đội mũ':'Chó ăn kem')
  await click(p,/Truyền câu/)
 }
 assert.equal(await b.locator('.rl-caption b').innerText(),'Mèo đội mũ')
 for(const p of pages)await draw(p)
 await b.waitForTimeout(2000);await b.reload()
 await b.locator('.rl-draw svg path').first().waitFor()
 for(const p of pages)await click(p,/Gửi tranh/)
 for(const p of pages){
  await p.getByLabel('Câu đoán').fill('Mèo đi học')
  await click(p,/Gửi câu đoán/)
 }
 for(const p of pages){
  await click(p,/Trang 2/)
  await click(p,/Phát lại/)
  await click(p,/♡ Bình chọn/)
 }
 await a.getByRole('button',{name:'Chơi lại'}).waitFor()
 await shot(a,'end')
 await click(a,/Chơi lại/);await b.locator('.rl-start').waitFor()
 for(const p of pages)assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Relay OK')
 }finally{await browser.close();server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
