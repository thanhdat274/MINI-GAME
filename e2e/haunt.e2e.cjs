const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/truong-hoc-ma-am-3d'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(30000)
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
 await click(a,/Bắt đầu chơi/)



 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'haunt-'+n+'.png')})
 const ready=async p=>{await p.locator('.ha-view canvas').waitFor();await p.locator('.ha-cover').waitFor({state:'hidden'})}
 const pos=p=>p.locator('.ha-map path').getAttribute('transform')
 await ready(a)
 await shot(a,'mobile')
 const start=await pos(a)
 await a.getByRole('button',{name:'Tiến',exact:true}).tap()
 await a.waitForFunction(s=>document.querySelector('.ha-map path')?.getAttribute('transform')!==s,start)
 await click(a,/Tạm dừng/)
 await click(a,/Tiếp tục/)
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.ha-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.ha-game h2').first().waitFor()
 await click(a,/Bắt đầu trận/)
 await Promise.all(pages.map(ready))
 await shot(b,'desktop')
 const before=await pos(b)
 await b.keyboard.press('d')
 await b.waitForFunction(s=>document.querySelector('.ha-map path')?.getAttribute('transform')!==s,before)
 await b.keyboard.press('f')
 await b.getByRole('button',{name:/Bật đèn/}).waitFor()
 await b.reload()
 await ready(b)
 assert.notEqual(await pos(b),before)
 await shot(b,'turn')
 assert.deepEqual(errors,[])
 console.log('Mobile, solo, invitation, controls and rejoin OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
