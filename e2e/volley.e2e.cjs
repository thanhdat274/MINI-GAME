const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/bong-chuyen-bai-bien-3d'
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
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'volley-'+n+'.png')})


 await click(a,/3 đấu 3/);await click(a,/Bắt đầu chơi/)
 await a.locator('.vb3-grab:enabled').waitFor()
 await a.locator('.vb3-grab').tap()
 await a.locator('.vb3-status').filter({hasText:/lượt chạm/}).waitFor()
 await shot(a,'mobile')
 await click(a,/Tạm dừng/);await a.locator('.vb3-end button').click()
 await a.reload()
 await click(a,/Online/);await click(a,/2 đấu 2/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.vb3-game h2').filter({hasText:/Phòng [0-9]{6}/}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.vb3-game h2').filter({hasText:/Phòng [0-9]{6}/}).waitFor()
 await click(a,/Bắt đầu trận/)
 await a.locator('.vb3-grab:enabled').waitFor()
 await a.locator('.vb3-grab').tap()
 await b.locator('.vb3-status').filter({hasText:/lượt chạm/}).waitFor()
 await b.keyboard.press('KeyE')
 await b.keyboard.down('KeyD');await b.waitForTimeout(220);await b.keyboard.up('KeyD')
 await b.keyboard.press('Space')
 await shot(b,'desktop')
 await b.reload();await b.locator('.vb3-status').waitFor()
 for(const p of pages){
  assert.equal(await p.locator('.vb3-team span').count(),4)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
 console.log('Volley OK')
 }finally{await browser.close();server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
