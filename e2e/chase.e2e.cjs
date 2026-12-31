const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/canh-sat-bat-cuop'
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
 await a.locator('.chaseStage canvas').waitFor()
 await a.waitForTimeout(3350)
 const joy=await a.locator('.chaseStick').boundingBox()
 await a.mouse.move(joy.x+46,joy.y+46)
 await a.mouse.down()
 await a.mouse.move(joy.x+46,joy.y+80)
 await a.waitForTimeout(850)
 await a.mouse.up()
 await a.locator('.chasePad button').tap()
 await a.waitForTimeout(450)
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'chase-check.png')})
 assert.ok(await a.locator('.chasePad button').isDisabled())
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log('Local + mobile OK')
 await a.reload()
 await click(a,/Online/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.chaseGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Bắt đầu trận/)
 await b.locator('.chaseStage canvas').waitFor()
 assert.ok((await b.locator('.chaseStage canvas').boundingBox()).width>600)
 await b.waitForTimeout(3150)
 await b.keyboard.down('w')
 await b.waitForTimeout(700)
 await b.keyboard.up('w')
 await b.screenshot({path:require('path').join(require('os').tmpdir(),'chase-wide.png')})
 const state=await b.evaluate(async code=>(await fetch('/api/chase/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})})).json(),code)
 assert.equal(state.players[1].team,1)
 assert.ok(state.players[1].y<100)
 assert.deepEqual(errors,[])
 console.log('Online, bot fill, keyboard OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
