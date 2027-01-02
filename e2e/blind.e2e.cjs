const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/bit-mat-chi-duong-3d'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(25000)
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
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'blind-'+n+'.png')})


 await click(a,/Bắt đầu chơi/)
 await a.locator('.bm-guide canvas').waitFor()
 await click(a,/Tạm dừng/);await a.locator('.bm-pause button').click()
 await a.keyboard.press('ArrowUp')
 await a.locator('.bm-stats').filter({hasText:/1 bước/}).waitFor()
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.bm-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.bm-game h2').waitFor()
 await click(a,/Bắt đầu trận/)
 await a.locator('.bm-guide canvas').waitFor()
 await b.locator('.bm-walker canvas').waitFor()
 await a.locator('.bm-pad button').nth(1).tap()
 await b.locator('.bm-pad .primary').waitFor()
 assert.equal(await b.locator('.bm-pad .primary').innerText(),'→')
 await shot(a,'mobile');await shot(b,'desktop')
 await b.reload()
 await b.locator('.bm-pad .primary').click()
 await a.locator('.bm-stats').filter({hasText:/1 bước/}).waitFor()
 for(const p of pages)assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Blind OK')
 }finally{await browser.close();server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
