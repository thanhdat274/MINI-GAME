const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/dau-truong-nguoi-que'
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
 await click(a,/Chung phím/)
 await click(a,/Sinh tồn/)
 await click(a,/Bắt đầu chơi/)
 await a.locator('.stickGame canvas').waitFor()
 await a.waitForTimeout(2400)
 await a.keyboard.down('d')
 await a.keyboard.down('ArrowLeft')
 await a.waitForTimeout(260)
 await a.keyboard.up('d')
 await a.keyboard.up('ArrowLeft')
 await a.locator('.stickPad button').nth(2).tap()
 await a.keyboard.press('l')
 await a.waitForTimeout(220)
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'stick-check.png')})
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.getByRole('button',{name:'Chơi lại'}).waitFor({timeout:95000})
 assert.ok(await a.evaluate(()=>JSON.parse(localStorage.getItem('stick-progress')).stars>=1))
 const earned=await a.evaluate(()=>localStorage.getItem('stick-progress'))
 await click(a,/Chơi lại/)
 await a.locator('.stickPad').first().waitFor()
 assert.equal(await a.evaluate(()=>localStorage.getItem('stick-progress')),earned)
 console.log('Local + reward + replay OK')
 await a.reload()
 await click(a,/Online/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.stickGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await a.locator('.room-rules .gs-btn').first().click();await a.getByRole('option',{name:/Đấu đội/}).click()
 await click(a,/Bắt đầu trận/)
 await b.locator('.stickGame canvas').waitFor()
 assert.ok((await b.locator('.stickGame canvas').boundingBox()).width>600)
 await b.waitForTimeout(2450)
 await b.keyboard.down('a')
 await b.waitForTimeout(400)
 await b.keyboard.up('a')
 const state=await b.evaluate(async code=>(await fetch('/api/stick/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})})).json(),code)
 assert.equal(state.mode,1)
 assert.ok(state.fighters[1].x<830)
 assert.deepEqual(errors,[])
 console.log('Online team + movement OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})

