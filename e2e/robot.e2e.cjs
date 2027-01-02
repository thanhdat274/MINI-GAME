const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dau-truong-robot-3d'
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
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'robot-'+n+'.png')})

 const ready=async p=>{await p.locator('.rb3-scene canvas').waitFor();await p.locator('.rb3-status').filter({hasText:/Tự ngắm|Đang chắn|Trụ chắn/}).first().waitFor()}
 await click(a,/Thiết giáp/);await click(a,/Pháo nặng/);await click(a,/Bắt đầu chơi/)
 await ready(a)
 await a.waitForTimeout(800)
 await a.locator('.rb3-status').filter({hasText:/Pháo nặng/}).waitFor();await shot(a,'mobile');await a.locator('.rb3-grab').tap()
 await click(a,/Tạm dừng/);await a.locator('.rb3-end button').click()
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.rb3-game h2').filter({hasText:/Phòng [0-9]{6}/}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.rb3-game h2').filter({hasText:/Phòng [0-9]{6}/}).waitFor()
 await click(b,/Súng chùm/);await b.waitForTimeout(650);await click(a,/Bắt đầu trận/)
 await Promise.all(pages.map(ready))
 await b.locator('.rb3-status').filter({hasText:/Súng chùm/}).waitFor();await b.keyboard.down('KeyA');await b.waitForTimeout(1250);await b.keyboard.up('KeyA')
 await b.keyboard.down('KeyW');await b.waitForTimeout(1200);await b.keyboard.up('KeyW')
 await b.keyboard.press('KeyE');await b.keyboard.down('Space');await b.waitForTimeout(1300);await shot(b,'desktop');await b.keyboard.up('Space')
 await b.reload();await b.locator('.rb3-status').waitFor()
 for(const p of pages)assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Robot OK')
 }finally{await browser.close();server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
