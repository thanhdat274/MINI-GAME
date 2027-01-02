const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const base='http://127.0.0.1:'+server.address().port
 try{
  const p=await browser.newPage({viewport:{width:360,height:740},serviceWorkers:'block'})
  p.setDefaultTimeout(14000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const open=()=>p.locator('.how-open:not(:disabled)').first().click()
  await p.goto(base+'/pha-gach')
  await open()
  await p.locator('.trail summary').click()
  assert.equal(await p.locator('.trailStep').count(),3)
  await p.locator('.trailStep').first().click()
  await p.reload()
  await open()
  await p.locator('.trailNow .primary').click()
  await p.locator('.trail summary').click()
  await p.locator('.trailStep small').waitFor()
  await p.keyboard.press('Escape')
  await p.setViewportSize({width:1180,height:860})
  await p.getByRole('button',{name:/Cao thủ/}).first().click()
  assert.equal(await p.locator('.brk-stage-btn').count(),15)
  await p.locator('.brk-stage-btn').last().click()
  await p.getByRole('button',{name:/Bắt đầu chơi/}).first().click()
  await p.locator('canvas').first().waitFor()
  console.log('timed challenge, record and level 15 OK')
  await p.setViewportSize({width:740,height:360})
  await p.goto(base)
  await p.locator('.gameCard a').first().waitFor()
  const paths=await p.locator('.gameCard a').evaluateAll(list=>list.map(a=>a.getAttribute('href')))
  assert.ok(paths.length>=122)
  for(const path of paths){
   await p.goto(base+path,{waitUntil:'domcontentloaded'})
   await open()
   await p.locator('.trail summary').click()
   await p.locator('.trailStep').first().waitFor()
   assert.equal(await p.locator('.trailStep').count(),3,path)
   assert.ok(await p.locator('.trail').evaluate(e=>e.scrollWidth<=e.clientWidth+1),path)
  }
  assert.deepEqual(errors,[])
  console.log(paths.length,'guides OK')
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),err=>{console.error(err);process.exit(1)})
