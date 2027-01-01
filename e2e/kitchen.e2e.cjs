const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 const [a,b]=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1220,height:820}:{width:360,height:740},hasTouch:!i})
  p.setDefaultTimeout(6500)
  p.on('pageerror',e=>errors.push(e.message))
  return p
 }))
 const button=(p,s)=>p.locator('main button, #mode-slot>:last-child').filter({hasText:s}).first()
 const click=(p,s)=>button(p,s).click()
 const ok=p=>p.locator('.cv-ask .primary').click()
 const go=p=>click(p,'Bắt đầu chơi')
 const stage=(p,s)=>p.locator('.kStation button').filter({hasText:s}).first()
 async function prep(p){
  await p.locator('.kRecipe .current').waitFor()
  for(let i=await p.locator('.kRecipe span').count();i>0;i--){
   const ingredient=p.locator('.kRecipe .current')
   await ingredient.waitFor()
   const name=await ingredient.innerText()
   await p.locator('.kPantry button').filter({hasText:name.split(' ')[0]}).tap()
   if(i>1)await p.waitForFunction(name=>document.querySelector('.kRecipe .current')?.innerText!==name,name)
   else await stage(p,'Sơ chế').waitFor()
  }
 }
 await a.clock.install()
 await a.goto(root+'/the-loai/mo-phong')
 await a.locator('a[href="/nha-hang-toc-do"]').first().click()
 await go(a)
 await prep(a)
 await stage(a,'Sơ chế').click();await stage(a,'Sơ chế').click()
 await stage(a,'Áp chảo').click()
 await a.clock.fastForward(3400)
 await stage(a,'Lấy món').click();await stage(a,'Phục vụ').click()
 await a.getByText('✓ 1/6').waitFor()
 assert(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await a.clock.fastForward(91000)
 await a.locator('.kGame h2').filter({hasText:'Hết ca'}).waitFor()
 const balance=await a.locator('.kBar b').innerText()
 assert.match(balance,/[1-9]/)
 await a.reload()
 await a.locator('.entry-choices h2').filter({hasText:balance}).waitFor()
 console.log('solo, reward, reload OK')
 await click(a,'Cùng nấu online');await go(a);await click(a,'Tạo phòng')
 await a.locator('.kGame h2').filter({hasText:'Phòng chờ'}).waitFor()
 await b.goto(a.url())
 await b.locator('.kGame h2').filter({hasText:'Phòng chờ'}).waitFor();await click(a,'Mở cửa')
 await prep(a)
 await stage(b,'Sơ chế').click();await stage(b,'1/2').click()
 await stage(b,'Áp chảo').click()
 await stage(a,'Lấy món').click()
 await Promise.all([stage(a,'Phục vụ').waitFor(),stage(b,'Phục vụ').waitFor()])
 await Promise.allSettled([stage(a,'Phục vụ').click(),stage(b,'Phục vụ').click()])
 for(const p of [a,b])await p.getByText('✓ 1/8').waitFor()
 assert.equal(await a.locator('.kBar b').last().innerText(),await b.locator('.kBar b').last().innerText())
 assert.deepEqual(errors,[])
 console.log('shared kitchen OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
