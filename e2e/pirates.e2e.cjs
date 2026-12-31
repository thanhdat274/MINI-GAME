const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/hai-tac-san-kho-bau'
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
 const start=p=>click(p,/Bắt đầu chơi/)
 await click(a,/Thế giới tự do/)
 await start(a)
 await a.locator('.pirateStage canvas').waitFor()
 await a.waitForTimeout(2400)
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'pirates-check.png')})
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.keyboard.down('d')
 await a.locator('.pirateHud').getByText(/📦 1/).waitFor({timeout:5000})
 await a.keyboard.up('d')
 await a.keyboard.down('a')
 await a.getByRole('button',{name:'Mua'}).waitFor()
 await a.keyboard.up('a')
 // Giá ở cảng lên xuống theo chu kỳ, chờ lúc đủ tiền mua.
 await a.getByRole('button',{name:'Mua'}).click({timeout:40000})
 await a.getByText(/Hàng 1/).waitFor()
 await click(a,/Lưu và về cảng/)
 await a.reload()
 await click(a,/Thế giới tự do/)
 await start(a)
 await a.getByText(/Hàng 1/).waitFor()
 await click(a,/Lưu và về cảng/)
 await click(a,/Online/)
 await click(a,/Săn Boss/)
 await start(a)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.pirateGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Bắt đầu trận/)
 await b.locator('.pirateBoss').waitFor()
 await b.keyboard.down('Space')
 await b.waitForTimeout(2500)
 await b.screenshot({path:require('path').join(require('os').tmpdir(),'pirates-boss.png')})
 await b.keyboard.up('Space')
 assert.deepEqual(errors,[])
 console.log('Pirates OK')
 }catch(e){console.error(errors);console.error(await Promise.all(browser.contexts().flatMap(c=>c.pages()).map(p=>p.locator('body').innerText().then(t=>t.slice(-350)))));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
