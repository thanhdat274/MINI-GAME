const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/leo-nui-noi-day'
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
 const photo=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'climb-'+n+'.png')})
 await click(a,/Chung máy/)
 await start(a)
 await a.waitForTimeout(2350)
 await photo(a,'mobile')
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.keyboard.press('Space')
 await a.keyboard.press('Enter')
 await a.locator('.climbTeams section').nth(1).filter({hasText:'Bậc 1'}).waitFor()
 await a.reload()
 await click(a,/Online/)
 await start(a)
 await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.climbGame h2').filter({hasText:'Phòng '}).first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(a,/Bắt đầu leo/)
 await b.locator('.climbStage canvas').waitFor()
 await b.waitForTimeout(2100)
 await photo(b,'pc')
 for(let i=1;i<=12;i++){
  await Promise.all(pages.map(p=>p.keyboard.press('Space')))
  await Promise.all(pages.map(p=>p.locator('.climbHud b').first().filter({hasText:i+'/12'}).waitFor({timeout:4000})))
 }
 for(const p of pages)await p.getByText(/Chinh phục đỉnh núi/).first().waitFor()
 await click(a,/Chơi lại/)
 await b.locator('.climbHud b').first().filter({hasText:'0/12'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('Climb Chrome OK')
 }catch(e){console.error(errors);console.error(await Promise.all(browser.contexts().flatMap(c=>c.pages()).map(p=>p.locator('body').innerText().then(t=>t.slice(-360)))));throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
