const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dai-chien-bong-ne-3d'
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
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'dodge-'+n+'.png')})



 await click(a,/6 đấu 6/);await click(a,/Bắt đầu chơi/)
 await a.locator('.dg3-grab:enabled').waitFor()
 await a.locator('.dg3-grab').tap()
 await a.locator('.dg3-grab:disabled').waitFor()
 await shot(a,'mobile')
 await click(a,/Tạm dừng/);await a.locator('.dg3-end button').click()
 await a.reload()
 await click(a,/Online/);await click(a,/1 đấu 1/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.dg3-game h2').filter({hasText:/Phòng [0-9]{6}/}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.dg3-game h2').filter({hasText:/Phòng [0-9]{6}/}).waitFor()
 await click(a,/Bắt đầu trận/)
 await a.locator('.dg3-grab:enabled').waitFor()
 await a.locator('.dg3-grab').tap()
 await b.locator('.dg-score').filter({hasText:'1 : 0'}).waitFor()
 await b.reload()
 await b.locator('.dg3-grab:enabled').waitFor()
 await b.keyboard.press('KeyE')
 await b.locator('.dg3-buttons button').first().filter({hasText:/s/}).waitFor()
 await shot(b,'desktop')
 await a.locator('.dg3-grab:enabled').waitFor()
 await a.keyboard.press('Space')
 await a.locator('.dg3-end').waitFor()
 await click(a,/Chơi lại/)
 await b.locator('.dg-score').filter({hasText:'0 : 0'}).waitFor()
 for(const p of pages)assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Dodge OK')
 }finally{await browser.close();server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
