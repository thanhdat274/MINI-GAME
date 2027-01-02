const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/tau-ngam-gap-nan-3d'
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
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'submarine-'+n+'.png')})


 await click(a,/Bắt đầu chơi/)
 await a.locator('.us3-grid button').last().tap()
 await a.getByText(/Đang ở Tăng tốc/).waitFor()
 await shot(a,'mobile')
 await click(a,/Tạm dừng/);await a.locator('.us3-end button').click()
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.us3-game h2').filter({hasText:/Phòng [0-9]{6}/}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.us3-game h2').filter({hasText:/Phòng [0-9]{6}/}).waitFor()
 await click(a,/Bắt đầu trận/)
 await b.locator('.us3-grid').waitFor()
 await b.keyboard.press('7')
 await a.locator('.us3-grid button').nth(6).filter({hasText:/người/}).waitFor()
 await a.locator('.us3-grid button').nth(2).tap()
 await b.locator('.us3-alert b').filter({hasText:/Hãy/}).waitFor()
 const up=(await b.locator('.us3-alert b').innerText()).includes('nổi')
 await b.keyboard.press(up?'ArrowUp':'ArrowDown')
 await a.locator('.us3-alert [aria-pressed=true]').waitFor()
 await shot(b,'desktop')
 await b.reload()
 await b.getByText(/Đang ở Bánh lái/).waitFor()
 await a.getByText(/Đã tránh vật cản/).waitFor()
 for(const p of pages)assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 console.log('Submarine OK')
 }finally{await browser.close();server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
