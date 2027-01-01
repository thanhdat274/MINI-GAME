const assert=require('node:assert/strict')
const {chromium}=require('playwright')

process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dai-chien-son-mau-3d'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(7000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.emulateMedia({colorScheme:i?'light':'dark'})
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 await click(a,/Bắt đầu chơi/)
 const el=a.locator('.ink-board')
 await el.waitFor()
 const rect=await el.boundingBox()
 console.log('Mobile',rect,await el.getAttribute('width'))
 assert.ok(rect.width>250)
 await a.touchscreen.tap(rect.x+rect.width*.6,rect.y+rect.height*.65)
 await a.waitForFunction(()=>document.querySelector('.ink-scores')?.innerText.match(/★ [1-9]|★ 0\.[1-9]/))
 await a.evaluate(()=>{const base=Date.now();Date.now=()=>base+181000})
 await a.locator('.ink-end').waitFor()
 await click(a,/Chơi lại/)
 await el.waitFor()
 await a.reload()
 await click(a,/Online/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.ink-row b').first().innerText()).match(/\d{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Bắt đầu trận/)
 await Promise.all(pages.map(p=>p.locator('.ink-board').waitFor()))
 await b.reload()
 const board=b.locator('.ink-board')
 await board.waitFor()
 console.log('Desktop',await board.boundingBox(),await board.getAttribute('width'))
 await b.keyboard.down('Space')
 await b.waitForTimeout(800)
 await b.keyboard.up('Space')
 console.log(await b.locator('.ink-scores').innerText())
 assert.deepEqual(errors,[])
 console.log('Online OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
