const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/cau-long-sieu-cap'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1,2,3].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 const start=p=>click(p,/Bắt đầu chơi/)
 await click(a,/Chung máy/)
 await start(a)
 const shot=async(p,i,k)=>{
  await p.waitForFunction(([i,k])=>document.querySelectorAll('.birdPads>div')[i]?.querySelectorAll('button')[k]?.disabled===false,[i,k])
  await p.locator('.birdPads>div').nth(i).locator('button').nth(k).click({timeout:500})
 }
 await shot(a,1,1)
 await shot(a,0,0)
 await click(a,/Tạm dừng/)
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'bird-check.png')})
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.reload()
 await click(a,/Online/)
 await click(a,/Đánh đôi/)
 await start(a)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.birdGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 for(const p of pages.slice(1)){await p.goto(root+'?phong='+code);await p.locator('.birdGame h2').filter({hasText:'Phòng '}).waitFor()}
 await click(a,/Bắt đầu trận/)
 await shot(b,0,1)
 await shot(pages[2],0,1)
 await shot(pages[3],0,0)
 await shot(a,0,0)
 await Promise.all(pages.map(p=>p.locator('.birdResult').waitFor({timeout:35000})))
 assert.equal(new Set(await Promise.all(pages.map(p=>p.locator('.birdScore').innerText()))).size,1)
 await click(a,/Chơi lại/)
 await b.locator('.birdMeter').waitFor()
 assert.deepEqual(errors,[])
 console.log('Badminton Chrome OK')
 }catch(e){console.error(errors);console.error(await Promise.all(browser.contexts().flatMap(c=>c.pages()).map(p=>p.locator('body').innerText().then(t=>t.slice(0,450)))));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
