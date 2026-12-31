const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/vuot-chuong-ngai-vat-3d'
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
 await click(a,/Bắt đầu chơi/)
 await a.locator('.dashStage canvas').waitFor()
 await a.locator('.dashKeys button').nth(1).tap()
 await a.waitForTimeout(4000)
 await a.getByRole('button',{name:/Nhảy/}).tap()
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'dash-check.png')})
 assert.equal(await a.locator('.dashStage [role=alert]').count(),0)
 console.log('Solo',await a.locator('.dashStatus').innerText())
 await a.reload()
 await click(a,/Online/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.dashGame h2').innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Bắt đầu đua/)
 await b.locator('.dashStage canvas').waitFor()
 assert.ok((await b.locator('.dashStage').boundingBox()).width>600,'Đường đua bị co ở màn rộng')
 await b.keyboard.press('ArrowRight')
 await b.waitForTimeout(3900)
 await b.keyboard.press('Space')
 await b.waitForTimeout(600)
 const state=await b.evaluate(async code=>(await fetch('/api/dash/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})})).json(),code)
 assert.equal(state.runners[1].jump,1)
 assert.equal(state.runners[1].lane,0)
 assert.equal(state.names.length,6)
 assert.deepEqual(errors,[])
 console.log('Online OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
