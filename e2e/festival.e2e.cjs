const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dai-hoi-mini-game'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 await click(a,/Chung máy/)
 await click(a,/Chớp nhoáng/)
 await click(a,/Bắt đầu chơi/)
 await a.locator('.festDuo .festButtons button:enabled').first().waitFor()
 await a.keyboard.press('1')
 await a.keyboard.press('j')
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.reload()
 await click(a,/Online/)
 await click(a,/Chớp nhoáng/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.festGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Khai mạc/)
 for(const p of pages){
  await p.locator('.festButtons button:enabled').first().click()
 }
 await a.locator('.festBoard').waitFor({timeout:20000})
 await Promise.all(pages.map(p=>p.locator('.festCrown').waitFor({timeout:60000})))
 assert.equal(await a.locator('.festCrown').innerText(),await b.locator('.festCrown').innerText())
 await click(a,/Chơi lại/)
 await b.locator('.festArena').waitFor()
 assert.deepEqual(errors,[])
 console.log('Festival Chrome OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
