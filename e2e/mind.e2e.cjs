const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/than-giao-cach-cam'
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
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'mind-'+n+'.png')})

 await click(a,/3 câu/);await click(a,/Bắt đầu chơi/)
 await click(a,/Tạm dừng/);await a.locator('.mc-card button').click()
 await shot(a,'mobile')
 await a.locator('.mc-options button').first().click()
 await click(a,/Câu tiếp/)
 await a.reload()
 await click(a,/Online/);await click(a,/3 câu/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.mc-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.mc-game h2').waitFor()
 await click(a,/Bắt đầu trận/)
 for(let i=0;i<3;i++){
  await a.locator('.mc-options button').nth(i).click()
  if(!i){
   await a.locator('.mc-options [aria-pressed=true]').waitFor()
   await a.reload()
   await a.locator('.mc-options [aria-pressed=true]').waitFor()
   assert.equal(await b.locator('.mc-options [aria-pressed=true]').count(),0)
  }
  await b.locator('.mc-options button').nth(i).click()
  if(i<2)await Promise.all(pages.map(p=>click(p,/Câu tiếp/)))
 }
 for(const p of pages){
  assert.equal(await p.locator('.mc-rate').innerText(),'100%')
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await shot(a,'end')
 await click(a,/Chơi lại/)
 await b.locator('.mc-options').waitFor()
 assert.deepEqual(errors,[])
 console.log('Mind OK')
 }finally{await browser.close();server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
