const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/nong-trai-vui-ve'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 const btn=name=>p.getByRole('radio',{name}).or(p.getByRole('button',{name})).first()
 const start=()=>btn(/Bắt đầu chơi/).click()
 await p.goto(root)
 await start()
 const balance=p.locator('.business-wallet')
 const expectBalance=async n=>{
  await p.locator('.business-wallet').filter({hasText:n+' xu'}).waitFor()
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 async function visit(name){
  await balance.click()
  await p.getByRole('dialog').getByRole('link',{name}).click()
  await start()
 }
 await expectBalance(120)
 await visit(/siêu thị/)
 await expectBalance(260)
 await visit(/Nhà hàng/)
 await expectBalance(560)
 await visit(/Nông trại/)
 await expectBalance(560)
 await btn(/^Xây/).click()
 await btn(/Xây · 160 xu/).click()
 await expectBalance(400)
 await visit(/siêu thị/)
 await expectBalance(400)
 await p.reload()
 await start()
 await expectBalance(400)
 assert.deepEqual(errors,[])
 console.log('Shared wallet OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
