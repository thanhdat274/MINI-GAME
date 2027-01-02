const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/tron-tim-hoa-vat-3d'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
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
 await a.screenshot({path:require('path').join(require('os').tmpdir(),'props-check.png')})
 await click(a,/Tạm dừng/);await click(a,/Tiếp tục/)
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log('Local + mobile OK')
 await a.reload()
 await click(a,/Online/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.chaseGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.getByText('Phòng '+code,{exact:true}).first().waitFor();await b.reload();await b.locator('.propsGame h2').first().waitFor();await click(a,/Bắt đầu trận/)
 await b.locator('.chaseStage canvas').waitFor()
 assert.ok((await b.locator('.chaseStage canvas').boundingBox()).width>600)

 await b.locator('.propsWait').waitFor()
 await a.locator('.chaseStage canvas').waitFor()
 await b.locator('.propsWait').waitFor({state:'hidden',timeout:23000})
 await b.keyboard.press('Space')
 await b.screenshot({path:require('path').join(require('os').tmpdir(),'props-desktop.png')})
 assert.deepEqual(errors,[])
 console.log('Online OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
